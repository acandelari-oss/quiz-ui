export default function StudyMaterialCard({ status, italian, onPreferences }: any) {
  if (!status?.enabled) return null
  const text = (it: string, en: string) => italian ? it : en
  return <section aria-label={text("Materiale di studio", "Study material")} style={{ padding: 24, borderRadius: 20, border: "1px solid #263d50", background: "linear-gradient(135deg, #10232c, #101827)", marginTop: 20 }}>
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <h2 style={{ margin: 0, fontSize: 22, color: "#e2e8f0" }}>{text("Materiale di studio", "Study material")}</h2>
      <button onClick={onPreferences} style={{ background: "transparent", border: "1px solid #416070", color: "#93dfdf", padding: "8px 14px", borderRadius: 10, fontSize: 13 }}>{text("Preferenze", "Preferences")}</button>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))", gap: 24, marginTop: 22 }}>
      {["quiz", "flashcards"].map(activity => {
        const pool = status.pools?.find((p: any) => p.activity === activity)
        const preparing = ["queued", "running", "retry_wait"].includes(pool?.status)
        const available = Number(pool?.available || 0), target = Number(pool?.target_count || 100)
        const label = activity === "quiz" ? text("Domande", "Questions") : "Flashcard"
        return <div key={activity}>
          <div style={{ color: "#9baec0", fontSize: 14 }}>{label}</div>
          <div style={{ color: "#f1f5f9", marginTop: 6 }}><strong style={{ fontSize: 28 }}>{available}</strong><span style={{ marginLeft: 8, color: "#a7bac9", fontSize: 14 }}>{preparing ? `/ ${target} · ${text("in preparazione", "preparing")}` : text("disponibili", "available")}</span></div>
          {preparing && <progress aria-label={label} value={available} max={target} style={{ width: "100%", height: 6, accentColor: "#2fbdb4", marginTop: 12 }} />}
          {pool?.status === "failed" && <p style={{ color: "#fbbf24", fontSize: 13, marginBottom: 0 }}>{text("Preparazione interrotta. Il materiale già pronto resta disponibile.", "Preparation stopped. Material already prepared remains available.")}</p>}
        </div>
      })}
    </div>
    <p style={{ color: "#95a9ba", fontSize: 13, marginBottom: 0, marginTop: 20 }}>{text("Disponibilità per le preferenze correnti. Puoi usare le attività anche mentre prepariamo altro materiale.", "Availability for your current preferences. You can use activities while we prepare more material.")}</p>
  </section>
}
