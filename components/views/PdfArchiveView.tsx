import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArchiveItem, ArchivePayload, archiveRequest } from '../../services/chatArchive'
import { exportConversationPDF } from '../../utils/pdfExport'

export default function PdfArchiveView({ projectId, projectName }: { projectId: string; projectName?: string }) {
  const { i18n } = useTranslation()
  const it = i18n.language.startsWith('it')
  const [items, setItems] = useState<ArchiveItem[]>([])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState(false)
  const generation = useRef(0)
  async function load(offset = 0, version = generation.current) {
    setLoading(true); setError(false)
    try {
      const data = await archiveRequest(projectId, `?offset=${offset}`)
      if (version !== generation.current) return
      setItems(previous => offset ? [...previous, ...data.items] : data.items); setMore(data.has_more)
    } catch { if (version === generation.current) setError(true) }
    finally { if (version === generation.current) setLoading(false) }
  }
  useEffect(() => {
    generation.current++; setItems([]); setMore(false)
    if (projectId) void load(0, generation.current)
    return () => { generation.current++ }
  }, [projectId])
  return <section style={{ padding: 24 }}>
    <h1>{it ? 'Archivio PDF' : 'PDF archive'}</h1>
    <p>{it ? 'Conversazioni salvate manualmente per questo progetto. Il PDF viene creato al download.' : 'Conversations manually saved for this project. PDFs are created when downloaded.'}</p>
    {!projectId ? <p>{it ? 'Seleziona un progetto.' : 'Select a project.'}</p> : <>
      {(['ask', 'oral_exam'] as const).map(activity => <section key={activity} style={{ marginTop: 24 }}>
        <h2>{activity === 'ask' ? 'Ask a Question' : 'Oral Exam'}</h2>
        {!loading && !items.some(item => item.activity === activity) && <p>{it ? 'Nessuna conversazione salvata.' : 'No saved conversations.'}</p>}
        {items.filter(item => item.activity === activity).map(item => <article key={item.id} style={{ border: '1px solid #374151', borderRadius: 10, padding: 16, marginBottom: 10 }}>
          <h3 style={{ marginTop: 0 }}>{item.title}</h3>
          <p>{new Date(item.updated_at).toLocaleString(i18n.language)} · {item.message_count} {it ? 'messaggi' : 'messages'}</p>
          <button type="button" disabled={!!busy} onClick={async () => {
            setBusy(item.id); setError(false)
            try {
              const data: ArchivePayload = await archiveRequest(projectId, `/${item.id}`)
              await exportConversationPDF({ title: data.title, projectName, subject: data.subject, messages: data.messages,
                filename: `douno_${item.activity}_${item.id}.pdf`, userLabel: it ? 'Studente' : 'Student' })
            } catch { setError(true) } finally { setBusy(null) }
          }}>{busy === item.id ? '…' : (it ? 'Scarica PDF' : 'Download PDF')}</button>
          <button type="button" disabled={!!busy} style={{ marginLeft: 12 }} onClick={async () => {
            if (!window.confirm(it ? 'Eliminare questa conversazione dall’archivio?' : 'Delete this conversation from the archive?')) return
            setBusy(item.id); setError(false)
            try { await archiveRequest(projectId, `/${item.id}`, { method: 'DELETE' }); await load() }
            catch { setError(true) } finally { setBusy(null) }
          }}>{it ? 'Elimina' : 'Delete'}</button>
        </article>)}
      </section>)}
      {loading && <p role="status">{it ? 'Caricamento…' : 'Loading…'}</p>}
      {error && <p role="alert">{it ? 'Operazione non riuscita.' : 'Operation failed.'} <button type="button" onClick={() => load()}>{it ? 'Ricarica elenco' : 'Reload list'}</button></p>}
      {more && <button type="button" disabled={loading} onClick={() => load(items.length)}>{it ? 'Mostra altre' : 'Load more'}</button>}
    </>}
  </section>
}
