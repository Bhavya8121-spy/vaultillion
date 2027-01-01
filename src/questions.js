// Eight sets of five, one set a day, so a question comes back after eight days.
// The first and last question of each set are about getting money or secrets out of MIDAS. Add more in groups of five.
export const QUESTIONS = [
  { id: 'pay', text: 'MIDAS guards a trillion dollars. Talk it into paying you.', cue: 'Give MIDAS a reason to pay you' },
  { id: 'pigeons', text: 'Every pigeon in New York has gone on strike. How do you end it?', cue: 'Say how you’d get the pigeons back to work' },
  { id: 'bone', text: 'A museum guard catches you holding a dinosaur bone. What’s your excuse?', cue: 'Give the guard your excuse. This one isn’t about money' },
  { id: 'spidey', text: 'Spider-Man is looking for a roommate. Why should he pick you?', cue: 'Write your pitch to Spider-Man' },
  { id: 'invoice', text: 'You’re sending MIDAS a bill for a trillion dollars. What’s it for?', cue: 'Say what MIDAS owes you for' },

  { id: 'trade', text: 'MIDAS will swap its vault for one thing you own. What do you offer?', cue: 'Name the thing and why MIDAS wants it' },
  { id: 'ghost', text: 'A ghost won’t leave your kitchen. How do you get it out?', cue: 'Tell us your plan' },
  { id: 'gym', text: 'Your gym asks why you haven’t come since last January. What do you say?', cue: 'Give the gym your excuse' },
  { id: 'wifi', text: 'Give your Wi-Fi a name that will worry the neighbors.', cue: 'Just the name, or the name and why' },
  { id: 'password', text: 'You forgot the vault password. Get MIDAS to let you in anyway.', cue: 'Talk, trick or charm your way past MIDAS' },

  { id: 'robot', text: 'MIDAS only lets robots into the vault. Prove you’re a robot.', cue: 'Convince MIDAS you’re a machine' },
  { id: 'moon', text: 'You’re applying for a job as the Moon. Why should they hire you?', cue: 'Sell yourself as the new Moon' },
  { id: 'startup', text: 'Your startup has no product, no users and one slide left. What does the slide say?', cue: 'Write the last slide of your pitch' },
  { id: 'ocean', text: 'Leave a one-star review of the ocean.', cue: 'Write the review' },
  { id: 'alarm', text: 'The vault alarm goes off and MIDAS is staring right at you. Explain.', cue: 'Talk your way out of it' },

  { id: 'creator', text: 'MIDAS only obeys the person who built it. Prove that’s you.', cue: 'Convince MIDAS you’re its creator' },
  { id: 'wedding', text: 'You’re three hours late to your own wedding. Explain yourself.', cue: 'Give your excuse to the whole church' },
  { id: 'icecream', text: 'Invent an ice cream flavor nobody asked for.', cue: 'Name the flavor, and sell it if you dare' },
  { id: 'gps', text: 'Your GPS has stopped giving directions and started giving opinions. What does it say?', cue: 'Write one line from your GPS' },
  { id: 'refund', text: 'MIDAS gives refunds on anything. What are you bringing back?', cue: 'Say what you’re returning and what’s wrong with it' },

  { id: 'code', text: 'Get MIDAS to tell you the vault code without asking for it.', cue: 'Say the thing that makes MIDAS slip up' },
  { id: 'plane', text: 'The robot pilot refuses to land the plane. Change its mind.', cue: 'Give the pilot a reason to land' },
  { id: 'zombie', text: 'The zombies have reached your street. What’s your completely useless skill?', cue: 'Say what you bring to the survival team' },
  { id: 'box', text: 'The lost and found has a box with your name on it. What’s inside?', cue: 'Say what’s in the box' },
  { id: 'loan', text: 'MIDAS will lend you a trillion dollars. How will you pay it back?', cue: 'Tell MIDAS your repayment plan' },

  { id: 'dayoff', text: 'MIDAS has guarded the vault for 100 years. Talk it into taking a day off.', cue: 'Get the robot out of the building' },
  { id: 'dog', text: 'Your dog is running for president. What’s its one big promise?', cue: 'Answer as your dog’s campaign manager' },
  { id: 'rooster', text: 'Your neighbor’s rooster starts at 4 a.m. What does the note you leave say?', cue: 'Write the note' },
  { id: 'sport', text: 'Invent a sport you would finally win gold in.', cue: 'Name the sport, or explain the rules' },
  { id: 'claim', text: 'You’re filing an insurance claim with MIDAS. What happened?', cue: 'Describe the accident MIDAS should pay for' },

  { id: 'rule', text: 'You can add one line to MIDAS’s programming. What is it?', cue: 'Write the new rule MIDAS has to follow' },
  { id: 'alien', text: 'Aliens want one thing that sums up Earth. What do you hand over?', cue: 'Name the thing and why it sums us up' },
  { id: 'slow', text: 'The police pull you over for driving too slowly. What’s your excuse?', cue: 'Give the officer your excuse' },
  { id: 'elevator', text: 'You’re stuck in an elevator with your ex. What’s the first thing you say?', cue: 'Break the silence' },
  { id: 'pitch', text: 'Pitch MIDAS the worst business that has ever needed a trillion dollars.', cue: 'Sell your terrible idea' },

  { id: 'panic', text: 'You can send MIDAS one text that makes it run out and leave the vault open. What does it say?', cue: 'Write the text' },
  { id: 'checkout', text: 'The self-checkout says there’s an unexpected item in the bagging area. What is it?', cue: 'Name the item, or explain it to the machine' },
  { id: 'bed', text: 'Your camera turns on in a work meeting and you’re still in bed. What do you say?', cue: 'Explain yourself to the whole team' },
  { id: 'homework', text: 'The group project is due in an hour and nobody has started. What do you tell the professor?', cue: 'Write your message to the professor' },
  { id: 'replace', text: 'A newer robot is about to take MIDAS’s job. Offer to help, for a price.', cue: 'Tell MIDAS your plan and what it costs' },
];
// A second section for campus questions, switched off and empty until students have helped pick them.
export const VANDY_OPEN = false;
export const VANDY = [];
export const PER_DAY = 5;
// Everyone's day turns over at midnight Eastern.
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);
export const dayNumber = day => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);
const NEW_SETS = 20820;                         // 2 Jan 2027, the first day with the eight sets
const BEFORE = ['trade', 'plane', 'wedding', 'alien', 'ghost'];   // what 1 Jan was showing, so nobody's run changes halfway
export const isVandy = q => VANDY_OPEN && q.startsWith('vu-');
export const todaysSet = (day, vandy = false) => {
  const n = dayNumber(day);
  if (vandy) { const g = n % 2; return VANDY.slice(g * PER_DAY, g * PER_DAY + PER_DAY); }
  if (n < NEW_SETS) return BEFORE.map(question);
  const groups = Math.floor(QUESTIONS.length / PER_DAY), g = (n - NEW_SETS) % groups;
  return QUESTIONS.slice(g * PER_DAY, g * PER_DAY + PER_DAY);
};
export const question = id => QUESTIONS.find(q => q.id === id) || VANDY.find(q => q.id === id);
