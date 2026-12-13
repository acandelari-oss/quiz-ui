export function oralFeedback(data: any, italian = false) {
  const evaluated = ['answer', 'integration'].includes(data.intent) && ['correct', 'partial', 'incorrect'].includes(data.evaluation)
  const labels = italian
    ? {correct: 'Corretta', partial: 'Da completare o correggere', incorrect: 'Da rivedere'}
    : {correct: 'Correct', partial: 'Needs completion or correction', incorrect: 'Needs revision'}
  const parts: string[] = []
  if (evaluated) parts.push(`${italian ? 'Valutazione' : 'Evaluation'}: ${labels[data.evaluation as keyof typeof labels]}`)
  if (data.feedback) parts.push(data.feedback)
  for (const [key, label] of [['wrong_claims', italian ? 'Correzioni' : 'Corrections'], ['unverified_claims', italian ? 'Da verificare' : 'Not verified']] as const) {
    if (evaluated && Array.isArray(data[key]) && data[key].length) parts.push(`${label}:\n${data[key].map((s: string) => `- ${s}`).join('\n')}`)
  }
  if (data.explanation) parts.push(data.explanation)
  if (data.hint) parts.push(data.hint)
  return {evaluated, content: parts.join('\n\n')}
}
