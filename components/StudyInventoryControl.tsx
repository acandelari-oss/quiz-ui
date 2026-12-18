import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import { supabase } from "../lib/supabase"

type Preferences = { quiz_difficulty: string; quiz_style: string; quiz_language: string; flashcard_language: string }
export type StudyInventoryHandle = { openPreferences: () => void; confirmEntry: () => Promise<Preferences | null> }
type Props = { projectId: string; studying: boolean; italian: boolean; difficulty: string; style: string; onPreferences: (p: Preferences) => void; onStatus: (value: any) => void }

const StudyInventoryControl = forwardRef<StudyInventoryHandle, Props>(function StudyInventoryControl(props, ref) {
  const [status, setStatus] = useState<any>(null)
  const [toast, setToast] = useState(false)
  const notified = useRef(new Set<string>())
  const [draft, setDraft] = useState<Preferences | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef<{ resolve: (p: Preferences | null) => void; reject: (e: Error) => void } | null>(null)
  const project = useRef(props.projectId)
  project.current = props.projectId
  const text = (it: string, en: string) => props.italian ? it : en
  async function api(path: string, method = "GET", body?: unknown) {
    const { data } = await supabase.auth.getSession()
    if (!data.session) throw new Error(text("Accedi di nuovo per continuare.", "Please sign in again."))
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/projects/${props.projectId}/${path}`, {
      method, headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
    const value = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : text("Impossibile aggiornare il materiale di studio.", "Could not update study material."))
    return value
  }
  async function refresh() {
    if (!props.projectId) return null
    const id = props.projectId
    const value = await api("study-inventory")
    if (project.current === id) { setStatus(value); props.onStatus(value) }
    return value
  }
  function defaults(value: any): Preferences {
    const language = props.italian ? "Italian" : "English"
    return value?.preferences ? { ...value.preferences, quiz_language: language, flashcard_language: language } : { quiz_difficulty: props.difficulty || "medium", quiz_style: props.style || "balanced", quiz_language: language, flashcard_language: language }
  }
  useImperativeHandle(ref, () => ({
    openPreferences() { setError(""); setDraft(defaults(status)) },
    async confirmEntry() {
      const value = await refresh()
      if (!value?.enabled) return null
      setError(""); setDraft(defaults(value))
      return new Promise<Preferences | null>((resolve, reject) => { pending.current = { resolve, reject } })
    }
  }))
  useEffect(() => {
    setStatus(null); props.onStatus(null); setDraft(null); setToast(false)
    pending.current?.reject(new Error("Project changed")); pending.current = null
    if (!props.projectId) return
    let stopped = false
    const update = () => { if (!stopped) refresh().catch(() => {}) }
    update()
    const interval = setInterval(update, 15000)
    return () => { stopped = true; clearInterval(interval) }
  }, [props.projectId, props.studying])
  useEffect(() => {
    if (draft && !dialog.current?.open) dialog.current?.showModal()
    if (!draft && dialog.current?.open) dialog.current?.close()
  }, [draft])
  useEffect(() => {
    const notice = status?.notifications?.[0]
    if (!props.studying || !notice || notified.current.has(props.projectId)) return
    notified.current.add(props.projectId)
    setToast(true)
    api(`study-inventory/notifications/${notice.id}`, "PATCH").catch(() => { notified.current.delete(props.projectId) })
  }, [status, props.projectId, props.studying])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(false), 8000)
    return () => clearTimeout(timer)
  }, [toast])
  function cancel() {
    if (saving) return
    pending.current?.reject(new Error(text("Ingresso in Study Mode annullato.", "Study Mode entry cancelled.")))
    pending.current = null; setDraft(null)
  }
  async function save() {
    if (!draft || saving) return
    setSaving(true); setError("")
    try {
      if (pending.current) {
        props.onPreferences(draft)
        pending.current.resolve(draft); pending.current = null
      } else {
        await api("study-material-preferences", "PUT", draft)
        props.onPreferences(draft)
      }
      setDraft(null); await refresh()
    } catch (e) { setError(e instanceof Error ? e.message : "Error") }
    finally { setSaving(false) }
  }
  return <>
    {toast && <div role="status" style={{ position: "fixed", bottom: 24, right: 24, zIndex: 1100, width: "min(420px, calc(100vw - 48px))", boxSizing: "border-box", padding: 18, borderRadius: 16, background: "#122b32", border: "1px solid #2FA4A9", color: "#e2e8f0", boxShadow: "0 12px 40px #0005", display: "flex", gap: 16, alignItems: "center" }}>
      <span>{text("Hai materiale di studio disponibile. Puoi iniziare quando vuoi.", "Study material is available. You can start whenever you like.")}</span>
      <button onClick={() => setToast(false)} aria-label={text("Chiudi", "Dismiss")} style={{ background: "transparent", color: "inherit", border: 0, padding: 4, flexShrink: 0 }}>×</button>
    </div>}
    <dialog ref={dialog} onCancel={event => { event.preventDefault(); cancel() }} aria-labelledby="inventory-preferences-title" style={{ width: "min(480px, calc(100vw - 24px))", boxSizing: "border-box", borderRadius: 16, padding: 24, background: "#111827", color: "#e2e8f0", border: "1px solid #475569" }}>
      <h2 id="inventory-preferences-title">{text("Come preferisci i quiz?", "How do you prefer your quizzes?")}</h2>
      <p>{text("Prepareremo domande e flashcard in background. Potrai cambiare queste preferenze in qualsiasi momento.", "We will prepare questions and flashcards in the background. You can change these preferences at any time.")}</p>
      {draft && <>
        <label style={{ display: "block", marginTop: 16 }}>{text("Difficoltà", "Difficulty")}
          <select value={draft.quiz_difficulty} onChange={e => setDraft({ ...draft, quiz_difficulty: e.target.value })} disabled={saving} style={{ display: "block", width: "100%", padding: 10 }}>
            <option value="easy">{text("Facile", "Easy")}</option><option value="medium">{text("Media", "Medium")}</option><option value="hard">{text("Difficile", "Hard")}</option>
          </select>
        </label>
        <label style={{ display: "block", marginTop: 16 }}>{text("Stile", "Style")}
          <select value={draft.quiz_style} onChange={e => setDraft({ ...draft, quiz_style: e.target.value })} disabled={saving} style={{ display: "block", width: "100%", padding: 10 }}>
            <option value="exam">{text("Conoscenze (Exam)", "Knowledge (Exam)")}</option><option value="reasoning">{text("Ragionamento", "Reasoning")}</option><option value="balanced">{text("Bilanciato", "Balanced")}</option>
          </select>
        </label>
        <p>{text("Queste due impostazioni riguardano i quiz. Le flashcard hanno una riserva separata.", "These settings apply to quizzes. Flashcards have a separate reserve.")}</p>
        <p>{text("Lingua del materiale", "Material language")}: {draft.quiz_language}</p>
      </>}
      {error && <p role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 12, marginTop: 18 }}><button onClick={cancel} disabled={saving}>{text("Annulla", "Cancel")}</button><button onClick={save} disabled={saving}>{saving ? "…" : text("Conferma", "Confirm")}</button></div>
    </dialog>
  </>
})
export default StudyInventoryControl
