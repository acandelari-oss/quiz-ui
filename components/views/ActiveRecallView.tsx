import { oralFeedback } from "../../utils/oralFeedback"
import SaveChatButton from "../ui/SaveChatButton"
import ChatPdfButton from "../ui/ChatPdfButton"
import { readChatStream } from "../../utils/chatStream"
import OralAudioToggle from "../ui/OralAudioToggle"
import { useState, useEffect, useRef } from "react"
import { supabase } from "../../lib/supabase"
import { useTranslation } from 'react-i18next';
import { exportConversationPDF } from "../../utils/pdfExport"
import QuestionAudio from "@/components/ui/QuestionAudio"
import MarkdownContent from "@/components/ui/MarkdownContent"
import {
  extractTopicIds,
  extractTopicNames
} from "../../utils/topics"
import {
  completeLearningSession,
  startLearningSession
} from "../../services/learningSessions"


export default function ActiveRecallView({
  projectId,
  selectedTopics,
  selectedTopic,
  useGlobalKnowledge = false,
  setUseGlobalKnowledge = () => {},
  maxQuestions: maxQuestionsProp = 5,
  onComplete,
  oralAudioEnabled = true,
  setOralAudioEnabled = () => {},
  enableQuestionAudio = false
}: {
  projectId: string,
  selectedTopics: any[],
  selectedTopic?: any,
  useGlobalKnowledge?: boolean,
  setUseGlobalKnowledge?: any,
  maxQuestions?: number,
  oralAudioEnabled?: boolean,
  setOralAudioEnabled?: (enabled: boolean) => void,
  enableQuestionAudio?: boolean,
  onComplete?: () => void
}) {
  const [messages, setMessages] = useState<any[]>([])
  const [sessionStarted, setSessionStarted] = useState(false)
  const [generatingQuestion, setGeneratingQuestion] = useState(false)
  const [questionCount, setQuestionCount] = useState(0)
  const [answerEvaluated, setAnswerEvaluated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showAnswer, setShowAnswer] = useState(false)
  const [aiAnswer, setAiAnswer] = useState("")
  const [input, setInput] = useState("")
  const [currentQuestion, setCurrentQuestion] = useState("")
  const questionStartRef = useRef(0)
  const [sourceChunkIds, setSourceChunkIds] = useState<string[]>([])
  const maxQuestions = Math.max(1, Number(maxQuestionsProp || 5))
  const [recording, setRecording] = useState(false)
  const [recognition, setRecognition] = useState<any>(null)
  const recordingRef = useRef<any>(null)
  useEffect(() => () => { recordingRef.current?.abort(); recordingRef.current = null }, [projectId])
  const [topicIndex, setTopicIndex] = useState(0)
  const [questionLoaded, setQuestionLoaded] = useState(false)
  const { t: translate, i18n } = useTranslation();
  const learningSessionIdRef = useRef<string | null>(null)
  const learningSessionCompletedRef = useRef(false)

  useEffect(() => {
    return () => {
      if (learningSessionIdRef.current && !learningSessionCompletedRef.current) {
        const sessionId = learningSessionIdRef.current
        learningSessionIdRef.current = null
        void completeLearningSession(sessionId, "abandoned")
      }
    }
  }, [])

  // --- LOGICA TOPICS ---
  const topicsToUse =
    selectedTopics && selectedTopics.length > 0
      ? selectedTopics
      : selectedTopic
      ? [selectedTopic]
      : [];

  const normalizedTopics = topicsToUse.map(t => {
    const value = typeof t === 'object' && t !== null ? (t.topic || t.value) : t;
    return String(value || "").trim();
  });

  const isAllMode = normalizedTopics.length === 0;
  const selectedCategories = Array.from(
    new Set(
      (topicsToUse || [])
        .map((topic: any) => {
          if (typeof topic === "string") return ""
          return topic?.category || topic?.source_section || ""
        })
        .map((value: any) => String(value || "").trim())
        .filter(Boolean)
    )
  )
  const focusLabel = isAllMode
    ? translate("stats.Full Project")
    : selectedCategories.length === 1
      ? selectedCategories[0]
      : normalizedTopics[0] || translate("stats.Selected topic")

  // --- HELPER ---
  function ensureString(value: any) {
    if (typeof value === "string") return value
    if (value == null) return ""
    return String(value)
  }
  function downloadSessionPDF() {
    const selectedTopicName =
      selectedTopics?.length > 0
        ? (
            typeof selectedTopics[0] === "string"
              ? selectedTopics[0]
              : selectedTopics[0]?.topic
          )
        : "Full Project Review"

    return exportConversationPDF({
      title: "ORAL EXAM SESSION",
      subjectLabel: "Topic",
      subject: selectedTopicName,
      messages,
      filename: `oral_exam_${selectedTopicName}.pdf`,
      userLabel: "YOUR ANSWER",
      assistantLabel: "AI"
    })
  }
  const hasFetchedRef = useRef(false);

  // --- FUNZIONE: GENERATE QUESTION ---
  async function generateQuestion() {
    if (loading || questionCount >= maxQuestions) return;
    setLoading(true);
    setGeneratingQuestion(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const { data: { session } } = await supabase.auth.getSession();

      // COSTRUIAMO IL PAYLOAD IN MODO CHE PYTHON SIA FELICE
      const payload = {
        index: questionCount,
        use_global_knowledge: useGlobalKnowledge,
        topics: isAllMode ? [] : normalizedTopics,
        language: i18n.language === "it"
          ? "Italian"
          : "English"
      };
      const payloadTopicIds = isAllMode
        ? []
        : extractTopicIds(selectedTopics || [])
      const payloadTopicNames = isAllMode
        ? []
        : extractTopicNames(selectedTopics || [])

      console.log("PAYLOAD TOPIC_IDS COUNT:", payloadTopicIds.length)
      console.log("PAYLOAD TOPICS COUNT:", payloadTopicNames.length)
      console.log(
        "🌍 ACTIVE RECALL LANGUAGE:",
        i18n.language
      );
      console.log("📤 TENTATIVO PAYLOAD FINALE:", payload);
      
      const res = await fetch(`${apiUrl}/projects/${projectId}/active_recall_question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Server error: ${res.status} - ${errorText}`);
      }

      const data = await res.json();

      if (data && data.question) {
        const questionText = String(data.question);
        
        if (questionText.toLowerCase().includes("no context found") || questionText.toLowerCase().includes("no topics available")) {
          setMessages(prev => [...prev, { 
            role: "assistant", 
            content: translate('stats.no_material'),
            topic: "System"
          }]);
        } else {
          setMessages(prev => [...prev, { 
            role: "assistant", 
            content: questionText,  
            topic: focusLabel
          }]);
          questionStartRef.current = messages.length;
          setSourceChunkIds(data.source_chunk_ids || []);
          setCurrentQuestion(questionText);
          setAnswerEvaluated(false);
          setQuestionCount(prev => prev + 1);
        }
      }

    } catch (e) {
      console.error("❌ Errore generateQuestion:", e);
    } finally {
      setGeneratingQuestion(false);
      setLoading(false);
      setShowAnswer(false);
      setInput("");
    }
  }

  // --- FUNZIONE: SUBMIT ANSWER (Ripristinata) ---
  const [streamDraft, setStreamDraft] = useState("")
  const streamRequest = useRef<AbortController | null>(null)
  useEffect(() => () => { streamRequest.current?.abort() }, [projectId])

  async function submitAnswer() {
    if (!input.trim() || recording || loading || streamRequest.current) return;
    
    const controller = new AbortController();
    streamRequest.current = controller;
    setStreamDraft("");
    setLoading(true);
    const userMessage = input;
    
    // Add user message to the chat
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      // URL mapped to your backend: @app.post("/active_recall_evaluate")
      const res = await fetch(`${apiUrl}/active_recall_evaluate`, {
        signal: controller.signal,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          stream: true,
          question: currentQuestion,
          project_id: projectId,
          source_chunk_ids: sourceChunkIds,
          language: i18n.language.startsWith("it") ? "Italian" : "English",
          student_answer: userMessage, // Matches 'req.student_answer' in Python
          history: messages.slice(questionStartRef.current).map(m => `${m.role}: ${m.content}`)
        })
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const data = await readChatStream(res, setStreamDraft, controller.signal);
      if (controller.signal.aborted) return;
      
      const result = oralFeedback(data, i18n.language.startsWith("it"));
      const finalContent = result.content;
      if (result.evaluated) setAnswerEvaluated(true);

      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: finalContent,
        topic: result.evaluated ? (i18n.language.startsWith("it") ? "Valutazione" : "Evaluation") : ""
      }]);

      if (result.evaluated && !learningSessionIdRef.current && !learningSessionCompletedRef.current) {
        learningSessionIdRef.current = await startLearningSession(projectId, "active_recall")
      }
      if (result.evaluated && learningSessionIdRef.current && !learningSessionCompletedRef.current) {
        await completeLearningSession(learningSessionIdRef.current, "completed")
        learningSessionCompletedRef.current = true
        learningSessionIdRef.current = null
      }
      
    } catch (e) {
      if (controller.signal.aborted) return;
      console.error("❌ Error in submitAnswer:", e);
      if (learningSessionIdRef.current && !learningSessionCompletedRef.current) {
        await completeLearningSession(learningSessionIdRef.current, "abandoned")
        learningSessionIdRef.current = null
      }
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: translate('stats.An error occurred while evaluating your answer. Please try again.'),

      }]);
    } finally {
      streamRequest.current = null;
      setStreamDraft("");
      setLoading(false);
      setInput("");
    }
  }

  // --- FUNZIONE: FETCH ANSWER (Corretta) ---
  async function fetchAnswer() {
    if (!currentQuestion || loading || streamRequest.current) return;
    const controller = new AbortController();
    streamRequest.current = controller;
    setStreamDraft("");
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/ask`, {
        signal: controller.signal,
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          stream: true,
          project_id: projectId,
          question: `Explain me the right answer: ${currentQuestion}`,
          topics: isAllMode ? [] : normalizedTopics,
          history: messages.slice(-4)
        })
      });

      const data = await readChatStream(res, setStreamDraft, controller.signal);
      if (controller.signal.aborted) return;
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: `${translate('stats.suggested_answer')}: ${data.answer}`,
        topic: translate('stats.suggestion_label') 
      }]);
    } catch (e) {
      if (controller.signal.aborted) return;
      console.error("❌ Errore fetchAnswer:", e);
      setMessages(prev => [...prev, { role: "assistant", content: translate("stats.An error occurred while evaluating your answer. Please try again.") }]);
    } finally {
      streamRequest.current = null;
      setStreamDraft("");
      setLoading(false);
    }
  }

  // --- AUDIO LOGIC ---
  function startRecording() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Speech not supported");

    const recog = new SpeechRecognition();
    recog.lang =
      i18n.language === "it"
        ? "it-IT"
        : "en-US";
    recog.continuous = true;
    recog.interimResults = false;
    recog.onresult = (event: any) => {
      if (recordingRef.current !== recog) return;
      const parts: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) parts.push(event.results[i][0].transcript);
      }
      if (parts.length) setInput(prev => [prev.trim(), ...parts].filter(Boolean).join(" "));
    };
    recog.onerror = () => setRecording(false);
    recog.onend = () => setRecording(false);
    recordingRef.current = recog;
    setRecognition(recog);
    setRecording(true);
    recog.start();
  }

  function toggleRecording() {
    if (recording) { recognition?.stop(); }
    else { startRecording(); }
  }

  // --- EFFECTS ---
  useEffect(() => {
    if (!projectId) return;
    if (hasFetchedRef.current) return;

    hasFetchedRef.current = true;
    setSessionStarted(true);
    generateQuestion();
  }, [projectId]);

  const handleNext = () => generateQuestion();

  // --- RENDERING ---
  return (
    <div className="memory-check-mobile-shell" style={{ display: "flex", flexDirection: "column", height: "100%", color: "white", padding: 20 }}>
      <div className="memory-check-mobile-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h3 className="memory-check-mobile-title" style={{ margin: 0 }}>{translate('stats.Memory Check Trainer')}</h3>
        <div className="memory-check-mobile-mode-badge" style={{
          background: "#f59e0b",
          color: "white",
          padding: "6px 14px",
          borderRadius: "20px",
          fontSize: "12px",
          fontWeight: "bold"
        }}>
          {isAllMode
            ? `${translate("stats.Mode")}: ${translate("stats.Full Project")}`
            : `${translate("stats.Focus")}: ${focusLabel}`
          }
        </div>
      </div>
      <div className="memory-check-mobile-search-card" style={{
        marginBottom: '15px',
        padding: '10px',
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '8px',
        border: '1px solid #374151'
      }}>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '2px'
          }}>

            <span style={{
              fontSize: '12px',
              fontWeight: 'bold',
              color: '#22c55e'
            }}>
              Search Mode: {
                useGlobalKnowledge
                  ? "Global AI Knowledge"
                  : "Strict Document Search"
              }
            </span>

            <span style={{
              fontSize: '11px',
              color: '#9ca3af'
            }}>
              {
                useGlobalKnowledge
                  ? "The AI can expand beyond your uploaded material."
                  : "The AI uses ONLY your uploaded study material."
              }
            </span>

          </div>

          <div
            onClick={() =>
              setUseGlobalKnowledge(!useGlobalKnowledge)
            }
            style={{
              width: '44px',
              height: '22px',
              backgroundColor: useGlobalKnowledge
                ? '#10b981'
                : '#4b5563',
              borderRadius: '20px',
              position: 'relative',
              cursor: 'pointer',
              transition: 'background-color 0.3s',
              flexShrink: 0
            }}
          >

            <div style={{
              width: '18px',
              height: '18px',
              backgroundColor: 'white',
              borderRadius: '50%',
              position: 'absolute',
              top: '2px',
              left: useGlobalKnowledge
                ? '24px'
                : '2px',
              transition: 'left 0.3s',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }} />

          </div>

        </div>

      </div>
      
      {enableQuestionAudio && <div style={{ marginBottom: 15 }}><OralAudioToggle enabled={oralAudioEnabled} onChange={setOralAudioEnabled} /></div>}
      <div className="memory-check-mobile-question-area" style={{ flex: 1, overflowY: "auto", marginBottom: 20 }}>
        {messages.map((m, i) => (
          <div key={i} className="memory-check-mobile-message-card" style={{
            background: m.role === "user" ? "#2FA4A9" : "transparent",
            padding: 15,
            borderRadius: 10,
            marginBottom: 15,
            maxWidth: "85%",
            marginLeft: m.role === "user" ? "auto" : "0"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              {m.role === "assistant" && <img src="/icons/ico_logo.png" alt="" width={28} height={28} style={{ width: 28, height: 28, objectFit: "contain", flexShrink: 0 }} />}
              <strong>{m.role === "assistant" ? "AI:" : "Tu:"}</strong>
            </div>
            {m.topic && <div style={{ fontSize: "11px", color: "#2FA4A9" }}>Focus: {m.topic}</div>}
            <div style={{ marginTop: 5 }}>
              <MarkdownContent
                text={m.content}
                className={m.role === "assistant"
                  ? "markdown-content memory-check-answer-markdown"
                  : "markdown-content"
                }
              />
            </div>
            {enableQuestionAudio && !loading && !generatingQuestion && m.role === "assistant" && i === messages.length - 1 && (
              <QuestionAudio key={`${projectId}:${i}:${m.content}`} projectId={projectId} question={m.content} enabled={oralAudioEnabled} />
            )}
          </div>
        ))}
        {streamDraft && <div style={{ padding: 15, overflowWrap: "anywhere" }}><img src="/icons/ico_logo.png" alt="" width={28} height={28} /><MarkdownContent text={streamDraft} /></div>}
        <div role="status" style={{ display: loading && !streamDraft ? "flex" : "none", alignItems: "center", gap: 10, marginTop: 12 }}>
          <img src="/douno_chat.gif" alt="" width={50} height={50} style={{ width: 50, height: 50, objectFit: "contain", flexShrink: 0 }} />
          {loading && <span>{translate('stats.Thinking...')}</span>}
        </div>
      </div>

      <div className="memory-check-mobile-answer-area" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <textarea 
          className="memory-check-mobile-textarea"
          value={input} 
          onChange={(e) => setInput(e.target.value)}
          style={{ background: "#111827", color: "white", padding: 10, borderRadius: 8, border: "1px solid #374151" }}
          placeholder={translate('stats.Write your answer...')}
        />
        <div className="memory-check-mobile-actions" style={{ display: "flex", gap: 10 }}>
          <button className="memory-check-mobile-action-button" onClick={toggleRecording} disabled={loading} aria-label={translate(recording ? "oralRecording.stop" : "oralRecording.record")} style={{ background: recording ? "#ef4444" : "#111827", border: "1px solid #374151", color: "white", padding: 10, borderRadius: 5 }}>
            {translate(recording ? "oralRecording.stop" : "oralRecording.record")}
          </button>
          <button type="button" disabled={loading || !input.trim()} onClick={() => {
            const current = recordingRef.current;
            recordingRef.current = null;
            current?.abort();
            setRecording(false);
            setInput("");
          }}>{translate("oralRecording.clear")}</button>

          <button className="memory-check-mobile-action-button" onClick={fetchAnswer} style={{ background: "#ef4444", color: "white", padding: 10, borderRadius: 5 }}>
            {translate('stats.Show answer')}  
          </button>
          {questionCount < maxQuestions && (
            <button className="memory-check-mobile-action-button" onClick={handleNext} style={{ background: "#374151", color: "white", padding: 10, borderRadius: 5 }}>
              {translate('stats.Next question')}
            </button>
          
          )}
          <ChatPdfButton className="memory-check-mobile-action-button" onExport={downloadSessionPDF} disabled={loading || messages.length === 0} />
          <button className="memory-check-mobile-action-button memory-check-mobile-primary-action" onClick={submitAnswer} disabled={recording || loading || !input.trim()} style={{ background: "#2FA4A9", color: "white", padding: 10, borderRadius: 5, flex: 1 }}>
            {translate('stats.Submit Answer')}
          </button>
        </div>
        {!onComplete && <SaveChatButton projectId={projectId} activity="oral_exam" messages={messages} subject={focusLabel} disabled={loading} />}
        {questionCount >= maxQuestions && (onComplete || (answerEvaluated && !loading)) && (
          <div style={{
            padding: "14px 18px",
            background: "linear-gradient(135deg, rgba(12, 21, 38, 0.96), rgba(8, 14, 28, 0.94))",
            border: "1px solid rgba(47, 164, 255, 0.22)",
            boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.04)",
            borderRadius: 16,
            color: "#e8f7ff",
            textAlign: "center",
            fontWeight: 600
          }}>
            {onComplete
              ? "🎉 Active Recall completed! Press Next to continue to Quiz."
              : translate('oralRecording.completed')}
          </div>
        )}
      </div>
      <style jsx global>{`
        .memory-check-answer-markdown {
          line-height: 1.42;
        }

        .memory-check-answer-markdown p {
          margin: 0 0 0.45em;
        }

        .memory-check-answer-markdown p:last-child {
          margin-bottom: 0;
        }

        .memory-check-answer-markdown ul,
        .memory-check-answer-markdown ol {
          margin: 0.25em 0 0.55em;
          padding-left: 1.25em;
        }

        .memory-check-answer-markdown li {
          margin: 0.12em 0;
          padding-left: 0.1em;
        }

        .memory-check-answer-markdown li > p {
          margin: 0.1em 0;
        }

        .memory-check-answer-markdown h1,
        .memory-check-answer-markdown h2,
        .memory-check-answer-markdown h3,
        .memory-check-answer-markdown h4 {
          margin: 0.75em 0 0.35em;
          line-height: 1.2;
        }

        @media (max-width: 900px) {
          .memory-check-mobile-shell {
            padding: 10px 10px 14px !important;
            min-height: calc(100dvh - 76px);
            box-sizing: border-box;
          }

          .memory-check-mobile-header {
            margin-bottom: 7px !important;
            gap: 8px;
            align-items: flex-start !important;
          }

          .memory-check-mobile-title {
            font-size: 18px !important;
            line-height: 1.15 !important;
          }

          .memory-check-mobile-mode-badge {
            padding: 4px 8px !important;
            border-radius: 999px !important;
            font-size: 10px !important;
            line-height: 1.1 !important;
            max-width: 46%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            flex-shrink: 0;
          }

          .memory-check-mobile-search-card {
            margin-bottom: 8px !important;
            padding: 7px 9px !important;
            border-radius: 9px !important;
          }

          .memory-check-mobile-search-card > div {
            gap: 10px;
          }

          .memory-check-mobile-question-area {
            margin-bottom: 8px !important;
          }

          .memory-check-mobile-message-card {
            padding: 10px 11px !important;
            margin-bottom: 8px !important;
            border-radius: 9px !important;
            max-width: 94% !important;
            line-height: 1.35 !important;
          }

          .memory-check-mobile-message-card p {
            margin: 4px 0 0 !important;
          }

          .memory-check-mobile-answer-area {
            gap: 7px !important;
          }

          .memory-check-mobile-textarea {
            min-height: 118px !important;
            padding: 10px 11px !important;
            border-radius: 10px !important;
            font-size: 15px !important;
            line-height: 1.35 !important;
            resize: vertical;
          }

          .memory-check-mobile-actions {
            gap: 6px !important;
            flex-wrap: wrap;
            align-items: center;
          }

          .memory-check-mobile-action-button {
            min-height: 34px;
            padding: 7px 9px !important;
            border-radius: 7px !important;
            font-size: 12px !important;
            line-height: 1.1 !important;
            border: none;
            cursor: pointer;
          }

          .memory-check-mobile-primary-action {
            flex: 1 1 118px !important;
          }
        }
      `}</style>
    </div>
  )
}
