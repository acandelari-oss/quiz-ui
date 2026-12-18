import Image from "next/image";
import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { supabase } from "../lib/supabase";
import { shellHeaderCell } from "./layoutStyles";

export default function Sidebar({ 
  inventoryStatus,
  uploadNotice,
  uploadInProgress,
  onDismissUploadNotice,
  onReviewUpload,
  onUploadNewFiles,
  uploadBusy,
  activeView,
  handleSidebarNavigation,
  loadResults,
  loadSummary,
  projectId,
  projectName,
  projectStudyMode,
  loadFlashcards,
  availableFlashcards,
  previousQuizzes,
  setStarted,
  setFinished,
  setAnswers,
  loadPreviousQuizzes,
  loadQuizStats,
  topics = [],
  setLanguage,
  compactMode = false,
  mobileHome = false
}: any) {
   // Dentro il componente Sidebar
        const [mounted, setMounted] = useState(false);
        const { t: translate } = useTranslation();
        const { i18n, t } = useTranslation();
        const [numToReview, setNumToReview] = useState(availableFlashcards || 0);
        const moduleStatusSummary = buildModuleStatusSummary(
          topics || [],
          projectName,
          projectStudyMode,
          translate
        )

        const changeLanguage = (lng: string) => {
          i18n.changeLanguage(lng)

          setLanguage(
            lng === "it" ? "Italian" : "English"
          )
          console.log("🌍 CHANGE LANGUAGE:", lng)
        }
        const handleLogout = async () => {
          try {
            await supabase.auth.signOut()
          } catch (error) {
            console.error("Logout failed:", error)
          } finally {
            window.location.reload()
          }
        }
        const navigate = (view: string) => {
          handleSidebarNavigation(view)
        }
  // Questo useEffect gira SOLO sul client dopo il primo render
  useEffect(() => {
    setMounted(true);
  }, []);

  // Se non è ancora montato, restituisci un placeholder o null 
  // per evitare che il server mandi testo che il client cambierà
  if (!mounted) {
    return <div style={{ width: mobileHome ? "100%" : compactMode ? 56 : 260 }}></div>; // Mantieni lo spazio della sidebar vuoto
  }

  return (
    <aside>
    <div className="desktop-sidebar-scroll" style={{
      ...sidebar,
      width: mobileHome ? "100%" : compactMode ? 56 : 260,
      padding: mobileHome ? "22px 28px 24px" : compactMode ? "12px 6px" : "8px 20px 20px",
      alignItems: compactMode ? "center" : "stretch"
    }}>

      {/* LOGO */}
      {mobileHome ? (
        <div style={mobileHomeLogoBox}>
          <div style={mobileHomeLogoText}>DO•U•NO</div>
        </div>
      ) : !compactMode && (
        <div style={logoBox}>
          <Image
            src="/douno-logo4.png"
            width={180}
            height={180}
            alt="DOUNO Logo"
            style={{ display: "block", maxWidth: "100%", height: "auto" }}
          />
        </div>
      )}

      <button
        type="button"
        style={{ ...navItemStyle(activeView === "learning_home", compactMode), border: 0, fontFamily: "inherit", fontSize: "inherit", cursor: "pointer" }}
        onClick={() => navigate("learning_home")}
        title={translate('stats.Dashboard')}
        aria-label={translate('stats.Dashboard')}
        aria-current={activeView === "learning_home" ? "page" : undefined}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" style={{ flexShrink: 0 }}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
        {!compactMode && translate('stats.Dashboard')}
      </button>

      {uploadNotice && <div role="status" aria-label={translate(`backgroundUpload.${uploadNotice}`)} title={translate(`backgroundUpload.${uploadNotice}`)} style={{ flexShrink: 0, margin: "10px 0", padding: compactMode ? "8px 3px" : 10, border: "1px solid #2FA4A9", borderRadius: 8, color: "#cbd5e1", fontSize: 12, overflowWrap: "anywhere", maxWidth: "100%" }}>
        <span>{compactMode ? (uploadInProgress ? "↑…" : uploadNotice === "ready" ? "✓" : "!") : translate(`backgroundUpload.${uploadNotice}`)}</span>
        {compactMode && <span style={{ display: "block", fontSize: 9 }}>{translate(uploadInProgress ? "backgroundUpload.busyShort" : uploadNotice === "ready" ? "backgroundUpload.readyShort" : "backgroundUpload.errorShort")}</span>}
        {!compactMode && uploadInProgress && <p style={{ margin: "6px 0 0" }}>{translate("backgroundUpload.keepStudying")}</p>}
        {!uploadInProgress && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
          {uploadNotice === "ready" && <button type="button" onClick={onReviewUpload} title={translate("backgroundUpload.review")} aria-label={translate("backgroundUpload.review")} style={{ padding: 4, fontSize: 11 }}>{compactMode ? "→" : translate("backgroundUpload.review")}</button>}
          <button type="button" onClick={onDismissUploadNotice} aria-label={translate("backgroundUpload.dismiss")} style={{ padding: 4 }}>×</button>
        </div>}
      </div>}

      {/* PROJECT */}
	      {!compactMode && (
	      <div style={sectionTitle}>
	         {translate('stats.Project')}
	      </div>
	      )}

	      {!compactMode && !mobileHome && projectId && (
	        <div style={currentProjectCard}>
	          <div style={currentProjectEyebrow}>
	            {translate("stats.Current project")}
	          </div>
	          <div style={currentProjectName}>
	            {projectName || translate("stats.Project")}
	          </div>
	          <div style={currentProjectStatusRow}>
	            <span
	              style={{
	                ...currentProjectStatusDot,
	                background: moduleStatusSummary.pendingCount > 0
	                  ? "#f59e0b"
	                  : "#22c55e"
	              }}
	            />
	            <span>
	              {moduleStatusSummary.statusLabel}
	            </span>
	          </div>
          <button type="button" onClick={onUploadNewFiles} disabled={uploadBusy} style={{ width: "100%", marginTop: 12, whiteSpace: "normal", background: "#243047", color: "#dffeff" }}>
            Upload new files
          </button>
	          {moduleStatusSummary.totalModules > 1 && (
	            <div style={currentProjectMeta}>
	              {translate("stats.modules in study mode count", {
	                accepted: moduleStatusSummary.acceptedCount,
	                total: moduleStatusSummary.totalModules
	              })}
	            </div>
	          )}
	          {moduleStatusSummary.pendingCount > 0 && (
	            <div style={currentProjectWarning}>
	              {translate("stats.modules still in review count", {
	                count: moduleStatusSummary.pendingCount
	              })}
	            </div>
	          )}
	        </div>
	      )}

          {(compactMode || mobileHome) && projectId && (
            <button type="button" onClick={onUploadNewFiles} disabled={uploadBusy} title="Upload new files" aria-label="Upload new files" style={{ background: "#243047", padding: "10px 6px", marginBottom: 12 }}>
              {compactMode ? "↑＋" : "Upload new files"}
            </button>
          )}
	      <div style={navItemStyle(activeView === "create_project", compactMode)} onClick={() => navigate("create_project")} title={translate('stats.Create project')}>
        <img
          src="/icons/new-project.svg"
          alt=""
          width={24}
          height={24}
        />
        {!compactMode && translate('stats.Create project')}
      </div>

      <div style={navItemStyle(activeView === "load_project", compactMode)} onClick={() => navigate("load_project")} title={translate('stats.Load project')}>
        <img
          src="/icons/load-project.svg"
          alt=""
          width={24}
          height={24}
        />
        {!compactMode && translate('stats.Load project')}
      </div>

      <div
        style={navItemStyle(activeView === "manage_projects", compactMode)}
        onClick={() => {
          console.log("🔥 CLICK MANAGE PROJECTS")
          navigate("manage_projects")
        }}
        title={translate('stats.Manage projects')}
      >
        <img
          src="/icons/manage-project.svg"
          alt=""
          width={24}
          height={24}
        />
        {!compactMode && translate('stats.Manage projects')}
      </div>

      <div 
        style={navItemStyle(activeView === "topics", compactMode)} 
        onClick={() => navigate("topics")}
        title={translate('stats.Topics Dashboard')}
      >
        <img
          src="/icons/topic-dashboard-side.svg"
          alt=""
          width={24}
          height={24}
        />
        {!compactMode && translate('stats.Topics Dashboard')}
      </div>

      <div
        style={navItemStyle(activeView === "relationship_lab", compactMode)}
        onClick={() => navigate("relationship_lab")}
        title="Relationship Lab"
      >
        <img
          src="/icons/topic-map.svg"
          alt=""
          width={24}
          height={24}
        />
        {!compactMode && "Relationship Lab"}
      </div>

      <div style={divider} />

      {/* STUDY */}
      {!compactMode && (
      <div style={sectionTitle}>
       {translate('stats.Study')}
      </div>
      )}

      <div
        style={navItemStyle(activeView === "ask_setup" || activeView === "ask", compactMode)}
        onClick={() => {
          navigate("ask_setup")
        }}
        title={translate('stats.Ask question')}
      >
        <img
          src="/icons/ask-side.svg"
          alt=""
          width={24}
          height={24}
        /> {!compactMode && translate('stats.Ask question')}
      </div>



      <div
        style={navItemStyle(activeView === "active_recall_setup" || activeView === "active_recall", compactMode)}
        onClick={() => {
          navigate("active_recall_setup")
        }}
        title={translate('stats.Memory check')}
      >
        <img
          src="/icons/memory-check-side.svg"
          alt=""
          width={24}
          height={24}
        /> {!compactMode && translate('stats.Memory check')}
      </div>

      <div
        style={navItemStyle(activeView === "generate_flashcards", compactMode)}
        onClick={() => {
          navigate("generate_flashcards")
        }}
        title={translate('stats.Generate flashcards')}
      >
        <img
          src="/icons/flashcards-side.svg"
          alt=""
          width={24}
          height={24}
        /> {!compactMode && <span style={{ whiteSpace: "nowrap" }}>{translate('stats.Generate flashcards')}{inventoryStatus?.enabled && <small style={{ display: "block", color: "#22c55e", fontSize: 11, fontWeight: 400, marginTop: 3 }}>{Number(inventoryStatus.pools?.find((p: any) => p.activity === "flashcards")?.available || 0)} {i18n.language.startsWith("it") ? "disponibili" : "available"}</small>}</span>}
      </div>

  
   
    <div
      style={navItemStyle(activeView === "flashcards", compactMode)}
      onClick={async (e) => {
        // Impediamo conflitti di eventi
        e.preventDefault();
        e.stopPropagation();

        if (projectId) {
          await loadFlashcards(projectId);
          
          navigate("flashcards");
        }
      }}
      title={translate('stats.Load flashcards')}
    >
      <img
        src="/icons/flashcard-library-side.svg"
        alt=""
        width={24}
        height={24}
      /> {!compactMode && translate('stats.Load flashcards')}
      {!compactMode && <span style={{ marginLeft: 6, color: "#9ca3af" }}>
        ({availableFlashcards || 0})
      </span>}
    </div>



    <div
        style={navItemStyle(activeView === "quiz", compactMode)}
        onClick={() => {
          navigate("quiz")
        }}
        title={translate('stats.Generate quiz')}
      >
        <img
          src="/icons/quiz-side.svg"
          alt=""
          width={24}
          height={24}
        /> {!compactMode && <span style={{ whiteSpace: "nowrap" }}>{translate('stats.Generate quiz')}{inventoryStatus?.enabled && <small style={{ display: "block", color: "#22c55e", fontSize: 11, fontWeight: 400, marginTop: 3 }}>{Number(inventoryStatus.pools?.find((p: any) => p.activity === "quiz")?.available || 0)} {i18n.language.startsWith("it") ? "disponibili" : "available"}</small>}</span>}
      </div>

      <div
        style={navItemStyle(activeView === "previous_quizzes", compactMode)}
        onClick={async () => {
          if(projectId){
            await loadPreviousQuizzes(projectId)
          }

          navigate("previous_quizzes")

        }}
        title={translate('stats.Previous quizzes')}
      >
        <img
          src="/icons/quiz-history-side.svg"
          alt=""
          width={24}
          height={24}
        />{!compactMode && translate('stats.Previous quizzes')}
        {!compactMode && <span style={{marginLeft:6,color:"#9ca3af"}}>
          ({previousQuizzes?.length || 0})
        </span>}
      </div>

      <div
      style={navItemStyle(activeView === "study_session_setup" || activeView === "study_session", compactMode)}
      onClick={() => {
        navigate("study_session_setup")
      }}
      title={translate('stats.Study Session')}
            >
      <img
        src="/icons/study-session-side.svg"
        alt=""
        width={24}
        height={24}
      /> {!compactMode && translate('stats.Study Session')}
      </div>
 

      

      <div style={divider} />

      {/* QUIZ */}
      {!compactMode && (
      <div style={sectionTitle}>
        {translate('stats.Stats & Planner')}
      </div>
      )}

      

      <div
        style={navItemStyle(activeView === "planner_view", compactMode)}
        onClick={() => navigate("planner_view")}
        title={translate('stats.Study planner')}
      >
        <img
          src="/icons/study-planner-side.svg"
          alt=""
          width={24}
          height={24}
        />{!compactMode && translate('stats.Study planner')}
      </div>

      <div
        style={navItemStyle(activeView === "results_summary", compactMode)}
        onClick={async () => {
          if(projectId){
            // Se loadSummary non è definita nel Workspace o passata come prop, 
            // caricheremo i dati direttamente dentro SummaryView tramite useEffect.
            await loadResults(projectId) 
          }

          navigate("results_summary")
        }}
        title={translate('stats.Results & Summary')}
      >
        <img
          src="/icons/summary-side.svg"
          alt=""
          width={24}
          height={24}
        /> {!compactMode && translate('stats.Results & Summary')}
      </div>

      
      <button type="button" disabled={!projectId}
        style={{ ...navItemStyle(activeView === "pdf_archive", compactMode), width: "100%", border: "none", textAlign: "left" }}
        onClick={() => navigate("pdf_archive")}
        title={i18n.language.startsWith('it') ? 'Archivio PDF' : 'PDF archive'}>
        <img src="/icons/summary-side.svg" alt="" width={24} height={24} />
        {!compactMode && (i18n.language.startsWith('it') ? 'Archivio PDF' : 'PDF archive')}
      </button>

      <div style={desktopUserSectionShell}>
       

      
        <div style={mobileHome ? mobileHomeUtilityRow : compactMode ? compactUtilityColumn : desktopLanguageRow}>
          {mobileHome ? (
            <>
              <label style={mobileHomeLanguageLabel}>
                {translate('stats.Language')}:
                <select
                  value={i18n.language.startsWith("it") ? "it" : "en"}
                  onChange={(event) => changeLanguage(event.target.value)}
                  style={mobileHomeLanguageSelect}
                >
                  <option value="en">English</option>
                  <option value="it">Italiano</option>
                </select>
              </label>
              <img
                src="/icons/user.svg"
                alt="Account"
                role="button"
                tabIndex={0}
                style={toolbarIcon}
                onClick={() => alert("Account area coming soon")}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    alert("Account area coming soon")
                  }
                }}
              />
              <img
                src="/icons/logout.svg"
                alt="Logout"
                role="button"
                tabIndex={0}
                style={toolbarIcon}
                onClick={handleLogout}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    handleLogout()
                  }
                }}
              />
            </>
          ) : compactMode ? (
            <>
              <button
                type="button"
                onClick={() => changeLanguage(i18n.language.startsWith("it") ? "en" : "it")}
                style={compactIconButton}
                aria-label="Language"
              >
                {i18n.language.startsWith("it") ? "🇮🇹" : "🇬🇧"}
              </button>
              <img
                src="/icons/user.svg"
                alt="Account"
                role="button"
                tabIndex={0}
                style={compactToolbarIcon}
                onClick={() => alert("Account area coming soon")}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    alert("Account area coming soon")
                  }
                }}
              />
              <img
                src="/icons/logout.svg"
                alt="Logout"
                role="button"
                tabIndex={0}
                style={compactToolbarIcon}
                onClick={handleLogout}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    handleLogout()
                  }
                }}
              />
            </>
          ) : (
            <>
              <label style={desktopLanguageLabel}>
                <span style={desktopLanguageIcon}>◎</span>
                <span>{translate('stats.Language')}</span>
                <select
                  value={i18n.language.startsWith("it") ? "it" : "en"}
                  onChange={(event) => changeLanguage(event.target.value)}
                  style={desktopLanguageSelect}
                >
                  <option value="en">English</option>
                  <option value="it">Italiano</option>
                </select>
              </label>
              <button
                type="button"
                style={desktopUserButton}
                onClick={() => alert("Account area coming soon")}
              >
                <img src="/icons/user.svg" alt="" width={28} height={28} />
                <span>
                  <strong>Account</strong>
                </span>
                <span style={desktopUserChevron}>›</span>
              </button>
              <button
                type="button"
                style={desktopUtilityButton}
                onClick={handleLogout}
              >
                <img src="/icons/logout.svg" alt="" width={24} height={24} />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>
      </div>  
    </div>
    </aside>
  );
}

