#!/usr/bin/env python3
"""
Home Cafe Ops — Local server with built-in Google Sheets sync via `gsheets` CLI.
Serves static files on port 4173 plus GET/POST /api/state backed by Home Cafe Ops DB.
"""

import http.server
import json
import os
import socketserver
import subprocess
import tempfile
import threading
from datetime import datetime, timezone

PORT = 4173
SPREADSHEET_ID = "1fU31SabP9i8e8dTaxgzQ5AQAD7Yfd42RddaStXBmFf4"
SHEET_URL = f"https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}/edit"

_sync_lock = threading.Lock()


def read_state_from_sheets():
    out = subprocess.check_output(
        ["gsheets", "readonly", "read", SPREADSHEET_ID, "AppState!A1:C2", "--json"],
        text=True,
        stderr=subprocess.PIPE,
    )
    rows = json.loads(out or "[]")
    if len(rows) >= 2 and len(rows[1]) >= 2 and rows[1][1]:
        state = json.loads(rows[1][1])
        updated_at = rows[1][2] if len(rows[1]) >= 3 else None
        return state, updated_at
    return None, None


def pad_rows(rows, col_count, min_rows=30):
    padded = [list(r) for r in rows]
    while len(padded) < min_rows:
        padded.append([""] * col_count)
    return padded


def write_state_to_sheets(state):
    now = datetime.now(timezone.utc).isoformat()
    staff_by_id = {s.get("id"): s.get("name", "") for s in state.get("staff", [])}

    tasks_rows = [
        ["Day", "Title", "Status", "Assignee", "Duration (min)", "Timeline Tag", "Skill / Role"]
    ]
    for t in state.get("tasks", []):
        assignee = (
            "Keep Unassigned"
            if t.get("keepUnassigned")
            else staff_by_id.get(t.get("assigneeId"), "Unassigned")
        )
        tasks_rows.append([
            t.get("day", ""),
            t.get("title", ""),
            t.get("status", ""),
            assignee,
            t.get("durationMinutes", 0),
            t.get("timelineTag", ""),
            t.get("skillRole", ""),
        ])

    recipes_rows = [
        ["Name", "Batch Multiplier", "Yield / Batch", "Total Yield", "Allergens", "Dietary Notes"]
    ]
    for r in state.get("recipes", []):
        mult = float(r.get("batchMultiplier", 1) or 1)
        ypb = float(r.get("yieldPerBatch", 0) or 0)
        unit = r.get("yieldUnit", "")
        total = int(ypb * mult) if (ypb * mult).is_integer() else round(ypb * mult, 2)
        ypb_fmt = int(ypb) if ypb.is_integer() else ypb
        mult_fmt = int(mult) if mult.is_integer() else mult
        recipes_rows.append([
            r.get("name", ""),
            f"{mult_fmt}x",
            f"{ypb_fmt} {unit}".strip(),
            f"{total} {unit}".strip(),
            ", ".join(r.get("allergens", [])),
            r.get("dietaryNotes", ""),
        ])

    shopping_rows = [["Checked", "Item", "Category", "Quantity", "Note"]]
    for item in state.get("shopping", []):
        shopping_rows.append([
            bool(item.get("checked", False)),
            item.get("name", ""),
            item.get("category", ""),
            item.get("quantity", ""),
            item.get("note", ""),
        ])

    staff_rows = [
        ["Name", "Skills", "Prep Day 1 (hrs)", "Prep Day 2 (hrs)", "Prep Day 3 (hrs)", "Day Of (hrs)"]
    ]
    for s in state.get("staff", []):
        av = s.get("availability", {}) or {}
        staff_rows.append([
            s.get("name", ""),
            ", ".join(s.get("skills", [])),
            av.get("Prep Day 1", 0),
            av.get("Prep Day 2", 0),
            av.get("Prep Day 3", 0),
            av.get("Day Of", 0),
        ])

    batch_ops = [
        {
            "op": "write",
            "range": "AppState!A1:C2",
            "data": [
                ["Key", "Value", "UpdatedAt"],
                ["state_json", json.dumps(state), now],
            ],
        },
        {"op": "write", "range": "Tasks!A1", "data": pad_rows(tasks_rows, 7)},
        {"op": "write", "range": "Recipes!A1", "data": pad_rows(recipes_rows, 6)},
        {"op": "write", "range": "Shopping!A1", "data": pad_rows(shopping_rows, 5)},
        {"op": "write", "range": "Staff!A1", "data": pad_rows(staff_rows, 6)},
    ]

    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as tf:
        json.dump(batch_ops, tf)
        temp_path = tf.name

    try:
        subprocess.run(
            ["gsheets", "mutate", "batch", SPREADSHEET_ID, "-f", temp_path],
            check=True,
            text=True,
            capture_output=True,
        )
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

    return now


class CafeOpsHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Prevent stale JS module caching during local development
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/state":
            try:
                with _sync_lock:
                    state, updated_at = read_state_from_sheets()
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "state": state,
                        "updatedAt": updated_at,
                        "sheetUrl": SHEET_URL,
                    },
                )
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] == "/api/state":
            try:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length).decode("utf-8")
                state = json.loads(raw)
                with _sync_lock:
                    updated_at = write_state_to_sheets(state)
                self._send_json(
                    200,
                    {"ok": True, "updatedAt": updated_at, "sheetUrl": SHEET_URL},
                )
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return
        self._send_json(404, {"ok": False, "error": "Not found"})


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with ReusableTCPServer(("", PORT), CafeOpsHandler) as httpd:
        print(f"Home Cafe Ops server running at http://localhost:{PORT}/ (Google Sheets: {SPREADSHEET_ID})", flush=True)
        httpd.serve_forever()
