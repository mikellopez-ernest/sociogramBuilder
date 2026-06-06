# Google Apps Script Setup

## Linked Script

The local clasp project is linked to this Apps Script ID:

- `16kma6F6l103ga7u2n7IpXAzYif2Amvxeek_27hKYxNYh0XEZjm7Yy1te`

Local Apps Script files live in:

- `gas/`

## Required Google Files

Create or choose:

- one registry spreadsheet
- one Google Drive text file containing the report prompt

The registry spreadsheet must have a sheet named:

- `sociograms`

The app can create the header row automatically if the sheet is empty.

Registry columns:

- `className`
- `formPublicLink`
- `formId`
- `spreadsheetReadLink`
- `responseSpreadsheetId`
- `reportReadLink`
- `reportDocId`
- `classFolderId`

## Configure Constants

Edit `gas/Config.gs`:

```js
const DATABASE_SPREADSHEET_ID = '...';
const PROMPT_FILE_ID = '...';
const SOCIOGRAMS_ROOT_FOLDER_ID = '...';
```

Do not put the Gemini API key in this file.

## Configure Gemini API Key

Store the API key in Apps Script Script Properties:

- property name: `GEMINI_API_KEY`
- property value: the Gemini API key

This keeps the key out of source code and out of clasp uploads.

## Push

After configuring the constants:

```bash
clasp push
```

## Deploy

Deploy the script as a web app:

- execute as: the script owner
- access: users in the organization

The first browser call should be `GET` to the deployed web app URL. It renders the dashboard.
