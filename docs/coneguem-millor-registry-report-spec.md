# Coneguem Millor Registry And Report Spec

## Purpose

This spec defines the registry spreadsheet database and the final report generation flow.

## Constants

The Apps Script project stores these constants:

- `DATABASE_SPREADSHEET_ID`
- `PROMPT_FILE_ID`
- `SOCIOGRAMS_ROOT_FOLDER_ID`

`DATABASE_SPREADSHEET_ID` points to the spreadsheet that acts as the sociogram database.

`PROMPT_FILE_ID` points to a Google Drive text file containing the prompt used to generate reports.

`SOCIOGRAMS_ROOT_FOLDER_ID` points to the parent Google Drive folder where all generated class folders are created.

The Gemini API key is stored in Script Properties as `GEMINI_API_KEY`. It is used only server-side by Apps Script and must not be exposed in the HTML page or committed to source.

## Registry Spreadsheet

The user will create one Google Sheets spreadsheet to act as the database.

Recommended sheet name:

- `sociograms`

Required columns:

- `className`
- `formPublicLink`
- `formId`
- `spreadsheetReadLink`
- `responseSpreadsheetId`
- `reportReadLink`
- `reportDocId`
- `classFolderId`

Column meanings:

- `className`: the class/group name, for example `1rB`
- `formPublicLink`: public organization-accessible URL for students to fill the form
- `formId`: internal Google Form ID
- `spreadsheetReadLink`: public read-mode URL for the raw response spreadsheet
- `responseSpreadsheetId`: internal Google Sheets ID for the raw response spreadsheet
- `reportReadLink`: public read-mode URL for the final Google Docs report, blank until generated
- `reportDocId`: internal Google Docs ID for the final report, blank until generated
- `classFolderId`: internal Google Drive folder ID for the class folder

The `className` column is the uniqueness key. The app must not create two sociograms with the same normalized class name.

The dashboard should display the public/read links, not the internal ID columns.

## New Sociogram Row

When a new sociogram is created successfully, the app appends one row:

- normalized class name
- generated form public URL
- generated form ID
- generated response spreadsheet read URL
- generated response spreadsheet ID
- blank report URL
- blank report document ID
- generated class folder ID

The row must be appended only after both the form and response spreadsheet have been created successfully.

## Report Generation

A report can be generated only when:

- the class row exists
- the response spreadsheet ID exists
- the report link is blank

The report generator reads:

- the full response spreadsheet
- the prompt text file from `PROMPT_FILE_ID`
- the class name

The generator sends the prompt and spreadsheet data to the Gemini API and asks for markdown output.

The returned markdown content is used to create a Google Docs document.

The Google Docs document must:

- be titled `Sociograma - {className}`
- be owned by the script owner
- be moved into the class folder inside `SOCIOGRAMS_ROOT_FOLDER_ID`
- be shared as organization-readable
- have its read URL written into the row's `reportReadLink` cell
- have its document ID written into the row's `reportDocId` cell

The app must not create a second report if `reportReadLink` already exists.

## Markdown To Google Docs

The AI output format is markdown.

Google Docs has a manual editor feature named "Paste from Markdown", but Apps Script does not expose that editor command as a server-side API. The implementation converts markdown into Google Docs elements programmatically.

The converter preserves at least:

- headings
- paragraphs
- bullet lists
- numbered lists
- horizontal rules
- basic markdown tables

Exact visual formatting can improve later, but the generated Google Doc must be readable and useful as the final report.

## Machine-Readable Model

The machine-readable version of this spec is:

- `specs/coneguem-millor-registry-report.json`
