function createSociogramForm(className, studentNames, classFolder) {
  const formTitle = APP_TITLE + ' - ' + className;
  logEvent('form.create.start', {
    className: className,
    formTitle: formTitle,
    studentCount: studentNames.length
  });
  const form = FormApp.create(formTitle);
  logEvent('form.created', { formId: form.getId() });
  moveFileToFolder(form.getId(), classFolder);
  logEvent('form.movedToClassFolder', {
    formId: form.getId(),
    folderId: classFolder.getId()
  });

  form.setDescription(getFormDescription());
  form.setRequireLogin(true);
  form.setCollectEmail(true);
  form.setLimitOneResponsePerUser(true);
  form.setAcceptingResponses(true);
  logEvent('form.settingsApplied', {
    formId: form.getId(),
    requireLogin: true,
    collectVerifiedLoginEmail: true,
    emailQuestionAdded: false
  });

  getFormSections().forEach(function(section) {
    logEvent('form.addSection', {
      formId: form.getId(),
      sectionTitle: section.title,
      questionCount: section.questions.length
    });
    form.addSectionHeaderItem()
      .setTitle(section.title)
      .setHelpText(section.description);

    section.questions.forEach(function(question) {
      form.addListItem()
        .setTitle(question.title)
        .setChoiceValues(studentNames)
        .setRequired(true);
    });
  });

  logEvent('form.addFinalSection', { formId: form.getId() });
  form.addSectionHeaderItem()
    .setTitle('Ja està tot!')
    .setHelpText("Moltes gràcies per respondre amb sinceritat. Et recordem que aquest qüestionari és anònim, i ens servirà per ajudar a millorar l'ambient de la classe.");

  form.addMultipleChoiceItem()
    .setTitle("He respost amb sinceritat aquest qüestionari i sóc conscient que els resultats només es faran servir per millorar l'ambient de la classe.")
    .setChoiceValues(['Sí'])
    .setRequired(true);

  logEvent('form.createResponseSpreadsheet.start', { title: formTitle + ' - Respostes' });
  const responseSpreadsheet = SpreadsheetApp.create(formTitle + ' - Respostes');
  moveFileToFolder(responseSpreadsheet.getId(), classFolder);
  logEvent('form.createResponseSpreadsheet.end', {
    responseSpreadsheetId: responseSpreadsheet.getId(),
    folderId: classFolder.getId()
  });

  logEvent('form.setDestination.start', {
    formId: form.getId(),
    responseSpreadsheetId: responseSpreadsheet.getId()
  });
  form.setDestination(FormApp.DestinationType.SPREADSHEET, responseSpreadsheet.getId());
  logEvent('form.setDestination.end', { formId: form.getId() });

  logEvent('form.share.start', { formId: form.getId() });
  shareFileWithDomainIfPossible(form.getId(), DriveApp.Permission.VIEW);
  logEvent('form.shareSpreadsheet.start', { responseSpreadsheetId: responseSpreadsheet.getId() });
  shareFileWithDomainIfPossible(responseSpreadsheet.getId(), DriveApp.Permission.VIEW);

  const result = {
    formId: form.getId(),
    formPublicLink: form.getPublishedUrl(),
    responseSpreadsheetId: responseSpreadsheet.getId(),
    spreadsheetReadLink: responseSpreadsheet.getUrl()
  };
  logEvent('form.create.end', {
    formId: result.formId,
    responseSpreadsheetId: result.responseSpreadsheetId
  });
  return result;
}

function getFormDescription() {
  return [
    'Aquest qüestionari ens ajudarà a entendre millor com funciona el grup classe i a millorar la convivència i el treball entre tots.',
    '',
    'No hi ha respostes correctes o incorrectes: és important contestar amb sinceritat i respecte. Les respostes seran confidencials i només s’utilitzaran per ajudar a fer que la classe funcioni millor.',
    '',
    'Gràcies per la vostra participació.'
  ].join('\n');
}

function getFormSections() {
  return [
    {
      title: 'TREBALL. Amb quin company/a t’agrada més treballar?',
      description: "Introdueix els tres companys/es amb els quals t'agrada més treballar. La primera opció és la persona amb qui més t'agrada.",
      questions: [
        { title: 'TREBALL. Amb quin company/a t’agrada més treballar?' },
        { title: '2a opció' },
        { title: '3a opció' }
      ]
    },
    {
      title: 'RELACIONS. Amb quins 3 companys/es t’ho passes millor a l’hora del pati o en activitats lliures',
      description: 'Introdueix els tres companys/es amb els quals passes més estona. La primera opció és la persona amb qui més temps passes.',
      questions: [
        { title: 'RELACIONS. Amb quins 3 companys/es t’ho passes millor a l’hora del pati o en activitats lliures' },
        { title: '2a opció' },
        { title: '3a opció' }
      ]
    },
    {
      title: 'SUPORT. Si tinguessis un problema a l’institut, a quins companys/es demanaries ajuda?',
      description: 'Introdueix els tres companys/es amb els quals comptes quan necessites alguna cosa. La primera opció és la persona de més confiança.',
      questions: [
        { title: 'SUPORT. Si tinguessis un problema a l’institut, a quins companys/es demanaries ajuda?' },
        { title: '2a opció' },
        { title: '3a opció' }
      ]
    },
    {
      title: 'AJUDA. Qui creus que ajuda més als altres a classe?',
      description: 'Quin són els companys/es que sempre estan quan algun altre el necessita?',
      questions: [
        { title: 'AJUDA. Qui creus que ajuda més als altres a classe?' },
        { title: '2a opció' },
        { title: '3a opció' }
      ]
    },
    {
      title: 'BENESTAR. Qui creus que fa sentir bé els altres?',
      description: 'Quins són els companys/es que ajuden més a què tothom es pugui sentir bé?',
      questions: [
        { title: 'BENESTAR. Qui creus que fa sentir bé els altres?' },
        { title: '2a opció' },
        { title: '3a opció' }
      ]
    },
    {
      title: 'Amb qui et costa més treballar?',
      description: 'Amb quins companys/es no hi ha química, i prefereixes que no et toqui en el mateix grup?',
      questions: [
        { title: 'Amb qui et costa més treballar?' },
        { title: '2a opció' },
        { title: '3a opció' }
      ]
    }
  ];
}
