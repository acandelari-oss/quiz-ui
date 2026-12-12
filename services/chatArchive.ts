import { supabase } from '../lib/supabase'

export type ArchivedMessage = { role: 'user' | 'assistant'; content: string; topic?: string; usedGlobalKnowledge?: boolean; usedImage?: boolean; sources: { document: string; page?: string | number }[] }
export type ArchivePayload = { activity: 'ask' | 'oral_exam'; title: string; subject: string; messages: ArchivedMessage[] }
export type ArchiveItem = { id: string; activity: ArchivePayload['activity']; title: string; updated_at: string; message_count: number }

export function archiveMessages(messages: any[]): ArchivedMessage[] {
  return messages.filter(m => typeof m.content === 'string' && m.content.trim()).map(m => ({
    role: m.role === 'user' || m.role === 'student' ? 'user' : 'assistant',
    content: m.content,
    topic: typeof m.topic === "string" ? m.topic : "",
    usedGlobalKnowledge: Boolean(m.usedGlobalKnowledge),
    usedImage: Boolean(m.usedImage),
    sources: [ ...(Array.isArray(m.sources) ? m.sources : []),
      ...(m.source_document ? [{ document: m.source_document, page: m.source_page }] : [])
    ].map(s => ({ document: s.document || s.source_document, page: s.page ?? s.source_page }))
      .filter(s => typeof s.document === 'string' && s.document)
  }))
}

export async function archiveRequest(projectId: string, suffix = '', options: RequestInit = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Authentication required')
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/projects/${encodeURIComponent(projectId)}/chat-archive${suffix}`, {
    ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }
  })
  if (!response.ok) throw new Error(`Archive request failed (${response.status})`)
  return response.json()
}
