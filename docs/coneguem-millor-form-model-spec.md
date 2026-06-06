# Coneguem Millor La Classe Form Model Spec

## Purpose

This spec defines the Google Form model to generate from a runtime list of student names.

The source model is the PDF provided by the user:

- `/Users/mikellopez/Downloads/Coneguem millor la classe.pdf`

The generated form is a sociometric class questionnaire in Catalan. It asks students to select classmates across several relationship/work/support dimensions.

## Form Metadata

Base title:

- `Coneguem millor la classe`

Generated title:

- `Coneguem millor la classe - {className}`

The class name is provided at runtime.

The class name is free text. The generator should trim whitespace but does not need to validate a strict Catalan ordinal pattern.

Catalan ordinal examples:

- first: `1r`
- second: `2n`
- third: `3r`
- fourth: `4t`

Examples:

- `Coneguem millor la classe - 1rB`
- `Coneguem millor la classe - 2nA`
- `Coneguem millor la classe - 3rC`
- `Coneguem millor la classe - 4tD`

Description:

```text
Aquest qüestionari ens ajudarà a entendre millor com funciona el grup classe i a millorar la convivència i el treball entre tots.

No hi ha respostes correctes o incorrectes: és important contestar amb sinceritat i respecte. Les respostes seran confidencials i només s’utilitzaran per ajudar a fer que la classe funcioni millor.

Gràcies per la vostra participació.
```

## Runtime Student List

The web UI will ask the user for a list of student names.

Input rules:

- accept one name per line as the primary format
- trim leading and trailing whitespace
- ignore blank lines
- remove exact duplicate names
- preserve the original user-provided order
- require at least one name before generating a form

Every sociometric question must use the normalized student list as its dropdown choices.

Selection rules:

- the form does not need to prevent a student from selecting themselves
- the form does not need to prevent repeated selections inside the same section
- self-selections and duplicate selections will be handled later during result analysis

## Response And Access Policy

The generated form must:

- require the respondent to be logged in with Google
- collect the respondent email address automatically from the logged-in Google account
- not add a visible email question inside the form
- require the respondent email address to be verified by Google login
- allow each respondent to answer only once
- be available to users in the owner's Google Workspace organization
- be published immediately after creation

Implementation requirement:

- the form must require sign-in, because verified email collection and one-response-per-user depend on identifying the respondent
- the respondent email is a required data field for the class social-behaviour study and must be available in the response spreadsheet
- the generator must not create a form configuration that allows responses without a verified respondent email
- the generator must not add a separate email-address question; email collection must come from the logged-in respondent account

Privacy note:

- the source PDF says the questionnaire is anonymous. The generated form will not be anonymous because verified respondent email is critical for the class social-behaviour analysis.
- the UI should make clear to the form creator that respondent email will be collected and used as part of the study dataset.

## Response Spreadsheet

Every generated form must have a linked Google Sheets spreadsheet for responses.

The spreadsheet must:

- be created at the same time as the form
- be linked as the form response destination
- be readable by any person in the owner's Google Workspace organization

The creation response returned to the web UI must include:

- the public responder URL for filling in the form
- the response spreadsheet URL for checking answers

The responder URL must be usable by any person in the organization. The spreadsheet URL must be readable by any person in the organization.

The creation response must not include the form edit/admin URL. Administrators will access generated forms through Google Drive.

The response spreadsheet must contain only the raw linked form responses. Analysis tabs, computed summaries, and validation tabs are out of scope for form generation.

## Form Structure

The form has 7 content sections:

- `TREBALL`
- `RELACIONS`
- `SUPORT`
- `AJUDA`
- `BENESTAR`
- `Amb qui et costa més treballar?`
- `Ja està tot!`

Each of the first 6 sections contains 3 required dropdown questions:

- first option with the full category question
- `2a opció`
- `3a opció`

The final section contains 1 required multiple-choice confirmation question with a single choice, `Sí`.

Total generated questions:

- 18 required dropdown questions using the student list
- 1 required final confirmation question

## Sections And Questions

### TREBALL

Section title:

- `TREBALL. Amb quin company/a t’agrada més treballar?`

Section description:

- `Introdueix els tres companys/es amb els quals t'agrada més treballar. La primera opció és la persona amb qui més t'agrada.`

Questions:

- `TREBALL. Amb quin company/a t’agrada més treballar?`
- `2a opció`
- `3a opció`

### RELACIONS

Section title:

- `RELACIONS. Amb quins 3 companys/es t’ho passes millor a l’hora del pati o en activitats lliures`

Section description:

- `Introdueix els tres companys/es amb els quals passes més estona. La primera opció és la persona amb qui més temps passes.`

Questions:

- `RELACIONS. Amb quins 3 companys/es t’ho passes millor a l’hora del pati o en activitats lliures`
- `2a opció`
- `3a opció`

### SUPORT

Section title:

- `SUPORT. Si tinguessis un problema a l’institut, a quins companys/es demanaries ajuda?`

Section description:

- `Introdueix els tres companys/es amb els quals comptes quan necessites alguna cosa. La primera opció és la persona de més confiança.`

Questions:

- `SUPORT. Si tinguessis un problema a l’institut, a quins companys/es demanaries ajuda?`
- `2a opció`
- `3a opció`

### AJUDA

Section title:

- `AJUDA. Qui creus que ajuda més als altres a classe?`

Section description:

- `Quin són els companys/es que sempre estan quan algun altre el necessita?`

Questions:

- `AJUDA. Qui creus que ajuda més als altres a classe?`
- `2a opció`
- `3a opció`

### BENESTAR

Section title:

- `BENESTAR. Qui creus que fa sentir bé els altres?`

Section description:

- `Quins són els companys/es que ajuden més a què tothom es pugui sentir bé?`

Questions:

- `BENESTAR. Qui creus que fa sentir bé els altres?`
- `2a opció`
- `3a opció`

### Amb Qui Et Costa Més Treballar?

Section title:

- `Amb qui et costa més treballar?`

Section description:

- `Amb quins companys/es no hi ha química, i prefereixes que no et toqui en el mateix grup?`

Questions:

- `Amb qui et costa més treballar?`
- `2a opció`
- `3a opció`

### Final Confirmation

Section title:

- `Ja està tot!`

Section description:

- `Moltes gràcies per respondre amb sinceritat. Et recordem que aquest qüestionari és anònim, i ens servirà per ajudar a millorar l'ambient de la classe.`

Question:

- `He respost amb sinceritat aquest qüestionari i sóc conscient que els resultats només es faran servir per millorar l'ambient de la classe.`

Question type:

- required multiple choice

Choices:

- `Sí`

## Google Forms Implementation Notes

Apps Script should generate the form with `FormApp`.

Recommended implementation:

- receive `className` from the web UI
- create a new form with `FormApp.create(title)` using `Coneguem millor la classe - {className}`
- set the form description with `setDescription`
- collect respondent emails
- require sign-in with a verified Google account
- limit the form to one response per user
- add each section with `addSectionHeaderItem`
- add dropdown questions with `addListItem`
- set dropdown choices from the normalized student list
- mark every generated item as required
- add the final confirmation with `addMultipleChoiceItem`
- create a Google Sheets spreadsheet for responses
- set the form destination to the created spreadsheet
- share the responder form with the organization
- share the response spreadsheet as organization-readable
- return the responder URL and response spreadsheet URL to the web UI

Open implementation decision:

- none

## Machine-Readable Model

The machine-readable version of this spec is:

- `specs/coneguem-millor-form-model.json`
