# Coneguem Millor Sociogram

Google Apps Script web app for creating and managing `Coneguem millor la classe` sociograms.

The app:

- renders a dashboard from the `sociograms` registry spreadsheet
- creates Google Forms from a class name and a pasted student list
- links each form to a raw response spreadsheet
- generates Google Docs reports from response spreadsheets using the Gemini API

## Project Layout

```text
gas/
  Apps Script source files and HTML templates
docs/
  Human-readable specs and setup notes
specs/
  Machine-readable JSON specs
```

## Setup

See:

- `docs/gas-setup.md`

The project is linked to Apps Script with clasp through `.clasp.json`.