function buildModuleStatusSummary(
  topics: any[],
  projectName: string,
  projectStudyMode: string,
  translate: (key: string, options?: any) => string
) {
  const normalizedStudyMode = String(projectStudyMode || "").toLowerCase()
  const modulesById = new Map<string, {
    name: string
    topics: any[]
  }>()

  ;(Array.isArray(topics) ? topics : []).forEach((topic: any) => {
    const moduleId = String(topic?.module_id || "project")
    const moduleName = String(topic?.module_name || projectName || translate("stats.Project"))

    if (!modulesById.has(moduleId)) {
      modulesById.set(moduleId, {
        name: moduleName,
        topics: []
      })
    }

    modulesById.get(moduleId)?.topics.push(topic)
  })

  const modules = Array.from(modulesById.values())
  const acceptedCount = modules.length > 0
    ? modules.filter(module =>
        module.topics.length > 0
        && module.topics.every(topic =>
          Boolean(topic?.accepted_for_study || topic?.taxonomy_locked)
        )
      ).length
    : (normalizedStudyMode === "learning" ? 1 : 0)
  const totalModules = modules.length > 0 ? modules.length : (projectName ? 1 : 0)
  const pendingCount = Math.max(totalModules - acceptedCount, 0)

  let statusLabel = translate("stats.Review mode")

  if (totalModules > 0 && pendingCount === 0) {
    statusLabel = translate("stats.Study mode")
  } else if (normalizedStudyMode === "learning") {
    statusLabel = translate("stats.Partially in study mode")
  }

  return {
    acceptedCount,
    totalModules,
    pendingCount,
    statusLabel
  }
}

