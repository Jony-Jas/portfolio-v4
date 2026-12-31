// The small words around your content: buttons, form labels, messages. Change any of them under "labels" in site.json.
// These are the ones used when a word is missing there.
export const defaults = {
  header: {
    skip: 'Skip to the content',
    map: 'Map',
    mapTitle: 'Where to?',
    mapClose: 'Fold it up',
    sound: 'Sound',
    calm: 'Calm the sea',
    step: 'step to the sea',
    steps: 'steps to the sea',
    arrived: 'steps left, you made it',
    stepShort: 'step',
    stepsShort: 'steps',
  },
  links: {
    achievement: 'See it',
    project: 'Have a look',
    moreProjects: 'Show more projects',
    more: 'Read more',
    home: 'Back to shore',
  },
  sandpad: {
    ideas: 'Out of ideas?',
    heart: 'A heart',
    star: 'A star',
    sun: 'A sun',
  },
  form: {
    name: 'Your name',
    email: 'Your email',
    note: 'Your note',
    send: 'Put it in the bottle',
    opensMail: 'This opens your mail app with the note written out.',
    goesStraight: 'It goes straight to my inbox.',
    subject: 'A note from {name}',
    needsName: 'Add your name so I know who wrote.',
    needsEmail: 'Add an email I can answer, like name@example.com.',
    needsNote: 'The note is still empty.',
    oneMissing: 'One thing is missing.',
    someMissing: 'A few things are missing.',
    mailOpened: 'Your mail app should be open now. Press send there and it is on its way.',
    sending: 'Rolling up your note.',
    sent: 'It is in the bottle. Thank you, I will write back.',
    sentBack: 'The sea sent it back, so your mail app should be open now with the same note. Press send there.',
    tooLong: 'It is a long one, so only the start fits in there. Copy the whole note and paste it over.',
    rescue: 'Nothing opened? Write to {email} or {copy}.',
    copy: 'copy the note',
    copied: 'Your note is copied.',
    failed: 'The sea sent it back. Try again in a moment.',
    noAddress: 'This note has no address yet. Try one of the other links on this page.',
  },
  // Only heard by people who use a screen reader.
  spoken: {
    logo: 'Back to the start',
    menu: 'Main',
    tags: 'Made with',
    previousPostcard: 'Previous postcard',
    nextPostcard: 'Next postcard',
    sandpad: 'An empty patch of sand. Draw on it with a finger, a pen or the mouse.',
    heart: 'love by',
    newTab: 'Opens in a new tab',
  },
};

export const readLabels = (labels = {}) =>
  Object.fromEntries(Object.entries(defaults).map(([group, words]) => [group, { ...words, ...(labels[group] || {}) }]));
