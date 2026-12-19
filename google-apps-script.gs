/**
 * Home Cafe Ops — Google Sheets Database Bridge (Apps Script)
 *
 * Setup:
 * 1. Open your "Home Cafe Ops DB" Google Sheet.
 * 2. Go to Extensions -> Apps Script.
 * 3. Replace the default code with this entire file and click Save.
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web app URL and paste it into Home Cafe Ops -> Host / Edit Mode -> Sheets Sync.
 */

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('AppState') || ss.insertSheet('AppState');
  const raw = sheet.getRange('B2').getValue();
  const updatedAt = sheet.getRange('C2').getValue();

  let state = null;
  if (raw && typeof raw === 'string') {
    try {
      state = JSON.parse(raw);
    } catch (err) {
      return jsonResponse({ ok: false, error: 'Stored JSON is corrupted: ' + err.message });
    }
  }

  return jsonResponse({
    ok: true,
    state: state,
    updatedAt: updatedAt ? String(updatedAt) : null
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const bodyText = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!bodyText) {
      return jsonResponse({ ok: false, error: 'Empty request body' });
    }

    const state = JSON.parse(bodyText);
    const now = new Date().toISOString();
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. Save full JSON snapshot to AppState!A2:C2
    const appSheet = ss.getSheetByName('AppState') || ss.insertSheet('AppState');
    appSheet.getRange('A1:C1').setValues([['Key', 'Value', 'UpdatedAt']]);
    appSheet.getRange('A2:C2').setValues([['state_json', JSON.stringify(state), now]]);

    // 2. Mirror human-readable tabs
    mirrorTabs(ss, state);

    return jsonResponse({ ok: true, updatedAt: now });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  } finally {
    lock.releaseLock();
  }
}

function mirrorTabs(ss, state) {
  const staffById = {};
  (state.staff || []).forEach(function (s) {
    staffById[s.id] = s.name;
  });

  // Tasks tab
  writeTable(
    ss,
    'Tasks',
    ['Day', 'Title', 'Status', 'Assignee', 'Duration (min)', 'Timeline Tag', 'Skill / Role'],
    (state.tasks || []).map(function (t) {
      return [
        t.day || '',
        t.title || '',
        t.status || '',
        t.keepUnassigned ? 'Keep Unassigned' : (staffById[t.assigneeId] || 'Unassigned'),
        t.durationMinutes || 0,
        t.timelineTag || '',
        t.skillRole || ''
      ];
    })
  );

  // Recipes tab
  writeTable(
    ss,
    'Recipes',
    ['Name', 'Batch Multiplier', 'Yield / Batch', 'Total Yield', 'Allergens', 'Dietary Notes'],
    (state.recipes || []).map(function (r) {
      const mult = Number(r.batchMultiplier || 1);
      const ypb = Number(r.yieldPerBatch || 0);
      return [
        r.name || '',
        mult + 'x',
        ypb + ' ' + (r.yieldUnit || ''),
        (ypb * mult) + ' ' + (r.yieldUnit || ''),
        (r.allergens || []).join(', '),
        r.dietaryNotes || ''
      ];
    })
  );

  // Shopping tab
  writeTable(
    ss,
    'Shopping',
    ['Checked', 'Item', 'Category', 'Quantity', 'Note'],
    (state.shopping || []).map(function (i) {
      return [
        Boolean(i.checked),
        i.name || '',
        i.category || '',
        i.quantity || '',
        i.note || ''
      ];
    })
  );

  // Staff tab
  writeTable(
    ss,
    'Staff',
    ['Name', 'Skills', 'Prep Day 1 (hrs)', 'Prep Day 2 (hrs)', 'Prep Day 3 (hrs)', 'Day Of (hrs)'],
    (state.staff || []).map(function (s) {
      const av = s.availability || {};
      return [
        s.name || '',
        (s.skills || []).join(', '),
        av['Prep Day 1'] || 0,
        av['Prep Day 2'] || 0,
        av['Prep Day 3'] || 0,
        av['Day Of'] || 0
      ];
    })
  );
}

function writeTable(ss, sheetName, headers, rows) {
  const sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
  sheet.clearContents();
  const allRows = [headers].concat(rows);
  sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