const sidebar = {
  width: 260,
  height: "100%",
  background: "#080a10",
  color: "#e5e7eb",
  borderRight: "1px solid #1f2937",
  display: "flex",
  flexDirection: "column" as const,
  padding: 20,
  fontSize: 16,
  flexShrink: 0,
  overflowY: "auto" as const,
  overflowX: "hidden" as const,
  boxSizing: "border-box" as const
};

const logoBox = {
  ...shellHeaderCell,
  minHeight: 200,
  flexShrink: 0,
  padding: "4px 0 16px",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  borderBottom: "1px solid #1f2937"
};

const mobileHomeLogoBox: React.CSSProperties = {
  flexShrink: 0,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "4px 0 34px",
  borderBottom: "1px solid #1f2937",
  marginBottom: 20
}

const mobileHomeLogoText: React.CSSProperties = {
  fontSize: "clamp(48px, 14vw, 92px)",
  fontWeight: 900,
  letterSpacing: 1.5,
  lineHeight: 1,
  background: "linear-gradient(90deg, #1778d4, #36f2ed, #1778d4)",
  WebkitBackgroundClip: "text",
  color: "transparent"
}

const sectionTitle = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontWeight: 600,
  marginTop: 10,
  marginBottom: 8,
  color: "#36f2ed",
  fontSize: 18
};

