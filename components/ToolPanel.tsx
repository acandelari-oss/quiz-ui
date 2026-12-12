import { appendUploadFiles } from "../utils/selectedUploadFiles"
import SelectedUploadFiles from "./ui/SelectedUploadFiles"
import OralAudioToggle from "./ui/OralAudioToggle"
import TopicsView from "./views/TopicsView"
import React, { useState } from "react"
import { useTranslation } from 'react-i18next';
import { shellHeaderCell } from "./layoutStyles"
import {
  getTopicModuleLabel,
  logCategoryScope,
  resolveCategoryTopicObjects,
  TopicScopeItem
} from "../utils/topics"
import CategoryLabel from "@/components/ui/CategoryLabel"

export default function ToolPanel({


oralAudioEnabled,
setOralAudioEnabled,
activeView,
setActiveView,
projectName,

askQuestion,
setAskQuestion,
askDocuments,
asking,

numQuestions = 10,
setNumQuestions = () => {},

difficulty,
setDifficulty,

language,
setLanguage,

timerMinutes,
setTimerMinutes,

generateQuiz,
generateFlashcards,

projects,

setProjectName,
createProject,
creatingProject = false,
selectProject,
projectId,
files,
setFiles,
uploadFiles,
uploadWorkflowActive = false,
documents,

topics,
loadingTopics,
topicsOpen,
setTopicsOpen,
selectedTopic,
setSelectedTopic,
selectedTopics,
setSelectedTopics,
compactMode,

availableFlashcards = 0,
studyCount,
setStudyCount,
loadStudyFlashcards,
flashcards,
generatingFlashcards,
loadingFlashcards,

previousFlashcards,
studyMode,
setStudyMode,
status,
uploadStatus,
uploadModuleName = "",
setUploadModuleName = () => {},
currentEditableUploadModule,
uploadDestinationControl,
toolMode,
questionStyle,
setQuestionStyle,
plannerSessionActive = false,
priorityCategories = [],


}: any) {

  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([])
  const [uploadedFiles, setUploadedFiles] = React.useState<File[]>([])
  const topicLabel = selectedTopic || "General";
  const { t: translate, i18n } = useTranslation();
  const isItalian = i18n.language.startsWith('it')
  const explicitGenerationScope = activeView === 'quiz' || activeView === 'generate_flashcards'
  const [expandedCategories, setExpandedCategories] = React.useState<Record<string, boolean>>({})
  const categoryListId = React.useId()
  const selectionEntry = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (!explicitGenerationScope) {
      selectionEntry.current = null
      return
    }
    const key = `${projectId}:${activeView}`
    if (loadingTopics || !topics?.length || selectionEntry.current === key) return
    selectionEntry.current = key
    const allowed = new Set(topics.map((topic: TopicScopeItem) => String(topic.id)))
    const existing = (selectedTopics || []).filter((topic: TopicScopeItem) => allowed.has(String(topic.id)))
    const focused = selectedTopic?.id && allowed.has(String(selectedTopic.id)) ? [selectedTopic] : []
    const chosen = existing.length ? existing : focused.length ? focused : topics
    const groupKeys = new Set(chosen.map((topic: TopicScopeItem) => `${topic.module_id || 'legacy'}::${topic.category || 'General'}`))
    setSelectedTopics(topics.filter((topic: TopicScopeItem) => groupKeys.has(`${topic.module_id || 'legacy'}::${topic.category || 'General'}`)))
  }, [activeView, projectId, loadingTopics, topics, explicitGenerationScope, selectedTopic, selectedTopics, setSelectedTopics])
  const generationTopics = (selectedTopics || []).filter((topic: TopicScopeItem) =>
    topic.id && (topics || []).some((available: TopicScopeItem) => String(available.id) === String(topic.id)))
  const [maxQuestions, setMaxQuestions] = useState(5)
  const [sessionDuration, setSessionDuration] = useState(20)
  const [studyConfig, setStudyConfig] = useState({
    flashcards: 8,
    recall: 3,
    quiz: 5
  })
  const continuingExistingModule = Boolean(currentEditableUploadModule?.id)
  const uploadDisabled = Boolean(uploadWorkflowActive) || (!continuingExistingModule && !String(uploadModuleName || "").trim())

  const categoryGroups = React.useMemo(() => {
    const groups = new Map<string, {
      key: string
      category: string
      moduleId: string | null
      moduleName: string
      moduleOrderIndex: number | null
      categoryOrderIndex: number | null
      topics: TopicScopeItem[]
    }>()

    for (const topic of (topics || []) as TopicScopeItem[]) {
      const category = topic.category || "General"
      const moduleId = topic.module_id || null
      const key = `${moduleId || "legacy"}::${category}`
      const existing = groups.get(key)

      if (existing) {
        existing.topics.push(topic)
        existing.moduleOrderIndex = minNullable(existing.moduleOrderIndex, topic.module_order_index ?? null)
        existing.categoryOrderIndex = minNullable(existing.categoryOrderIndex, topic.category_order_index ?? null)
      } else {
        groups.set(key, {
          key,
          category,
          moduleId,
          moduleName: getTopicModuleLabel(topic),
          moduleOrderIndex: topic.module_order_index ?? null,
          categoryOrderIndex: topic.category_order_index ?? null,
          topics: [topic]
        })
      }
    }

    return Array.from(groups.values()).sort((a, b) => {
      const moduleOrder = compareNullable(a.moduleOrderIndex, b.moduleOrderIndex)
      if (moduleOrder !== 0) return moduleOrder

      const categoryOrder = compareNullable(a.categoryOrderIndex, b.categoryOrderIndex)
      if (categoryOrder !== 0) return categoryOrder

      const moduleNameOrder = a.moduleName.localeCompare(b.moduleName)
      if (moduleNameOrder !== 0) return moduleNameOrder

      return a.category.localeCompare(b.category)
    })
  }, [topics])

  const hasMultipleModuleScopes = React.useMemo(
    () => new Set(categoryGroups.map(group => group.moduleId || "legacy")).size > 1,
    [categoryGroups]
  )

  const selectedTopicKeys = new Set(
    (selectedTopics || [])
      .flatMap(getTopicScopeComparisonKeys)
      .filter(Boolean)
  )

  const isCategorySelected = (
    categoryTopics: TopicScopeItem[]
  ) => {
    const topicKeys = categoryTopics
      .flatMap(getTopicScopeComparisonKeys)
      .filter(Boolean)

    return (
      topicKeys.length > 0
      && topicKeys.every((key: string) => selectedTopicKeys.has(key))
    )
  }

  const toggleCategory = (
    category: string,
    moduleId?: string | null
  ) => {
    const categoryTopics = resolveCategoryTopicObjects(
      category,
      topics || [],
      moduleId
    )
    const categoryTopicKeys = new Set(
      categoryTopics
        .flatMap(getTopicScopeComparisonKeys)
        .filter(Boolean)
    )

    if (isCategorySelected(categoryTopics)) {
      setSelectedTopics(
        (selectedTopics || []).filter(
          (topic: string | TopicScopeItem) =>
            !getTopicScopeComparisonKeys(topic).some(key => categoryTopicKeys.has(key))
        )
      )
      console.log("CATEGORY SELECTED:", category)
      console.log("RESOLVED TOPIC COUNT:", 0)
      console.log("RESOLVED TOPIC IDS COUNT:", 0)
      return
    }

    const additions = categoryTopics
      .filter(
        topic => !getTopicScopeComparisonKeys(topic).some(key => selectedTopicKeys.has(key))
      )

    setSelectedTopics([
      ...(selectedTopics || []),
      ...additions
    ])
    logCategoryScope(category, categoryTopics)
  }

  const allCategoriesSelected = categoryGroups.every(group => isCategorySelected(group.topics))
  const noTopicsSelected = generationTopics.length === 0

  const renderCategorySelector = (
    label: string,
    accentColor = "#22c55e"
  ) => (
    <div style={{ marginBottom: 20 }}>
      <label style={{
        fontSize: 11,
        color: "#9ca3af",
        letterSpacing: 0.5,
        marginBottom: 8,
        display: "block"
      }}>
        {explicitGenerationScope ? (isItalian ? 'SELEZIONA LE CATEGORIE' : 'SELECT CATEGORIES TO COVER') : label}
      </label>

      {explicitGenerationScope && <div style={{ fontSize: 12, marginBottom: 8 }}>
        <div>{categoryGroups.filter(group => isCategorySelected(group.topics)).length} / {categoryGroups.length} {isItalian ? 'categorie selezionate' : 'categories selected'}</div>
        <button type="button" disabled={allCategoriesSelected}
          style={{ opacity: allCategoriesSelected ? 0.4 : 1, cursor: allCategoriesSelected ? 'default' : 'pointer' }}
          onClick={() => { setSelectedTopic(null); setSelectedTopics(topics || []) }}>
          {isItalian ? 'Seleziona tutte' : 'Select all'}
        </button>{' · '}
        <button type="button" disabled={noTopicsSelected}
          style={{ opacity: noTopicsSelected ? 0.4 : 1, cursor: noTopicsSelected ? 'default' : 'pointer' }}
          onClick={() => { setSelectedTopic(null); setSelectedTopics([]) }}>
          {isItalian ? 'Deseleziona tutte' : 'Deselect all'}
        </button>
        {generationTopics.length === 0 && <div role="status">
          {isItalian ? 'Seleziona almeno una categoria.' : 'Select at least one category.'}
        </div>}
      </div>}

      <div tabIndex={0} role="group"
        aria-label={isItalian ? 'Categorie disponibili' : 'Available categories'}
        style={{
        maxHeight: explicitGenerationScope ? "320px" : "250px",
        minHeight: 0,
        overflowY: "auto",
        overscrollBehaviorY: "contain",
        scrollbarGutter: "stable",
        padding: "10px"
      }}>
        {categoryGroups.map(({ key, category, moduleId, moduleName, topics: categoryTopics }, categoryIndex) => {
          const selected = isCategorySelected(categoryTopics)
          const expansionKey = `${projectId}:${activeView}:${key}`
          const expanded = Boolean(expandedCategories[expansionKey])
          const listId = `${categoryListId}-${categoryIndex}`

          return (
            <div key={key}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label
              style={{
                display: "flex",
                flex: 1,
                minWidth: 0,
                alignItems: "center",
                gap: "10px",
                padding: "6px 0",
                cursor: "pointer",
                fontSize: "13px",
                color: selected ? accentColor : "#cbd5e1"
              }}
            >
              <input
                type="checkbox"
                checked={selected}
                onChange={() => toggleCategory(category, moduleId)}
                style={{ accentColor }}
              />

              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <CategoryLabel
                  category={category}
                  priorityCategories={priorityCategories}
                />
                {hasMultipleModuleScopes && moduleName && (
                  <span style={{
                    color: selected ? accentColor : "#8b949e",
                    fontSize: 10,
                    fontWeight: 500,
                    letterSpacing: 0.2,
                    opacity: 0.8
                  }}>
                    {moduleName}
                  </span>
                )}
              </span>
            </label>
            {explicitGenerationScope && <button type="button"
              aria-expanded={expanded} aria-controls={listId}
              aria-label={`${expanded ? (isItalian ? 'Nascondi argomenti' : 'Hide topics') : (isItalian ? 'Mostra argomenti' : 'Show topics')}: ${category}`}
              onClick={() => setExpandedCategories(current => ({ ...current, [expansionKey]: !current[expansionKey] }))}
              style={{ background: 'transparent', border: 'none',
                color: '#cbd5e1', padding: '6px 8px', cursor: 'pointer', flexShrink: 0 }}>
              <span aria-hidden="true">{expanded ? '▾' : '▸'}</span> {categoryTopics.length} {isItalian || categoryTopics.length === 1 ? 'topic' : 'topics'}
            </button>}
            </div>
            {explicitGenerationScope && <ul id={listId} hidden={!expanded}
              style={{ margin: '4px 0 12px 26px', paddingLeft: 14, color: '#9ca3af', fontSize: 12, lineHeight: 1.5 }}>
              {categoryTopics.map(topic => <li key={String(topic.id)} style={{ padding: '3px 0', overflowWrap: 'anywhere' }}>
                {topic.topic || topic.title}
              </li>)}
            </ul>}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div style={panel}>
      
      {projectName && activeView !== "create_project" && (
      <div
        style={{
          ...shellHeaderCell,
          flexDirection: "column",
          alignItems: "stretch",
          justifyContent: "center",
          background: "#111827",
          border: "1px solid #374151",
          borderRadius: 12,
          padding: 10,
          marginBottom: 16
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "#36f2ed",
            letterSpacing: 1,
            textTransform: "uppercase"
          }}
        >
          Active Project
        </div>

        <div
          style={{
            marginTop: 8,
            fontSize: 18,
            fontWeight: 700,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            gap: 8
          }}
        >
           {projectName}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginTop: 12
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#1f2937",
              borderRadius: 8,
              padding: "6px 10px",
              fontSize: 12,
              color: "#d1d5db"
            }}
          >
           <img
            src="/icons/document.svg"
            width={18}
            height={18}
            alt=""
          /> uploaded files: {documents?.length || 0}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#1f2937",
              borderRadius: 8,
              padding: "6px 10px",
              fontSize: 12,
              color: "#d1d5db"
            }}
          >
          <img
            src="/icons/category-topic-side.svg"
            width={18}
            height={18}
            alt=""
          />
          Topics: {topics?.length || 0}
          </div>
        </div>
      </div>
    )}

      {plannerSessionActive && (
        <div style={plannerSessionNotice}>
          You are currently following a Planner session.
        </div>
      )}

      {/* ========================= */}
      {/* CREATE PROJECT */}
      {/* ========================= */}
      {activeView === "create_project" && (
        <>
          <h3>{translate('stats.Create Project')}</h3>

          {/* STEP 1 */}
          <div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>
              {translate('stats.1. Project Name')}
            </div>

            <input
              placeholder="Enter project name..."
              value={projectName || ""}
              onChange={(e) => setProjectName(e.target.value)}
              style={input}
            />

            <button
              onClick={createProject}
              disabled={!projectName?.trim() || creatingProject}
              style={{
                ...button,
                opacity: (!projectName?.trim() || creatingProject) ? 0.5 : 1,
                cursor: (!projectName?.trim() || creatingProject) ? "not-allowed" : "pointer"
              }}
            >
              {creatingProject
                ? translate('stats.Creating project...')
                : translate('stats.Create project')}
            </button>
          </div>

          <hr style={{ borderColor: "#374151", margin: "16px 0" }} />

          {/* STEP 2 */}
          <div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>
              {translate('stats.2. Upload Documents')}
            </div>

            {!projectId ? (
              <div style={{ color: "#9ca3af", fontSize: 13 }}>
                {translate('stats.Create the project first to enable document upload.')}
              </div>
            ) : (
              <>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                  disabled={uploadWorkflowActive}
                  onChange={(e) => { const incoming = Array.from(e.target.files || []); setFiles((current: File[] | null) => appendUploadFiles(current, incoming)); e.target.value = "" }}
                  style={input}
                />
                <SelectedUploadFiles files={files} setFiles={setFiles} disabled={uploadWorkflowActive} />
                {uploadDestinationControl}
              <label style={{display:"block", marginTop:10}}>
                  <span style={{display:"block", color:"#cbd5e1", fontSize:13, fontWeight:600, marginBottom:6}}>
                    {continuingExistingModule ? "Current Study Module" : "Study Module name"}
                  </span>
                  <input
                    value={continuingExistingModule
                      ? currentEditableUploadModule?.name || "Current module"
                      : uploadModuleName || ""}
                    onChange={(event) => setUploadModuleName(event.target.value)}
                    disabled={uploadWorkflowActive || continuingExistingModule}
                    placeholder="e.g. Lecture 1, Chapter 3, Slides 1–20"
                    style={input}
                  />
                </label>
                {continuingExistingModule && (
                  <div style={{ fontSize: 12, color: "#8ddfff", marginTop: 6, fontWeight: 700 }}>
                    New files will be added to this module until you enter Study Mode.
                  </div>
                )}
                <div style={{ fontSize: "12px", color: "#9ca3af", marginTop: "6px" }}>
                  Accepted formats: PDF, Word (.docx), and PowerPoint (.pptx). Text-based documents work best.
                </div>

                <button
                  onClick={uploadFiles}
                  disabled={uploadDisabled}
                  style={{
                    marginTop: 10,
                    padding: "8px 12px",
                    background: uploadDisabled ? "#1f2937" : "#2563eb",
                    color: "white",
                    border: "none",
                    borderRadius: 6,
                    cursor: uploadDisabled ? "not-allowed" : "pointer",
                    opacity: uploadDisabled ? 0.65 : 1
                  }}
                >
                  {uploadDisabled
                    ? translate('stats.Upload in progress')
                    : translate('stats.Upload documents')}
                </button>

                {uploadStatus && (
                  <div style={statusBox}>
                    {uploadStatus}
                  </div>
                )}

                {documents?.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>
                      {translate('stats.Uploaded documents')}
                    </div>

                    {documents.map((doc: any, i: number) => (
                      <div
                        key={i}
                        style={{
                          fontSize: 13,
                          color: "#22c55e",
                          marginBottom: 4
                        }}
                      >
                        ✔ {doc.title}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* ========================= */}
      {/* LOAD PROJECT */}
      {/* ========================= */}
      {activeView === "load_project" && (
        <>
          <h3>{translate('stats.Load Project')}</h3>

          <div style={{marginBottom:8,fontWeight:600}}>
            {translate('stats.Select project')}
          </div>

          <div style={projectList}>
            {projects?.map((p:any)=>(
              <div
                key={p.id}
                onClick={()=>selectProject(p.id)}
                style={{
                  padding:"8px 10px",
                  background:p.id===projectId ? "#1f2937" : "#111827",
                  borderBottom:"1px solid #374151",
                  color:"white",
                  fontSize:14,
                  cursor:"pointer"
                }}
              >
                {p.name}
              </div>
            ))}
          </div>

          {projectId && (
            <>
              <label style={{display:"block", marginTop:16}}>{translate('stats.Upload documents')}</label>

              <input
                type="file"
                multiple
                accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                disabled={uploadWorkflowActive}
                  onChange={(e) => { const incoming = Array.from(e.target.files || []); setFiles((current: File[] | null) => appendUploadFiles(current, incoming)); e.target.value = "" }}
                style={input}
              />

              <SelectedUploadFiles files={files} setFiles={setFiles} disabled={uploadWorkflowActive} />
                {uploadDestinationControl}
              <label style={{display:"block", marginTop:10}}>
                <span style={{display:"block", color:"#cbd5e1", fontSize:13, fontWeight:600, marginBottom:6}}>
                  {continuingExistingModule ? "Current Study Module" : "Study Module name"}
                </span>
                <input
                  value={continuingExistingModule
                    ? currentEditableUploadModule?.name || "Current module"
                    : uploadModuleName || ""}
                  onChange={(event)=>setUploadModuleName(event.target.value)}
                  disabled={uploadWorkflowActive || continuingExistingModule}
                  placeholder="e.g. Lecture 1, Chapter 3, Slides 1–20"
                  style={input}
                />
              </label>
              {continuingExistingModule && (
                <div style={{ fontSize: 12, color: "#8ddfff", marginTop: 6, fontWeight: 700 }}>
                  New files will be added to this module until you enter Study Mode.
                </div>
              )}

              <button
                onClick={uploadFiles}
                disabled={uploadDisabled}
                style={{
                  ...button,
                  opacity: uploadDisabled ? 0.5 : 1,
                  cursor: uploadDisabled ? "not-allowed" : "pointer"
                }}
              >
                {uploadDisabled
                  ? translate('stats.Upload in progress')
                  : "Upload files"}
              </button>

              {uploadStatus && (
                <div style={statusBox}>
                  {uploadStatus}
                </div>
              )}
              {/* DOCUMENT LIST */}

              {documents?.length > 0 && (

              <div style={{marginTop:20}}>

              <div style={{fontWeight:600, marginBottom:6}}>
              {translate('stats.Uploaded documents')}
              </div>

              {documents.map((doc:any,i:number)=>(

              <div
              key={i}
              style={{
              fontSize:13,
              color:"#e5e7eb",
              marginBottom:4
              }}
              >
              • {doc.title}
              </div>

              ))}

              </div>

              )}
              {/* TOPIC LIST */}

              {topics?.length > 0 && (

              <div style={{marginTop:20}}>

              <div style={{fontWeight:600, marginBottom:6}}>
              {translate('stats.Detected topics')}
              </div>

              {topics.map((t:any,i:number)=>(

              <div
              key={i}
              style={{
              fontSize:13,
              color:"#9ca3af",
              marginBottom:4
              }}
              >
              • {t.topic}
              </div>

              ))}

              </div>

              )}
            </>
          )}
        </>
      )}

      {activeView === "ask_setup" && (
        <div style={{ padding: "0px" }}>

          <h3 style={{
            fontSize: 15,
            fontWeight: 600,
            marginBottom: 12
          }}>
            Ask AI Tutor
          </h3>
          <p style={{
            color: "#9ca3af",
            fontSize: 13,
            marginBottom: 14,
            lineHeight: 1.5
          }}>
            Select one or more categories to focus your AI conversation.
          </p>

          {renderCategorySelector("SELECT CATEGORIES TO FOCUS")}
          <button
            onClick={() => setActiveView("ask")}
            style={{
              marginTop: 10,
              padding: "10px",
              background: "#2563eb",
              border: "none",
              color: "white",
              borderRadius: 6,
              cursor: "pointer",
              width: "100%"
            }}
          >
            Start Conversation
          </button>

        </div>
      )}

      

    {/* ========================= */}
      {/* GENERATE FLASHCARDS VIEW  */}
      {/* ========================= */}
      
      {activeView === "generate_flashcards" && !plannerSessionActive && (
        <>
          <h3 style={{
            fontSize: 15,
            fontWeight: 600,
            marginBottom: 12
          }}>
            {translate('stats.Generate Flashcards')}
          </h3>

          {renderCategorySelector("SELECT CATEGORIES TO COVER")}

          <div style={{
            fontSize: 13,
            marginBottom: 4
          }}>
            {translate('stats.Number of cards')}
          </div>

          <input
            type="number"
            value={numQuestions}
            onChange={(e) => setNumQuestions(Number(e.target.value))}
            style={input}
          />

          <button
            onClick={() => generateFlashcards({ selectedTopics: generationTopics, selectedTopic: null })}
            disabled={generatingFlashcards || generationTopics.length === 0}
            style={{
              ...button,
              marginTop: 15,
              background: generatingFlashcards
                ? "#334155"
                : "#22c55e",
              cursor: generatingFlashcards
                ? "not-allowed"
                : "pointer"
            }}
          >
            {generatingFlashcards
              ? "Generating..."
              : translate('stats.Generate')}
          </button>

        </>
      )}
      


      {/* ========================= */}
      {/* STUDY FLASHCARDS VIEW     */}
      {/* ========================= */}
      {activeView === "flashcards" && !plannerSessionActive && (
        <div style={{ padding: "0px" }}> {/* Rimosso padding extra per allineare allo stile */}
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
            {translate('stats.Flashcard Settings')}
          </h3>

          {renderCategorySelector("SELECT CATEGORIES TO REVIEW")}

          <div style={{ fontSize: 13, marginBottom: 8 }}>
            Number of flashcards
          </div>

          <input
            type="number"
            value={studyCount}
            onChange={(e) => setStudyCount(Number(e.target.value))}
            style={input}
          />

          <button
            onClick={() => {
              setStudyMode("loaded")
              loadStudyFlashcards()
            }}
            style={{
              ...button,
              marginTop: 15
            }}
          >
            Start Study
          </button>
        </div>
      )}
      {/* ========================= */}
      {/* ASK SETUP */}
      {/* ========================= */}
      

      {/* ========================= */}
      {/* ACTIVE RECALL SETUP */}
      {/* ========================= */}

      {activeView === "active_recall" && (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
            {translate("stats.Options")}
          </h3>
          <OralAudioToggle enabled={oralAudioEnabled} onChange={setOralAudioEnabled} />
        </>
      )}

      {activeView === "active_recall_setup" && (
        <>
          <h3 style={{
            fontSize: 15,
            fontWeight: 600,
            marginBottom: 12
          }}>
            Active Recall Session
          </h3>

          {renderCategorySelector("SELECT CATEGORIES TO PRACTICE")}
          <OralAudioToggle enabled={oralAudioEnabled} onChange={setOralAudioEnabled} />

          <div style={{
            fontSize: 13,
            marginBottom: 4
          }}>
            Number of questions
          </div>

          <input
            type="number"
            value={maxQuestions}
            onChange={(e) =>
              setMaxQuestions(Number(e.target.value))
            }
            style={input}
          />

          <button
            onClick={() => setActiveView("active_recall")}
            style={{
              ...button,
              marginTop: 15
            }}
          >
            Start Active Recall
          </button>
        </>
      )}

      {/* ========================= */}
      {/* STUDY SESSION SETUP */}
      {/* ========================= */}
        {activeView === "study_session_setup" && (
          <>
            <h3 style={{
              fontSize: 15,
              fontWeight: 600,
              marginBottom: 12
            }}>
              Guided Study Session
            </h3>
            <p style={{
              color: "#9ca3af",
              fontSize: 13,
              marginBottom: 16,
              lineHeight: 1.5
            }}>
              Create an adaptive study session focused on your selected categories.
            </p>

            {renderCategorySelector("SELECT CATEGORIES TO STUDY")}

            <div style={{
              fontSize: 13,
              marginBottom: 8
            }}>
              Session Duration
            </div>

            <select
              value={sessionDuration}
              onChange={(e) => {

                const duration = Number(e.target.value)

                setSessionDuration(duration)

                if (duration === 20) {

                  setStudyConfig({
                    flashcards: 8,
                    recall: 3,
                    quiz: 5
                  })

                }

                if (duration === 40) {

                  setStudyConfig({
                    flashcards: 15,
                    recall: 5,
                    quiz: 10
                  })

                }

                if (duration === 60) {

                  setStudyConfig({
                    flashcards: 25,
                    recall: 8,
                    quiz: 15
                  })

                }

              }}
              style={input}
            >
              <option value={20}>20 minutes</option>
              <option value={40}>40 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
            <div style={{
              marginTop: 14,
              padding: "12px",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid #374151",
              borderRadius: 8,
              fontSize: 12,
              color: "#9ca3af",
              lineHeight: 1.6
            }}>

              {sessionDuration === 20 && (
                <>
                  <div>• 8 flashcards</div>
                  <div>• 3 oral practices</div>
                  <div>• 5 quiz questions</div>
                </>
              )}

              {sessionDuration === 40 && (
                <>
                  <div>• 15 flashcards</div>
                  <div>• 5 oral practices</div>
                  <div>• 10 quiz questions</div>
                </>
              )}

              {sessionDuration === 60 && (
                <>
                  <div>• 25 flashcards</div>
                  <div>• 8 oral practices</div>
                  <div>• 15 quiz questions</div>
                </>
              )}

            </div>

            <button
              onClick={() => setActiveView("study_session")}
              style={{
                ...button,
                marginTop: 15
              }}
            >
              Start Study Session
            </button>
          </>
        )}
      {/* ========================= */}
      {/* QUIZ */}
      {/* ========================= */}
      {activeView === "quiz" && !plannerSessionActive && (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>{translate('stats.Generate Quiz')}</h3>

          {renderCategorySelector("SELECT CATEGORIES TO COVER")}

          <div style={{ fontSize: 13, marginBottom: 4 }}>{translate('stats.Questions')}</div>
          <input
            type="number"
            value={numQuestions}
            onChange={(e)=>setNumQuestions(Number(e.target.value))}
            style={input}
          />

          <div style={{ fontSize: 13, marginBottom: 4 }}>{translate('stats.Difficulty')}</div>
          <select
            value={difficulty}
            onChange={(e)=>setDifficulty(e.target.value)}
            style={input}
          >
            <option>easy</option>
            <option>medium</option>
            <option>hard</option>
          </select>
          <div style={{ fontSize: 13, marginBottom: 4 }}>
            Question Style
          </div>

          <select
            value={questionStyle}
            onChange={(e)=>setQuestionStyle(e.target.value)}
            style={input}
          >
            <option value="balanced">
              Balanced
            </option>

            <option value="exam">
              Exam Style
            </option>

            <option value="reasoning">
              Reasoning Heavy
            </option>
          </select>

          <div style={{ fontSize: 13, marginBottom: 4 }}>{translate('stats.Language')}</div>
          <select
            value={language}
            onChange={(e)=>setLanguage(e.target.value)}
            style={input}
          >
            <option>English</option>
            <option>Italian</option>
          </select>

          <div style={{ fontSize: 13, marginBottom: 4 }}>{translate('stats.Timer (minutes)')}</div>
          <input
            type="number"
            value={timerMinutes}
            onChange={(e)=>setTimerMinutes(Number(e.target.value))}
            style={input}
          />

          <button
            onClick={()=>{
              console.log("START QUIZ CLICKED")
              generateQuiz({ selectedTopics: generationTopics, selectedTopic: null })
            }}
            disabled={generationTopics.length === 0}
            style={button}
          >
            Generate {selectedTopic ? 'Topic' : 'General'} {translate('stats.Quiz')}
          </button>
        </>
      )}

      {plannerSessionActive && (
        activeView === "generate_flashcards"
        || activeView === "flashcards"
        || activeView === "quiz"
      ) && (
        <div style={plannerSessionMutedBox}>
          Quiz and flashcard controls are paused while the Planner is guiding this session.
        </div>
      )}
      

      {status && (
        <div style={statusBox}>
          {status}
        </div>
      )}

    </div>
  )
}

function getTopicScopeComparisonKeys(
  topic: string | TopicScopeItem
) {
  if (typeof topic === "string") {
    return [`name:${topic}`]
  }

  const keys: string[] = []

  if (topic?.id) {
    keys.push(`id:${topic.id}`)
  }

  const name = topic?.topic || topic?.title
  if (name) {
    keys.push(`module:${topic?.module_id || "legacy"}:name:${name}`)
  }

  return keys
}

function minNullable(
  current: number | null,
  next: number | null
) {
  if (current === null) return next
  if (next === null) return current
  return Math.min(current, next)
}

function compareNullable(
  a: number | null,
  b: number | null
) {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a - b
}



const panel: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  background: "#080a10",
  borderRight: "1px solid #1f2937",
  padding: 20,
  height: "100%",
  overflowY: "auto" as const,
  color: "white",
  zIndex: 2
}

const plannerSessionNotice: React.CSSProperties = {
  background: "linear-gradient(135deg, rgba(12, 21, 38, 0.96), rgba(8, 14, 28, 0.94))",
  border: "1px solid rgba(47, 164, 255, 0.22)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.04)",
  color: "#e8f7ff",
  borderRadius: 16,
  padding: "10px 12px",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.5,
  marginBottom: 16
}

const plannerSessionMutedBox: React.CSSProperties = {
  background: "#111827",
  border: "1px solid #374151",
  color: "#9ca3af",
  borderRadius: 10,
  padding: 14,
  fontSize: 13,
  lineHeight: 1.6
}

const input: React.CSSProperties = {
  width: "100%",
  padding: 10,
  marginTop: 6,
  marginBottom: 12,
  borderRadius: 6,
  border: "1px solid #374151",
  background: "#111827",
  color: "white",
  boxSizing: "border-box"
}

const button: React.CSSProperties = {
  width: "100%",
  padding: 10,
  background: "#111528",
  color: "white",
  border: "1px solid #374151",
  borderRadius: 6,
  cursor: "pointer"
}

const statusBox: React.CSSProperties = {
  marginTop: 20,
  padding: "8px 10px",
  background: "#111827",
  border: "1px solid #374151",
  borderRadius: 6,
  fontSize: 13,
  color: "#9ca3af"
}

const projectList: React.CSSProperties = {
  maxHeight: 180,
  overflowY: "auto" as const,
  border: "1px solid #374151",
  borderRadius: 6,
  marginBottom: 12
}
