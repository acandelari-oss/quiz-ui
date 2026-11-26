type Auth = {
  getSession: () => Promise<{ data: { session: { access_token: string } | null }; error?: unknown }>
  refreshSession: () => Promise<{ data: { session: { access_token: string } | null }; error?: unknown }>
}

export class TopicStatusAuthError extends Error {
  constructor() { super('Topic status authentication required'); this.name = 'TopicStatusAuthError' }
}

/** Read the current session on every poll. Retry authentication at most once. */
export async function requestTopicStatus(url: string, auth: Auth, request: typeof fetch = fetch) {
  const session = await auth.getSession()
  if (session.error || !session.data.session?.access_token) throw new TopicStatusAuthError()
  const send = (token: string) => request(url, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  })
  const response = await send(session.data.session.access_token)
  if (response.status !== 401) return response
  const refreshed = await auth.refreshSession()
  if (refreshed.error || !refreshed.data.session?.access_token) throw new TopicStatusAuthError()
  const retried = await send(refreshed.data.session.access_token)
  if (retried.status === 401) throw new TopicStatusAuthError()
  return retried
}