const currentProjectCard: React.CSSProperties = {
  flexShrink: 0,
  border: "1px solid rgba(54, 242, 237, 0.18)",
  borderRadius: 14,
  background:
    "linear-gradient(145deg, rgba(15, 23, 42, 0.88), rgba(2, 6, 23, 0.82))",
  padding: "12px 12px",
  margin: "0 0 12px",
  boxShadow: "0 12px 28px rgba(0, 0, 0, 0.18)"
}

const currentProjectEyebrow: React.CSSProperties = {
  color: "#36f2ed",
  fontSize: 11,
  fontWeight: 900,
  letterSpacing: 0.5,
  textTransform: "uppercase",
  marginBottom: 6
}

const currentProjectName: React.CSSProperties = {
  color: "#f8fafc",
  fontSize: 14,
  fontWeight: 900,
  lineHeight: 1.25,
  overflow: "hidden",
  textOverflow: "ellipsis",
  display: "-webkit-box",
  WebkitLineClamp: 2,
  WebkitBoxOrient: "vertical"
}

const currentProjectStatusRow: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 7,
  color: "#cbd5e1",
  fontSize: 12,
  fontWeight: 800,
  marginTop: 8
}

const currentProjectStatusDot: React.CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 999,
  boxShadow: "0 0 12px currentColor"
}

