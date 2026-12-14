// A stored file is not proof of completed taxonomy processing.
export function documentProcessingStatus(document: { taxonomy_status?: string | null; accepted_for_study?: boolean }) {
  const status = document.taxonomy_status
  if (status === 'ignored') return { key: 'documentProcessing.ignored', color: '#fbbf24' }
  if (status === 'failed') return { key: 'documentProcessing.failed', color: '#f87171' }
  if (status === 'queued') return { key: 'documentProcessing.queued', color: '#fbbf24' }
  if (status === 'building') return { key: 'documentProcessing.building', color: '#fbbf24' }
  if (document.accepted_for_study) return { key: 'documentProcessing.study', color: '#22c55e' }
  if (status === 'ready') return { key: 'documentProcessing.ready', color: '#22c55e' }
  return { key: 'documentProcessing.acquired', color: '#94a3b8' }
}
