# Coneguem Millor Endpoint Spec

## Purpose

This spec defines the Google Apps Script web app endpoint used to manage sociograms.

The app now has three main capabilities:

1. show a dashboard of existing sociograms from a registry spreadsheet
2. create a new Google Form and raw response spreadsheet
3. create a final Google Docs report from a response spreadsheet using the Gemini API

The generated form itself is defined in:

- `specs/coneguem-millor-form-model.json`

The registry database and report-generation details are defined in:

- `specs/coneguem-millor-registry-report.json`

## Runtime

Target runtime:

- Google Apps Script web app
- deployed with clasp

Required entrypoints:

- `doGet(e)`
- `doPost(e)`

## Constants

The Apps Script project stores these constants:

- `DATABASE_SPREADSHEET_ID`: Google Sheets ID for the registry database
- `PROMPT_FILE_ID`: Google Drive file ID for the report prompt text file
- `SOCIOGRAMS_ROOT_FOLDER_ID`: Google Drive folder ID for the parent folder that contains all generated class folders

The Gemini API key is not stored as a code constant. It is stored in Script Properties as:

- `GEMINI_API_KEY`

The Gemini API key must never be committed to source or rendered into client-side HTML or JavaScript.

## GET Dashboard

The first call to the endpoint is `GET`.

`doGet(e)` must:

- open the registry spreadsheet using `DATABASE_SPREADSHEET_ID`
- read all existing sociogram rows
- render an HTML dashboard table

Dashboard table columns:

- class name
- public form link
- response spreadsheet read link
- final report read link, or a button to create the report if the report link is blank

At the bottom of the page, the dashboard must show a button to create a new sociogram.

## Create New Sociogram Popup

When the user clicks the new sociogram button, the page shows a popup/modal.

The popup asks for:

- `className`

The class name is free text. The endpoint trims whitespace but does not validate a strict Catalan ordinal pattern.

The popup submits to the endpoint with `POST`.

Required submitted field:

- `className`

No aliases are required. `className` is the canonical field name.

If `className` is missing or blank, the endpoint returns an HTML error page.

If the normalized `className` already exists in the registry database, the endpoint returns an HTML error page and does not continue.

## Student Names Page

After receiving a valid new `className`, `doPost(e)` returns an HTML page for student names.

The page must contain:

- the class name shown to the user
- a large textarea for student names
- a submit button
- a hidden `className` field
- a hidden `action=createForm` field

Student-name input format:

- one student name per line

The page submits back to the same web app URL with `POST`.

## Create Form

The form-creation `POST` submits:

- `action=createForm`
- `className`
- `studentNames`

Student-name normalization:

- trim leading and trailing whitespace
- ignore blank lines
- remove exact duplicate names
- preserve original order
- require at least one student name

The generator must:

- check whether the normalized `className` already exists in the registry database
- stop with an error if the class already exists
- create the Google Form using the form model spec
- set the title to `Coneguem millor la classe - {className}`
- create a raw response spreadsheet
- create a class folder inside `SOCIOGRAMS_ROOT_FOLDER_ID`
- move the generated Google Form and response spreadsheet into the class folder
- link the form responses to that spreadsheet
- collect verified respondent email addresses
- limit the form to one response per user
- make the form available to organization users
- make the response spreadsheet readable by organization users
- append a row to the registry database

The appended registry row must include:

- class name
- internal form ID
- public form link
- internal response spreadsheet ID
- response spreadsheet read link
- blank final report read link
- internal class folder ID

After successful form creation, the endpoint returns an HTML page with:

- public responder URL for the generated form
- response spreadsheet URL for raw answers
- a link back to the dashboard

The endpoint must not return the form edit/admin URL. Administrators will access created forms through Google Drive.

## Create Report

If a dashboard row has no final report link, the dashboard shows a button to create the report.

When clicked, the button submits a `POST` request with:

- `action=createReport`
- `className`

The report generator must:

- find the class row in the registry database
- confirm the final report link is blank
- read the full response spreadsheet for the class using the internally stored response spreadsheet ID
- read the prompt text file from Google Drive using `PROMPT_FILE_ID`
- call the Gemini API with the prompt and response spreadsheet data
- receive markdown content
- create a Google Docs document from the markdown content
- title the document `Sociograma - {className}`
- move the document into the class folder inside `SOCIOGRAMS_ROOT_FOLDER_ID`
- share the Google Doc as organization-readable
- write the Google Doc ID and read link back into the registry row
- return or refresh the dashboard so the report link appears

The dashboard should show a progress or busy state while the report is being generated, because the Gemini call and Google Doc creation can take a while.

If the report link already exists, the endpoint must not create a second report.

If report creation fails, the endpoint must not overwrite the registry report link.

## Ownership And Storage

The Google Form, response spreadsheet, and final report document are created in the script owner's Google Drive and moved into a class folder.

The script owner is the owner of:

- every generated Google Form
- every generated response spreadsheet
- every generated Google Docs final report

The endpoint does not receive a folder ID. It uses `SOCIOGRAMS_ROOT_FOLDER_ID`.

For each new sociogram, the app creates one folder inside the root folder using the class name, for example `1rC`.

Generated files for that class are stored in the class folder:

- Google Form
- response spreadsheet
- final report Google Doc

The registry stores the exact `classFolderId`. Report generation must use that stored folder ID so the report is stored with the same Form and response spreadsheet.

## Duplicate Class Names

The normalized `className` is the duplicate-prevention key.

Duplicate detection is based on the registry database spreadsheet, not Script Properties.

If the same `className` is submitted again, the endpoint must show an error and refuse to create another sociogram. This protects against refreshes, double submissions, and accidental repeated requests.

Recommended implementation:

- use `LockService` around duplicate checking, form creation, spreadsheet creation, and database row appending
- append the registry row only after the form and spreadsheet have been created successfully

## Page Requirements

The UI should be simple and work-focused.

The dashboard should:

- show a compact table of all registry rows
- show clickable public form links
- show clickable response spreadsheet links
- show a clickable report link when it exists
- show a create-report button when the report link is blank
- show a progress/busy state while a report is being generated
- show a create-new-sociogram button at the bottom

The student names page should:

- make the class name visible
- make it clear that names should be entered one per line
- make it clear that respondent email will be collected in the generated form
- keep the submit action explicit

The generated URLs page should:

- show the generated form title
- show the public responder URL
- show the response spreadsheet URL
- provide clickable links
- include a link back to the dashboard

## Machine-Readable Model

The machine-readable version of this endpoint spec is:

- `specs/coneguem-millor-endpoint.json`
