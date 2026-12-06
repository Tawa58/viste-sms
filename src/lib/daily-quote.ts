const LINES = [
  'A careful answer is worth more than a hurried one.',
  'Read the question twice, then write once.',
  'Small practice each day builds a strong result.',
  'Ask when you do not understand. That is how learning starts.',
  'Neat work makes a clear mind.',
  'Help a classmate, and the lesson stays with you.',
  'Finish what you begin before you open something new.',
  'Mistakes are a map. Correct them and move on.',
  'Listen fully, then speak.',
  'Bring your books, your pen, and your attention.',
  'The learner who revises today walks into the exam ready.',
  'Respect the lesson, the teacher, and the person beside you.',
  'One more worked example is better than one more worry.',
  'Keep your notes in order. Your future self will thank you.',
]

/** One short line for the calendar day. The same line stays up until midnight. */
export function dailyEducationQuote(date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 0)
  const day = Math.floor((date.getTime() - start.getTime()) / 86_400_000)
  const index = ((day % LINES.length) + LINES.length) % LINES.length
  return LINES[index] ?? LINES[0]
}
