import jsPDF from "jspdf"

type PdfMessage = {
  role?: string
  content?: string
  topic?: string
  usedGlobalKnowledge?: boolean
  usedImage?: boolean
  sources?: Array<{
    document?: string
    source_document?: string
    page?: string | number
    source_page?: string | number
  }>
  source_document?: string
  source_page?: string | number
}

export type ExportConversationPdfInput = {
  title: string
  projectName?: string
  subjectLabel?: string
  subject?: string
  messages: PdfMessage[]
  filename: string
  assistantLabel?: string
  userLabel?: string
}

let fontRequest: Promise<string> | undefined
async function pdfFont() {
  if (!fontRequest) {
    fontRequest = fetch("/fonts/NotoSans-Regular.ttf").then(async response => {
      if (!response.ok) throw new Error("PDF font unavailable")
      const bytes = new Uint8Array(await response.arrayBuffer())
      let binary = ""
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
      return btoa(binary)
    }).catch(error => { fontRequest = undefined; throw error })
  }
  return fontRequest
}

// Pure document builder, also exercised offline without an AI or database call.
export function createConversationPDF({ title, projectName, subjectLabel = "Topic",
  subject, messages, assistantLabel = "DOUNO", userLabel = "Student" }: ExportConversationPdfInput,
  fontBase64: string) {
  const doc = new jsPDF({ compress: true })
  doc.addFileToVFS("NotoSans-Regular.ttf", fontBase64)
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal")
  doc.setFont("NotoSans", "normal")
  let y = 22
  function write(value: string, size = 11, color = 45) {
    doc.setFontSize(size)
    doc.setTextColor(color)
    const lines: string[] = doc.splitTextToSize(value, 170)
    const spacing = size * 0.3528 * 1.45
    for (const line of lines) {
      if (y + spacing > 274) { doc.addPage(); y = 22 }
      doc.text(line, 20, y)
      y += spacing
    }
  }
  write("DOUNO", 12, 90)
  y += 4
  write(title, 20, 20)
  y += 6
  if (projectName) write(`Project: ${projectName}`, 10)
  if (subject) write(`${subjectLabel}: ${subject}`, 10)
  write(new Date().toLocaleString(), 9, 100)
  y += 10
  for (const msg of messages) {
    if (!String(msg.content || "").trim()) continue
    if (y > 252) { doc.addPage(); y = 22 }
    write(`${msg.role === "user" || msg.role === "student" ? userLabel : assistantLabel}:`, 12, 20)
    if (msg.topic) write(`Topic: ${msg.topic}`, 9, 100)
    write(String(msg.content || ""))
    if (msg.usedGlobalKnowledge) write("Source: General AI knowledge", 9, 100)
    if (msg.usedImage) write("Source: Attached image (image not included in this PDF)", 9, 100)
    for (const source of extractSources(msg)) write(`Source: ${source}`, 9, 100)
    y += 8
  }
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    doc.setFontSize(9)
    doc.setTextColor(110)
    doc.text("DOUNO - app.douno.ai", 20, 285)
    doc.text(`${page} / ${pages}`, 190, 285, { align: "right" })
  }
  return doc
}

export async function exportConversationPDF(input: ExportConversationPdfInput) {
  const doc = createConversationPDF(input, await pdfFont())
  const filename = input.filename.replace(/[\\/:*?"<>|]/g, "_").slice(0, 180)
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`)
}

function extractSources(message: PdfMessage): string[] {
  const sources: string[] = []

  if (message.source_document) {
    sources.push(
      formatSource(message.source_document, message.source_page)
    )
  }

  if (Array.isArray(message.sources)) {
    message.sources.forEach(source => {
      const document = source.document || source.source_document
      if (!document) return
      sources.push(
        formatSource(document, source.page || source.source_page)
      )
    })
  }

  return Array.from(new Set(sources))
}

function formatSource(document: string, page?: string | number) {
  return page ? `${document} – page ${page}` : document
}
