function getRegistrySheet() {
  logEvent('registry.openSpreadsheet.start', {
    spreadsheetId: DATABASE_SPREADSHEET_ID,
    sheetName: REGISTRY_SHEET_NAME
  });
  const spreadsheet = SpreadsheetApp.openById(DATABASE_SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(REGISTRY_SHEET_NAME);
  if (!sheet) {
    logEvent('registry.createSheet', { sheetName: REGISTRY_SHEET_NAME });
    sheet = spreadsheet.insertSheet(REGISTRY_SHEET_NAME);
  }

  ensureRegistryHeader(sheet);
  logEvent('registry.openSpreadsheet.end', {
    spreadsheetName: spreadsheet.getName(),
    sheetName: sheet.getName()
  });
  return sheet;
}

function ensureRegistryHeader(sheet) {
  logEvent('registry.ensureHeader.start', { sheetName: sheet.getName() });
  const existingColumnCount = Math.max(sheet.getLastColumn(), REGISTRY_COLUMNS.length);
  const headerRange = sheet.getRange(1, 1, 1, existingColumnCount);
  const currentValues = headerRange.getValues()[0];
  const isEmpty = currentValues.every(function(value) {
    return String(value || '').trim() === '';
  });

  if (isEmpty) {
    headerRange.setValues([REGISTRY_COLUMNS]);
    sheet.setFrozenRows(1);
    logEvent('registry.ensureHeader.created', { columns: REGISTRY_COLUMNS.length });
    return;
  }

  const missingColumns = REGISTRY_COLUMNS.filter(function(column) {
    return currentValues.indexOf(column) === -1;
  });

  if (missingColumns.length) {
    const startColumn = sheet.getLastColumn() + 1;
    sheet.getRange(1, startColumn, 1, missingColumns.length).setValues([missingColumns]);
    logEvent('registry.ensureHeader.addedMissingColumns', { missingColumns: missingColumns });
  }

  logEvent('registry.ensureHeader.end', { columns: REGISTRY_COLUMNS.length });
}

function getRegistryRows() {
  const sheet = getRegistrySheet();
  const lastRow = sheet.getLastRow();
  logEvent('registry.getRows.start', { lastRow: lastRow });
  if (lastRow < 2) {
    logEvent('registry.getRows.empty');
    return [];
  }

  const values = sheet.getRange(2, 1, lastRow - 1, REGISTRY_COLUMNS.length).getValues();
  const rows = values
    .map(function(row, index) {
      return {
        rowNumber: index + 2,
        data: rowToRegistryObject(row)
      };
    })
    .filter(function(row) {
      return row.data.className;
    });
  logEvent('registry.getRows.end', { rowCount: rows.length });
  return rows;
}

function findRegistryRowByClassName(className) {
  const normalized = normalizeClassName(className);
  logEvent('registry.findByClassName.start', { className: normalized });
  const row = getRegistryRows().find(function(row) {
    return normalizeClassName(row.data.className) === normalized;
  }) || null;
  logEvent('registry.findByClassName.end', {
    className: normalized,
    found: !!row,
    rowNumber: row ? row.rowNumber : ''
  });
  return row;
}

function appendRegistryRow(data) {
  const sheet = getRegistrySheet();
  logEvent('registry.appendRow.start', {
    className: data.className,
    formId: data.formId,
    responseSpreadsheetId: data.responseSpreadsheetId
  });
  sheet.appendRow(REGISTRY_COLUMNS.map(function(column) {
    return data[column] || '';
  }));
  logEvent('registry.appendRow.end', {
    className: data.className,
    lastRow: sheet.getLastRow()
  });
}

function updateRegistryRow(rowNumber, patch) {
  const sheet = getRegistrySheet();
  logEvent('registry.updateRow.start', {
    rowNumber: rowNumber,
    patchKeys: Object.keys(patch)
  });
  const current = sheet.getRange(rowNumber, 1, 1, REGISTRY_COLUMNS.length).getValues()[0];
  const data = rowToRegistryObject(current);
  Object.keys(patch).forEach(function(key) {
    data[key] = patch[key];
  });

  sheet.getRange(rowNumber, 1, 1, REGISTRY_COLUMNS.length).setValues([
    REGISTRY_COLUMNS.map(function(column) {
      return data[column] || '';
    })
  ]);
  logEvent('registry.updateRow.end', { rowNumber: rowNumber });
}

function rowToRegistryObject(row) {
  return REGISTRY_COLUMNS.reduce(function(data, column, index) {
    data[column] = row[index] || '';
    return data;
  }, {});
}
