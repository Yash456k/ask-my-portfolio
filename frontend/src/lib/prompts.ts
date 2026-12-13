export const suggestions = [
  ['What does Yash do at AIVID?', 'M3 7h18v13H3zM8 7V4h8v3M3 12q9 5 18 0M12 13v3', 'What did Yash build during his first AIVID internship?'],
  ['How does HiveNote work?', 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10', 'How do two agents hand off a task in HiveNote?'],
  ['How does NSK avoid double bookings?', 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6', 'How did Yash test double bookings at NSK?'],
  ['How does this chat find its sources?', 'M3 4q6-1 9 2 3-3 9-2v15q-6-1-9 2-3-3-9-2zM12 6v15', 'What happens when this chat can’t find an answer?'],
]

export function followUpFor(question: string) {
  return suggestions.find(([starter]) => starter.toLowerCase() === question.toLowerCase())?.[2]
}
