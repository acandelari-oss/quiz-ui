import { useState } from "react"
import { useTranslation } from "react-i18next"

export default function ChatPdfButton({ onExport, disabled = false, className }: {
  onExport: () => Promise<void>
  disabled?: boolean
  className?: string
}) {
  const { i18n } = useTranslation()
  const italian = i18n.language.startsWith('it')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  return <div style={{ marginTop: 8 }}>
    <button type="button" className={className} disabled={disabled || busy}
      onClick={async () => {
        setBusy(true); setError(false)
        try { await onExport() } catch { setError(true) } finally { setBusy(false) }
      }}
      style={{ background: '#2563eb', color: 'white', border: 'none', padding: '8px 14px',
        borderRadius: 8, cursor: disabled || busy ? 'default' : 'pointer', opacity: disabled || busy ? 0.5 : 1,
        fontWeight: 600, fontSize: 13 }}>
      {busy ? (italian ? 'Preparazione PDF…' : 'Preparing PDF…') : (italian ? 'Scarica chat PDF' : 'Download chat PDF')}
    </button>
    {error && <p role="alert" style={{ color: '#fca5a5', fontSize: 12 }}>
      {italian ? 'Impossibile creare il PDF. Riprova: la chat è ancora disponibile.' : 'Could not create the PDF. Try again: your chat is still available.'}
    </p>}
  </div>
}