const currentProjectMeta: React.CSSProperties = {
  color: "#94a3b8",
  fontSize: 11,
  lineHeight: 1.35,
  marginTop: 7
}

const currentProjectWarning: React.CSSProperties = {
  color: "#fbbf24",
  fontSize: 11,
  fontWeight: 800,
  lineHeight: 1.35,
  marginTop: 6
}

const menuItem = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "8px 10px",
  borderRadius: 6,
  cursor: "pointer"
};

function navItemStyle(active: boolean, compact: boolean): React.CSSProperties {
  return {
    ...menuItem,
    justifyContent: compact ? "center" : "flex-start",
    width: compact ? 44 : "100%",
    minHeight: compact ? 44 : 42,
    padding: compact ? "8px 0" : "8px 10px",
    color: active ? "#22c55e" : "#e5e7eb",
    fontSize: 14,
    fontWeight: active ? 700 : 400,
    background: active ? "rgba(34, 197, 94, 0.08)" : "transparent",
    boxSizing: "border-box"
  }
}

const divider = {
  height: 1,
  background: "#1f2937",
  margin: "14px 0"
};

const desktopUserSectionShell: React.CSSProperties = {
  marginTop: "auto"
}

const desktopLanguageRow: React.CSSProperties = {
  display: "flex",
  gap: 12,
  padding: "18px 0 0",
  flexDirection: "column",
  justifyContent: "center",
  borderTop: "1px solid #1f2937"
}

