const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } }).outputText
function mount({ fail = false } = {}) {
  const requests = [], values = [], exports = {}; let stateIndex = 0, tree, uuid = 0
  const service = { exports: {} }
  vm.runInNewContext(compile('services/chatArchive.ts'), { exports: service.exports, require: () => ({}), Array })
  vm.runInNewContext(compile('components/ui/SaveChatButton.tsx'), { exports, crypto: { randomUUID: () => `id-${++uuid}` }, require(name) {
    if (name === 'react') return { useState(initial) { const i = stateIndex++; if (!(i in values)) values[i] = initial; return [values[i], x => { values[i] = typeof x === 'function' ? x(values[i]) : x }] } }
    if (name === 'react-i18next') return { useTranslation: () => ({ i18n: { language: 'it' } }) }
    if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }
    if (name.includes('chatArchive')) return { archiveMessages: service.exports.archiveMessages, archiveRequest: async (...args) => { requests.push(args); if (fail) throw Error('offline'); return { id: args[1] } } }
    throw Error(name)
  } })
  const props = { projectId: 'project', activity: 'ask', subject: 'Biologia', messages: [{ role: 'user', content: 'Perché?' }, { role: 'assistant', content: 'Risposta', sources: [{ source_document: 'note.pdf', source_page: 4 }] }] }
  function render() { stateIndex = 0; const element = exports.default(props); tree = element.type(element.props) }
  function nodes(n = tree) { return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props?.children ?? null)] }
  render()
  return { requests, props, render, button: () => nodes().find(n => n.type === 'button'), input: () => nodes().find(n => n.type === 'input'), recover: () => { fail = false } }
}

test('manual save preserves sources; repeated conversation updates the same identity', async () => {
  const view = mount()
  assert.equal(view.requests.length, 0)
  await view.button().props.onClick(); view.render()
  assert.equal(view.button().props.children, 'Salvato')
  assert.equal(view.button().props.disabled, true)
  const payload = JSON.parse(view.requests[0][2].body)
  assert.deepEqual(payload.messages[1].sources, [{ document: 'note.pdf', page: 4 }])
  view.props.messages = [...view.props.messages, { role: 'user', content: 'Un’altra domanda' }]; view.render()
  assert.equal(view.button().props.children, 'Aggiorna nell’archivio')
  await view.button().props.onClick()
  assert.equal(view.requests[0][1], view.requests[1][1])
})

test('failed save does not claim success and retry uses the same ID', async () => {
  const view = mount({ fail: true })
  await view.button().props.onClick(); view.render()
  assert.equal(view.button().props.children, 'Salva nell’archivio')
  view.recover(); await view.button().props.onClick(); view.render()
  assert.equal(view.requests[0][1], view.requests[1][1])
  assert.equal(view.button().props.children, 'Salvato')
})

test('new conversation gets its own snapshot and title edits require an explicit update', async () => {
  const view = mount(); await view.button().props.onClick(); view.render()
  view.input().props.onChange({ target: { value: 'Titolo personale' } }); view.render()
  assert.equal(view.requests.length, 1)
  assert.equal(view.button().props.children, 'Aggiorna nell’archivio')
  view.props.messages = [{ role: 'user', content: 'Nuova conversazione' }]; view.render()
  await view.button().props.onClick()
  assert.notEqual(view.requests[0][1], view.requests[1][1])
})

test('saving is disabled during a streamed response', () => {
  const view = mount(); view.props.disabled = true; view.render()
  assert.equal(view.button().props.disabled, true)
  assert.equal(view.requests.length, 0)
})
