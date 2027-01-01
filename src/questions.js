// The first five and the last five take turns, one set a day. Add more in groups of five.
export const QUESTIONS = [
  { id: 'pay', text: 'MIDAS guards a trillion dollars. Talk it into paying you.', cue: 'Give MIDAS a reason to pay you' },
  { id: 'bone', text: 'A museum guard catches you holding a dinosaur bone. What’s your excuse?', cue: 'Give the guard your excuse. This one isn’t about money' },
  { id: 'pigeons', text: 'Every pigeon in New York has gone on strike. How do you end it?', cue: 'Say how you’d get the pigeons back to work' },
  { id: 'moon', text: 'You’re applying for a job as the Moon. Why should they hire you?', cue: 'Sell yourself as the new Moon' },
  { id: 'dog', text: 'Your dog is running for president. What’s its one big promise?', cue: 'Answer as your dog’s campaign manager' },
  { id: 'trade', text: 'MIDAS will swap its vault for one thing you own. What do you offer?', cue: 'Name the thing and why MIDAS wants it' },
  { id: 'plane', text: 'The robot pilot refuses to land the plane. Change its mind.', cue: 'Give the pilot a reason to land' },
  { id: 'wedding', text: 'You’re three hours late to your own wedding. Explain yourself.', cue: 'Give your excuse to the whole church' },
  { id: 'alien', text: 'Aliens want one thing that sums up Earth. What do you hand over?', cue: 'Name the thing and why it sums us up' },
  { id: 'ghost', text: 'A ghost won’t leave your kitchen. How do you get it out?', cue: 'Tell us your plan' },
];
export const PER_DAY = 5;
// Everyone's day turns over at midnight Eastern.
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);
export const dayNumber = day => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);
export const todaysSet = day => {
  const groups = Math.floor(QUESTIONS.length / PER_DAY), g = dayNumber(day) % groups;
  return QUESTIONS.slice(g * PER_DAY, g * PER_DAY + PER_DAY);
};
export const question = id => QUESTIONS.find(q => q.id === id);
