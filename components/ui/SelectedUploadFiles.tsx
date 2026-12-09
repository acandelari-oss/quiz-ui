import type { Dispatch, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { uploadFileKey } from "../../utils/selectedUploadFiles"

type Props = {
  files: File[] | null
  setFiles: Dispatch<SetStateAction<File[] | null>>
  disabled?: boolean
}

export default function SelectedUploadFiles({ files, setFiles, disabled = false }: Props) {
  const { i18n } = useTranslation()
  const italian = i18n.language.startsWith("it")
  return <section aria-label="Selected files" style={{ margin: "18px 0", minWidth: 0 }}>
    <div style={{ border: "1px solid rgba(148,163,184,.25)", borderRadius: 14, padding: 18, background: "rgba(15,23,42,.48)" }}>
      <h3 style={{ margin: "0 0 10px", color: "white", fontSize: 17 }}>Selected files <span style={{ color: "#94a3b8" }}>({files?.length || 0})</span></h3>
      {!files?.length ? <p style={{ color: "#94a3b8", margin: 0 }}>{italian ? "Nessun file selezionato." : "No files selected."}</p> :
        <ul style={{ listStyle: "none", padding: 0, margin: 0, maxHeight: 260, overflowY: "auto" }}>
          {files.map(file => <li key={uploadFileKey(file)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: "1px solid rgba(148,163,184,.12)" }}>
            <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", color: "#e2e8f0" }}>{file.name}</span>
            <button type="button" disabled={disabled} aria-label={`${italian ? "Rimuovi" : "Remove"} ${file.name}`} onClick={() => setFiles(current => (current || []).filter(item => uploadFileKey(item) !== uploadFileKey(file)))} style={{ flexShrink: 0, background: "transparent", border: "1px solid #475569", borderRadius: 7, color: "#cbd5e1", padding: "6px 10px", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? .5 : 1 }}>{italian ? "Rimuovi" : "Remove"}</button>
          </li>)}
        </ul>}
      <p style={{ color: "#94a3b8", margin: "12px 0 0", fontSize: 13 }}>{italian ? "Puoi aggiungere altri file anche da cartelle diverse." : "You can add more files from different folders."}</p>
    </div>
    <p style={{ color: "#cbd5e1", margin: "14px 0 0", fontSize: 14 }}>{italian ? "Formati accettati:" : "Accepted formats:"} PDF (.pdf), Word (.docx), PowerPoint (.pptx).</p>
  </section>
}