const desktopLanguageLabel: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  color: "#e5e7eb",
  fontWeight: 600,
  fontSize: 15,
  width: "100%"
}

const desktopLanguageIcon: React.CSSProperties = {
  color: "#36f2ed",
  fontSize: 20,
  lineHeight: 1
}

const desktopLanguageSelect: React.CSSProperties = {
  marginLeft: "auto",
  minHeight: 36,
  minWidth: 118,
  borderRadius: 12,
  border: "1px solid #1f2937",
  padding: "4px 34px 4px 12px",
  background: "#0b1220",
  color: "#f8fafc",
  fontSize: 14,
  fontWeight: 600,
  outline: "none",
  cursor: "pointer"
}

const desktopUserButton: React.CSSProperties = {
  width: "100%",
  border: "1px solid rgba(31, 41, 55, 0.9)",
  borderRadius: 14,
  background: "rgba(15, 23, 42, 0.62)",
  color: "#f8fafc",
  display: "grid",
  gridTemplateColumns: "34px 1fr auto",
  alignItems: "center",
  gap: 10,
  padding: "12px 12px",
  textAlign: "left",
  cursor: "pointer"
}

const desktopUtilityButton: React.CSSProperties = {
  width: "100%",
  border: "1px solid transparent",
  borderRadius: 12,
  background: "transparent",
  color: "#e5e7eb",
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "10px 12px",
  cursor: "pointer",
  fontSize: 15
}

const desktopUserChevron: React.CSSProperties = {
  color: "#9ca3af",
  fontSize: 26,
  lineHeight: 1
}

const compactUtilityColumn: React.CSSProperties = {
  display: "flex",
  gap: 8,
  padding: "16px 0",
  flexDirection: "column",
  alignItems: "center",
  marginTop: "auto"
}

const compactIconButton: React.CSSProperties = {
  width: 44,
  height: 44,
  border: "1px solid #1f2937",
  borderRadius: 10,
  background: "transparent",
  color: "#36f2ed",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  fontSize: 18
}

const mobileHomeUtilityRow: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 14,
  padding: "24px 6px 0",
  marginTop: "auto",
  borderTop: "1px solid #1f2937",
  flexWrap: "wrap"
}

const mobileHomeLanguageLabel: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  color: "#36f2ed",
  fontWeight: 700,
  fontSize: 20
}

const mobileHomeLanguageSelect: React.CSSProperties = {
  minHeight: 36,
  borderRadius: 18,
  border: "1px solid #1f2937",
  padding: "4px 34px 4px 14px",
  background: "#f8fafc",
  color: "#111827",
  fontSize: 16
}

const toolbarIcon: React.CSSProperties = {
  width: 34,
  height: 34,
  objectFit: "contain",
  cursor: "pointer",
  opacity: 0.95
}

const compactToolbarIcon: React.CSSProperties = {
  width: 30,
  height: 30,
  objectFit: "contain",
  cursor: "pointer",
  opacity: 0.95
}
