import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArchivePayload, archiveMessages, archiveRequest } from '../../services/chatArchive'

// Identity follows the first message across view remounts. Weak keys retain no chat
// after the application discards it; clearing a conversation creates a new entry.
const snapshots = new WeakMap<object, { id?: string; title: string; saved?: string }>()
export default function SaveChatButton({ projectId, activity, messages, subject = '', disabled = false }: {
  projectId: string; activity: ArchivePayload['activity']; messages: any[]; subject?: string; disabled?: boolean
}) {
  const { i18n } = useTranslation()
  const it = i18n.language.startsWith('it')
  const first = messages[0]
  if (!first || typeof first !== 'object') return null
  let record = snapshots.get(first)
  if (!record) { record = { title: `${activity === 'ask' ? 'Ask DOUNO' : 'Oral Exam'}${subject ? ` — ${subject}` : ''}`.slice(0, 200) }; snapshots.set(first, record) }
  return <SaveSnapshot key={`${projectId}:${activity}`} {...{ projectId, activity, messages, subject, disabled, it, record }} />
}

function SaveSnapshot({ projectId, activity, messages, subject, disabled, it, record }: {
  projectId: string; activity: ArchivePayload['activity']; messages: any[]; subject: string; disabled: boolean; it: boolean;
  record: { id?: string; title: string; saved?: string }
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [, refresh] = useState(0)
  const payload = { activity, title: record.title.trim(), subject, messages: archiveMessages(messages) }
  const fingerprint = JSON.stringify(payload)
  const saved = record.saved === fingerprint
  return <div style={{ marginTop: 8 }}>
    <label style={{ fontSize: 12 }}>{it ? 'Titolo in archivio' : 'Archive title'}
      <input value={record.title} maxLength={200} disabled={busy} onChange={event => {
        record.title = event.target.value; refresh(n => n + 1)
      }} style={{ display: 'block', maxWidth: '100%', width: 300, background: '#111827', color: 'white', border: '1px solid #374151', padding: 8, borderRadius: 6 }} />
    </label>
    <button type="button" disabled={disabled || busy || saved || !payload.title || !payload.messages.length} onClick={async () => {
      if (busy) return
      setBusy(true); setError(false)
      try {
        record.id ||= crypto.randomUUID()
        await archiveRequest(projectId, `/${record.id}`, { method: 'PUT', body: fingerprint })
        record.saved = fingerprint; refresh(n => n + 1)
      } catch { setError(true) } finally { setBusy(false) }
    }} style={{ marginTop: 6, padding: '8px 14px', borderRadius: 8, background: '#134e4a', color: 'white', border: '1px solid #2FA4A9', cursor: 'pointer' }}>
      {busy ? (it ? 'Salvataggio…' : 'Saving…') : saved ? (it ? 'Salvato' : 'Saved') : record.saved ? (it ? 'Aggiorna nell’archivio' : 'Update archive') : (it ? 'Salva nell’archivio' : 'Save to archive')}
    </button>
    <p role="status" style={{ fontSize: 12, color: error ? '#fca5a5' : '#9ca3af', margin: '6px 0' }}>
      {error ? (it ? 'Salvataggio non riuscito. Riprova: la chat è ancora disponibile.' : 'Save failed. Try again: your chat is still available.') : (it ? 'La conversazione viene archiviata solo quando premi Salva o Aggiorna.' : 'The conversation is archived only when you press Save or Update.')}
    </p>
  </div>
}
