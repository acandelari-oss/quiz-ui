/** Compact attempt label. Full topic attribution belongs to each answer. */
export function quizAttemptTopic(topics: Array<string | null | undefined>): string {
  const unique = [...new Set(topics.map(topic => (topic || "").trim()).filter(Boolean))]
  if (unique.length > 1) return "Multiple topics"
  if (!unique.length) return "General"
  // The legacy composite B-tree indexes include this display label. Preserve
  // unusually long source titles in answers, never in the indexed summary.
  return new TextEncoder().encode(unique[0]).length <= 512 ? unique[0] : "Single topic"
}
