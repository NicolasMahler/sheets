export default {
  id: 'courtroom-trial',
  title: 'Courtroom Trial',
  summary: 'Put a harsh thought on trial',
  fields: [
    { id: 'accusation', label: 'Accusation', type: 'text',
      prompt: 'What harsh thought is on trial?' },
    { id: 'prosecution', label: 'Prosecution', type: 'text',
      prompt: 'What backs this thought up?' },
    { id: 'defense', label: 'Defense', type: 'text',
      prompt: "What counts against it? Could the prosecution's evidence mean something else?" },
    { id: 'verdict', label: 'Verdict', type: 'choice',
      prompt: 'What would a neutral jury decide?',
      options: [
        { value: 'guilty', label: 'Guilty', detail: 'Completely true' },
        { value: 'not-guilty', label: 'Not guilty', detail: 'Not completely true' },
      ] },
    { id: 'fairer-view', label: 'Fairer view', type: 'text',
      prompt: "What's a more balanced way to see it?" },
  ],
};
