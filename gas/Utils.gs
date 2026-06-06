function normalizeClassName(value) {
  return String(value || '').trim();
}

function normalizeStudentNames(value) {
  const seen = {};
  return String(value || '')
    .split(/\r?\n/)
    .map(function(name) {
      return name.trim();
    })
    .filter(function(name) {
      if (!name || seen[name]) {
        return false;
      }
      seen[name] = true;
      return true;
    });
}

function renderTemplate(filename, data) {
  logEvent('renderTemplate.start', { filename: filename });
  const template = HtmlService.createTemplateFromFile(filename);
  Object.keys(data || {}).forEach(function(key) {
    template[key] = data[key];
  });

  const output = template.evaluate()
    .setTitle(APP_TITLE)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  logEvent('renderTemplate.end', { filename: filename });
  return output;
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function renderDashboard(message) {
  return renderTemplate('Dashboard', {
    rows: getRegistryRows().map(function(row) {
      return row.data;
    }),
    message: message || ''
  });
}

function renderStudentNamesForm(className, errorMessage) {
  return renderTemplate('StudentNames', {
    className: className,
    errorMessage: errorMessage || ''
  });
}

function renderGeneratedUrls(className, formPublicLink, spreadsheetReadLink) {
  return renderTemplate('GeneratedUrls', {
    className: className,
    formPublicLink: formPublicLink,
    spreadsheetReadLink: spreadsheetReadLink
  });
}

function renderError(message) {
  return renderTemplate('Error', {
    message: message
  });
}

function shareFileWithDomainIfPossible(fileId, permission) {
  logEvent('shareFileWithDomain.start', {
    fileId: fileId,
    permission: String(permission)
  });
  try {
    DriveApp.getFileById(fileId).setSharing(DriveApp.Access.DOMAIN_WITH_LINK, permission);
    logEvent('shareFileWithDomain.end', {
      fileId: fileId,
      access: 'DOMAIN_WITH_LINK'
    });
  } catch (error) {
    // Some non-Workspace contexts cannot use domain sharing. Keep ownership intact.
    logError('shareFileWithDomain.error', error, { fileId: fileId });
  }
}

function getSociogramsRootFolder() {
  logEvent('folder.root.open.start', { folderId: SOCIOGRAMS_ROOT_FOLDER_ID });
  const folder = DriveApp.getFolderById(SOCIOGRAMS_ROOT_FOLDER_ID);
  logEvent('folder.root.open.end', {
    folderId: folder.getId(),
    folderName: folder.getName()
  });
  return folder;
}

function createClassFolder(className) {
  const rootFolder = getSociogramsRootFolder();
  logEvent('folder.class.create.start', { className: className });
  const folder = rootFolder.createFolder(className);
  logEvent('folder.class.create.end', {
    className: className,
    folderId: folder.getId()
  });
  return folder;
}

function getClassFolder(className) {
  const rootFolder = getSociogramsRootFolder();
  const folders = rootFolder.getFoldersByName(className);
  if (!folders.hasNext()) {
    logEvent('folder.class.missingRecreate', { className: className });
    return createClassFolder(className);
  }

  const folder = folders.next();
  logEvent('folder.class.found', {
    className: className,
    folderId: folder.getId()
  });
  return folder;
}

function getClassFolderForRegistryRow(registryRow) {
  if (registryRow.classFolderId) {
    try {
      const folder = DriveApp.getFolderById(registryRow.classFolderId);
      logEvent('folder.class.fromRegistryId', {
        className: registryRow.className,
        folderId: folder.getId()
      });
      return folder;
    } catch (error) {
      logError('folder.class.registryIdError', error, {
        className: registryRow.className,
        classFolderId: registryRow.classFolderId
      });
    }
  }

  return getClassFolder(registryRow.className);
}

function moveFileToFolder(fileId, targetFolder) {
  logEvent('folder.moveFile.start', {
    fileId: fileId,
    targetFolderId: targetFolder.getId()
  });
  const file = DriveApp.getFileById(fileId);
  if (fileIsInFolder(file, targetFolder)) {
    logEvent('folder.moveFile.skipAlreadyInFolder', {
      fileId: fileId,
      targetFolderId: targetFolder.getId()
    });
    return;
  }
  file.moveTo(targetFolder);
  logEvent('folder.moveFile.end', {
    fileId: fileId,
    targetFolderId: targetFolder.getId()
  });
}

function fileIsInFolder(file, targetFolder) {
  const parents = file.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === targetFolder.getId()) {
      return true;
    }
  }
  return false;
}

function getErrorMessage(error) {
  if (!error) {
    return 'Unknown error';
  }
  return error.message || String(error);
}

function logEvent(eventName, data) {
  const payload = data || {};
  payload.event = eventName;
  payload.timestamp = new Date().toISOString();
  Logger.log(JSON.stringify(payload));
}

function logError(eventName, error, data) {
  const payload = data || {};
  payload.error = getErrorMessage(error);
  payload.stack = error && error.stack ? String(error.stack) : '';
  logEvent(eventName, payload);
}
