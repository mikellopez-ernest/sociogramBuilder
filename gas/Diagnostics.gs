function diagnoseConfiguredFileAccess() {
  const results = {
    databaseSpreadsheet: checkSpreadsheetAccess_(DATABASE_SPREADSHEET_ID),
    promptFile: checkPromptFileAccess_(PROMPT_FILE_ID)
  };

  Logger.log(JSON.stringify(results, null, 2));
  return results;
}

function checkSpreadsheetAccess_(spreadsheetId) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheetNames = spreadsheet.getSheets().map(function(sheet) {
      return sheet.getName();
    });

    return {
      ok: true,
      id: spreadsheetId,
      name: spreadsheet.getName(),
      url: spreadsheet.getUrl(),
      sheets: sheetNames
    };
  } catch (error) {
    return {
      ok: false,
      id: spreadsheetId,
      error: getErrorMessage(error)
    };
  }
}

function checkPromptFileAccess_(fileId) {
  try {
    const file = DriveApp.getFileById(fileId);
    const text = file.getBlob().getDataAsString('UTF-8');

    return {
      ok: true,
      id: fileId,
      name: file.getName(),
      mimeType: file.getMimeType(),
      sizeBytes: file.getSize(),
      textLength: text.length
    };
  } catch (error) {
    return {
      ok: false,
      id: fileId,
      error: getErrorMessage(error)
    };
  }
}
