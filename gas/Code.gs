function doGet() {
  logEvent('doGet.start');
  const response = renderDashboard();
  logEvent('doGet.end');
  return response;
}

function doPost(e) {
  const startedAt = Date.now();
  const params = (e && e.parameter) || {};
  const action = String(params.action || '').trim();
  const className = normalizeClassName(params.className);

  logEvent('doPost.start', {
    action: action || 'startSociogram',
    className: className
  });

  try {
    let response;
    if (action === 'createForm') {
      response = handleCreateForm(params);
    } else if (action === 'createReport') {
      response = handleCreateReport(params);
    } else {
      response = handleStartSociogram(params);
    }

    logEvent('doPost.end', {
      action: action || 'startSociogram',
      className: className,
      elapsedMs: Date.now() - startedAt
    });
    return response;
  } catch (error) {
    logError('doPost.unhandledError', error, {
      action: action || 'startSociogram',
      className: className,
      elapsedMs: Date.now() - startedAt
    });
    return renderError('Unexpected error: ' + getErrorMessage(error));
  }
}

function handleStartSociogram(params) {
  const className = normalizeClassName(params.className);
  logEvent('handleStartSociogram.start', { className: className });
  if (!className) {
    logEvent('handleStartSociogram.validationError', { reason: 'missingClassName' });
    return renderError('Class name is required.');
  }

  const lock = LockService.getScriptLock();
  logEvent('handleStartSociogram.lock.wait', { className: className });
  lock.waitLock(30000);
  logEvent('handleStartSociogram.lock.acquired', { className: className });
  try {
    if (findRegistryRowByClassName(className)) {
      logEvent('handleStartSociogram.duplicate', { className: className });
      return renderError('A sociogram already exists for "' + className + '".');
    }
  } finally {
    lock.releaseLock();
    logEvent('handleStartSociogram.lock.released', { className: className });
  }

  logEvent('handleStartSociogram.renderStudentNames', { className: className });
  return renderStudentNamesForm(className);
}

function handleCreateForm(params) {
  const startedAt = Date.now();
  const className = normalizeClassName(params.className);
  const studentNames = normalizeStudentNames(params.studentNames);
  logEvent('handleCreateForm.start', {
    className: className,
    studentCount: studentNames.length
  });

  if (!className) {
    logEvent('handleCreateForm.validationError', { reason: 'missingClassName' });
    return renderError('Class name is required.');
  }

  if (!studentNames.length) {
    logEvent('handleCreateForm.validationError', {
      className: className,
      reason: 'missingStudentNames'
    });
    return renderStudentNamesForm(className, 'Add at least one student name.');
  }

  const lock = LockService.getScriptLock();
  logEvent('handleCreateForm.lock.wait', { className: className });
  lock.waitLock(30000);
  logEvent('handleCreateForm.lock.acquired', { className: className });

  try {
    if (findRegistryRowByClassName(className)) {
      logEvent('handleCreateForm.duplicate', { className: className });
      return renderError('A sociogram already exists for "' + className + '".');
    }

    logEvent('handleCreateForm.classFolder.start', { className: className });
    const classFolder = createClassFolder(className);
    logEvent('handleCreateForm.classFolder.end', {
      className: className,
      folderId: classFolder.getId()
    });

    logEvent('handleCreateForm.createSociogramForm.start', {
      className: className,
      studentCount: studentNames.length
    });
    const result = createSociogramForm(className, studentNames, classFolder);
    logEvent('handleCreateForm.createSociogramForm.end', {
      className: className,
      formId: result.formId,
      responseSpreadsheetId: result.responseSpreadsheetId
    });

    logEvent('handleCreateForm.appendRegistryRow.start', { className: className });
    appendRegistryRow({
      className: className,
      formPublicLink: result.formPublicLink,
      formId: result.formId,
      spreadsheetReadLink: result.spreadsheetReadLink,
      responseSpreadsheetId: result.responseSpreadsheetId,
      reportReadLink: '',
      reportDocId: '',
      classFolderId: classFolder.getId()
    });
    logEvent('handleCreateForm.appendRegistryRow.end', { className: className });

    logEvent('handleCreateForm.success', {
      className: className,
      elapsedMs: Date.now() - startedAt
    });
    return renderGeneratedUrls(className, result.formPublicLink, result.spreadsheetReadLink);
  } catch (error) {
    logError('handleCreateForm.error', error, {
      className: className,
      elapsedMs: Date.now() - startedAt
    });
    return renderError('Could not create the sociogram: ' + getErrorMessage(error));
  } finally {
    lock.releaseLock();
    logEvent('handleCreateForm.lock.released', { className: className });
  }
}

function handleCreateReport(params) {
  const startedAt = Date.now();
  const className = normalizeClassName(params.className);
  logEvent('handleCreateReport.start', { className: className });
  if (!className) {
    logEvent('handleCreateReport.validationError', { reason: 'missingClassName' });
    return renderError('Class name is required.');
  }

  const lock = LockService.getScriptLock();
  logEvent('handleCreateReport.lock.wait', { className: className });
  lock.waitLock(30000);
  logEvent('handleCreateReport.lock.acquired', { className: className });

  try {
    const row = findRegistryRowByClassName(className);
    if (!row) {
      logEvent('handleCreateReport.missingRow', { className: className });
      return renderError('No sociogram was found for "' + className + '".');
    }

    if (row.data.reportReadLink) {
      logEvent('handleCreateReport.alreadyExists', { className: className });
      return renderDashboard('The report for "' + className + '" already exists.');
    }

    if (!row.data.responseSpreadsheetId) {
      logEvent('handleCreateReport.missingResponseSpreadsheetId', { className: className });
      return renderError('The response spreadsheet ID is missing for "' + className + '".');
    }

    logEvent('handleCreateReport.createSociogramReport.start', {
      className: className,
      responseSpreadsheetId: row.data.responseSpreadsheetId
    });
    const report = createSociogramReport(row.data);
    logEvent('handleCreateReport.createSociogramReport.end', {
      className: className,
      reportDocId: report.reportDocId
    });

    logEvent('handleCreateReport.updateRegistryRow.start', { className: className });
    updateRegistryRow(row.rowNumber, {
      reportReadLink: report.reportReadLink,
      reportDocId: report.reportDocId,
      classFolderId: report.classFolderId
    });
    logEvent('handleCreateReport.updateRegistryRow.end', { className: className });

    logEvent('handleCreateReport.success', {
      className: className,
      elapsedMs: Date.now() - startedAt
    });
    return renderDashboard('Report created for "' + className + '".');
  } catch (error) {
    logError('handleCreateReport.error', error, {
      className: className,
      elapsedMs: Date.now() - startedAt
    });
    return renderError('Could not create the report: ' + getErrorMessage(error));
  } finally {
    lock.releaseLock();
    logEvent('handleCreateReport.lock.released', { className: className });
  }
}
