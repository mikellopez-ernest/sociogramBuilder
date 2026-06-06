function createSociogramReport(registryRow) {
  logEvent('report.create.start', { className: registryRow.className });
  const spreadsheetData = readSpreadsheetDataForPrompt(registryRow.responseSpreadsheetId);
  logEvent('report.spreadsheetData.read', {
    className: registryRow.className,
    sheetCount: spreadsheetData.length
  });
  const promptText = readPromptFileText();
  logEvent('report.prompt.read', {
    className: registryRow.className,
    promptLength: promptText.length
  });
  const markdown = callGeminiForReport(registryRow.className, promptText, spreadsheetData);
  logEvent('report.gemini.done', {
    className: registryRow.className,
    markdownLength: markdown.length
  });
  const classFolder = getClassFolderForRegistryRow(registryRow);
  logEvent('report.classFolder', {
    className: registryRow.className,
    folderId: classFolder.getId()
  });
  ensureSociogramFilesInFolder(registryRow, classFolder);
  const doc = createGoogleDocFromMarkdown(registryRow.className, markdown, classFolder);
  logEvent('report.doc.created', {
    className: registryRow.className,
    reportDocId: doc.getId()
  });

  shareFileWithDomainIfPossible(doc.getId(), DriveApp.Permission.VIEW);
  logEvent('report.doc.shared', {
    className: registryRow.className,
    reportDocId: doc.getId()
  });

  const result = {
    reportDocId: doc.getId(),
    reportReadLink: doc.getUrl(),
    classFolderId: classFolder.getId()
  };
  logEvent('report.create.end', {
    className: registryRow.className,
    reportDocId: result.reportDocId
  });
  return result;
}

function ensureSociogramFilesInFolder(registryRow, classFolder) {
  logEvent('report.ensureFilesInFolder.start', {
    className: registryRow.className,
    folderId: classFolder.getId()
  });
  if (registryRow.formId) {
    moveFileToFolder(registryRow.formId, classFolder);
  }
  if (registryRow.responseSpreadsheetId) {
    moveFileToFolder(registryRow.responseSpreadsheetId, classFolder);
  }
  logEvent('report.ensureFilesInFolder.end', {
    className: registryRow.className,
    folderId: classFolder.getId()
  });
}

function readPromptFileText() {
  logEvent('report.readPromptFile.start', { promptFileId: PROMPT_FILE_ID });
  return DriveApp.getFileById(PROMPT_FILE_ID).getBlob().getDataAsString('UTF-8');
}

function readSpreadsheetDataForPrompt(spreadsheetId) {
  logEvent('report.readSpreadsheet.start', { spreadsheetId: spreadsheetId });
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  return spreadsheet.getSheets().map(function(sheet) {
    const values = sheet.getDataRange().getDisplayValues();
    logEvent('report.readSpreadsheet.sheet', {
      spreadsheetId: spreadsheetId,
      sheetName: sheet.getName(),
      rowCount: values.length,
      columnCount: values[0] ? values[0].length : 0
    });
    return {
      sheetName: sheet.getName(),
      values: values
    };
  });
}

function callGeminiForReport(className, promptText, spreadsheetData) {
  logEvent('report.gemini.start', {
    className: className,
    model: GEMINI_MODEL,
    promptLength: promptText.length,
    sheetCount: spreadsheetData.length
  });
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    logEvent('report.gemini.missingApiKey', { className: className });
    throw new Error('GEMINI_API_KEY is not configured in Script Properties.');
  }

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: [
              promptText,
              '',
              'Create the final sociogram report in markdown.',
              '',
              'Class name: ' + className,
              '',
              'Full response spreadsheet data as JSON:',
              JSON.stringify(spreadsheetData)
            ].join('\n')
          }
        ]
      }
    ],
    generationConfig: {
      responseMimeType: 'text/plain'
    }
  };

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(GEMINI_MODEL) +
    ':generateContent?key=' +
    encodeURIComponent(apiKey);

  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const status = response.getResponseCode();
  const body = response.getContentText();
  logEvent('report.gemini.response', {
    className: className,
    status: status,
    bodyLength: body.length
  });
  if (status < 200 || status >= 300) {
    throw new Error('Gemini API returned HTTP ' + status + ': ' + body);
  }

  const parsed = JSON.parse(body);
  const text = extractGeminiResponseText(parsed);
  if (!text) {
    throw new Error('Gemini API response did not include text output.');
  }

  return text;
}

