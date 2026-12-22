import { TRACKS } from './content.js';
export const MODES = {
  ask: { name: 'Ask anything', group: 'Understand', hint: 'Ask a question or paste a problem' },
  simple: { name: 'Explain simply', group: 'Understand', hint: 'What should I explain in simple words?' },
  steps: { name: 'Work it out', group: 'Understand', hint: 'Paste a maths, physics or chemistry problem' },
  example: { name: 'Worked example', group: 'Understand', hint: 'Which topic? For example: vectors' },
  compare: { name: 'Compare', group: 'Understand', hint: 'Which two? For example: mitosis and meiosis' },
  hint: { name: 'Hints only', group: 'Think for yourself', hint: 'Paste a problem you are stuck on' },
  socratic: { name: 'Question me', group: 'Think for yourself', hint: 'Which topic should I ask you about?' },
  teach: { name: 'Teach it back', group: 'Think for yourself', hint: 'Explain a topic in your own words' },
  check: { name: 'Check my answer', group: 'Exam practice', hint: 'Type the question, then "my answer:" and your answer' },
  essay: { name: 'Essay feedback', group: 'Exam practice', hint: 'Put the question on line 1, then paste your essay' },
  coach: { name: 'What to study', group: 'Exam practice', hint: 'Ask what to work on next' },
  summary: { name: 'Summarise', group: 'Make something', hint: 'Name a topic, or paste text' },
  quiz: { name: 'Make a quiz', group: 'Make something', hint: 'Name a topic, or paste text' },
  cards: { name: 'Make flashcards', group: 'Make something', hint: 'Name a topic, or paste text' },
  map: { name: 'Make a mind map', group: 'Make something', hint: 'Name a topic, or paste text' },
  words: { name: 'Key words in 中文 / 日本語', group: 'Make something', hint: 'Which word or topic?' },
};
export const GROUPS = [...new Set(Object.values(MODES).map((m) => m.group))];
export const OPTIONS = {
  length: { name: 'Answer length', values: { short: 'Short', normal: 'Normal', long: 'Detailed' }, start: 'normal' },
  level: { name: 'Level', values: { auto: 'Match my exams', ...Object.fromEntries(Object.entries(TRACKS).map(([k, t]) => [k, t.name])) }, start: 'auto' },
  words: { name: 'Add key words in', values: { none: 'English only', zh: '中文', ja: '日本語', both: 'Both' }, start: 'none' },
  style: { name: 'Teacher style', values: { friendly: 'Friendly', coach: 'Coach', strict: 'Strict examiner', calm: 'Calm and patient' }, start: 'friendly' },
};
export const SWITCHES = {
  notes: { name: 'Use my notes', note: 'Lets the AI answer from notes you have added.', start: true },
  how: { name: 'Show how it decided', note: 'Shows which topics the network considered, and how sure it was.', start: false },
  type: { name: 'Show replies gradually', note: 'Replies appear a few words at a time. Tap the reply to see it all.', start: true },
  speak: { name: 'Read replies aloud', note: 'Speaks each reply when it is ready.', start: false },
};
export const defaults = () => Object.fromEntries([...Object.entries(OPTIONS), ...Object.entries(SWITCHES)].map(([k, o]) => [k, o.start]));

// A study app is the wrong helper for a crisis, so these messages get a fixed, human answer.
const CRISIS = /\b(kill(ing)? myself|end(ing)? my life|suicid(e|al)|want(ed)? to die|(hurt(ing)?|harm(ing)?|cut(ting)?) myself|self[- ]?harm|better off dead)\b|自杀|自殺|不想活|想死|死にたい|消えたい|自傷|自残/i;
export const inCrisis = (s) => CRISIS.test(s);
export const CRISIS_REPLY = 'I\'m really glad you said something, and I\'m sorry it feels this heavy. I\'m only a study app, so I can\'t give you the help you deserve here, but a person can.\n\n**If you might be in danger now, call your local emergency number.**\n\nPlease tell someone you trust today: a parent, a relative, a teacher or a school counsellor. You can say, "I\'m not okay and I need help."\n\nYou can find a free helpline for your country at **findahelpline.com**. Studying can wait.';
