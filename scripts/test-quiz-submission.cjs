const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const source = fs.readFileSync('pages/index.tsx', 'utf8')
const start = source.indexOf('  async function submitQuiz()')
const end = source.indexOf('  function plannerStudyLanguage', start)
const helperContext = { exports: {}, TextEncoder }
vm.createContext(helperContext)
vm.runInContext(ts.transpile(fs.readFileSync('utils/quizAttemptTopic.ts', 'utf8'), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }), helperContext)
const { quizAttemptTopic } = helperContext.exports
assert.equal(quizAttemptTopic(Array.from({length: 150}, (_, i) => 'Topic ' + i + 'x'.repeat(100))), 'Multiple topics')
assert.equal(quizAttemptTopic(['Alpha', 'Alpha']), 'Alpha')
assert.equal(quizAttemptTopic(['漢'.repeat(1000)]), 'Single topic')
assert.equal(quizAttemptTopic([]), 'General')
const js = ts.transpile(source.slice(start, end), { target: ts.ScriptTarget.ES2020 })
async function scenario({ id = 'quiz-id', dbError = null, result = { status: 'saved' }, busy = false } = {}) {
  const errors = [], writes = [], requests = [], finishes = []
  const context = {
    quiz: [{ id: 'question-id', options: ['A'], topic: 'Topic' }], quizId: id,
    projectId: 'project-id', answers: { 0: 'A' }, finished: false,
    quizSubmitInFlight: { current: busy }, setSubmittingQuiz() {},
    setGenerationError: e => errors.push(e), i18n: { language: 'en' },
    timeLeft: 10, quizTargetDurationSeconds: 60, timerMinutes: 1,
    isCorrectQuizOption: () => true, selectedTopic: null, selectedTopics: [],
    quizAttemptTopic, normalizeTopic: t => t, extractTopicNames: () => [], calculateScore: () => 1,
    supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'test', user: { id: 'user' } } } }) },
      from: () => ({ upsert: async value => { writes.push(value); return { error: dbError } } }) },
    fetch: async (url, options) => { requests.push(JSON.parse(options.body)); return { ok: true, status: 200, json: async () => result } },
    process: { env: { NEXT_PUBLIC_API_URL: 'https://example.test' } },
    loadResults: async () => {}, loadQuizStats: async () => {}, completeLearningSession: async () => {},
    quizLearningSessionIdRef: { current: null }, plannerRuntime: {},
    setFinished: value => finishes.push(value), console: { log() {}, error() {} }
  }
  vm.createContext(context); vm.runInContext(js, context)
  await context.submitQuiz()
  return { errors, writes, requests, finishes, context }
}
;(async () => {
  let r = await scenario()
  assert.equal(r.writes[0][0].quiz_id, 'quiz-id')
  assert.equal(r.requests[0].quiz_id, 'quiz-id')
  assert.equal(r.finishes[0], true)
  r = await scenario({ id: '' })
  assert.equal(r.writes.length, 0); assert.match(r.errors.at(-1), /ID is missing/)
  r = await scenario({ dbError: { code: '42501', message: 'Access denied' } })
  assert.equal(r.requests.length, 0); assert.match(r.errors.at(-1), /42501/)
  assert.equal(r.finishes.length, 0); assert.equal(r.context.quizSubmitInFlight.current, false)
  r = await scenario({ result: { status: 'error', detail: 'Cannot save' } })
  assert.equal(r.finishes.length, 0); assert.match(r.errors.at(-1), /Cannot save/)
  r = await scenario({ busy: true }); assert.equal(r.writes.length, 0)
  console.log('Quiz submission: 5 scenarios passed')
})().catch(error => { console.error(error); process.exitCode = 1 })