function extractGeminiResponseText(response) {
  const candidates = response.candidates || [];
  const parts = [];
  candidates.forEach(function(candidate) {
    const content = candidate.content || {};
    const contentParts = content.parts || [];
    contentParts.forEach(function(part) {
      if (part.text) {
        parts.push(part.text);
      }
    });
  });

  return parts.join('\n').trim();
}

function createGoogleDocFromMarkdown(className, markdown, classFolder) {
  logEvent('report.createDoc.start', {
    className: className,
    markdownLength: markdown.length
  });
  const doc = DocumentApp.create('Sociograma - ' + className);
  moveFileToFolder(doc.getId(), classFolder);
  logEvent('report.createDoc.movedToClassFolder', {
    className: className,
    reportDocId: doc.getId(),
    folderId: classFolder.getId()
  });
  const body = doc.getBody();
  body.clear();

  appendMarkdownToBody(body, markdown);

  doc.saveAndClose();
  logEvent('report.createDoc.end', {
    className: className,
    reportDocId: doc.getId()
  });
  return doc;
}

function appendMarkdownToBody(body, markdown) {
  const lines = markdown.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (isMarkdownTableStart(lines, index)) {
      const tableRows = [];
      tableRows.push(parseMarkdownTableRow(lines[index]));
      index += 2;
      while (index < lines.length && isMarkdownTableRow(lines[index])) {
        tableRows.push(parseMarkdownTableRow(lines[index]));
        index += 1;
      }
      index -= 1;
      body.appendTable(tableRows);
      continue;
    }

    appendMarkdownLine(body, line);
  }
}

function appendMarkdownLine(body, line) {
  const trimmed = line.trim();
  if (!trimmed) {
    body.appendParagraph('');
    return;
  }

  const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
  if (headingMatch) {
    const paragraph = body.appendParagraph(stripInlineMarkdown(headingMatch[2]));
    const levels = {
      '#': DocumentApp.ParagraphHeading.HEADING1,
      '##': DocumentApp.ParagraphHeading.HEADING2,
      '###': DocumentApp.ParagraphHeading.HEADING3
    };
    paragraph.setHeading(levels[headingMatch[1]]);
    return;
  }

  const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
  if (bulletMatch) {
    body.appendListItem(stripInlineMarkdown(bulletMatch[1]))
      .setGlyphType(DocumentApp.GlyphType.BULLET);
    return;
  }

  const numberedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
  if (numberedMatch) {
    body.appendListItem(stripInlineMarkdown(numberedMatch[1]))
      .setGlyphType(DocumentApp.GlyphType.NUMBER);
    return;
  }

  if (/^---+$/.test(trimmed)) {
    body.appendHorizontalRule();
    return;
  }

  body.appendParagraph(stripInlineMarkdown(trimmed));
}

function stripInlineMarkdown(text) {
  return String(text || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

function isMarkdownTableStart(lines, index) {
  return isMarkdownTableRow(lines[index]) && isMarkdownTableSeparator(lines[index + 1]);
}

function isMarkdownTableRow(line) {
  return /^\s*\|.+\|\s*$/.test(String(line || ''));
}

function isMarkdownTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(String(line || ''));
}

function parseMarkdownTableRow(line) {
  return String(line || '')
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(function(cell) {
      return stripInlineMarkdown(cell.trim());
    });
}
