const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const compiled = ts.transpileModule(fs.readFileSync('utils/selectedUploadFiles.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS }, reportDiagnostics: true })
assert.equal(compiled.diagnostics.length, 0)
const context = { exports: {} }
vm.runInNewContext(compiled.outputText, context)
const { appendUploadFiles, uploadFileKey } = context.exports
const a = { name: 'first.pdf', size: 10, lastModified: 1, type: 'application/pdf' }
const b = { ...a, name: 'second.pdf' }
test('successive picker and drop batches preserve previously selected files', () => {
  const first = appendUploadFiles(null, { 0: a, length: 1 })
  const both = appendUploadFiles(first, { 0: b, length: 1 })
  assert.deepEqual(Array.from(both, f => f.name), ['first.pdf', 'second.pdf'])
  assert.equal(first.length, 1)
})
test('cancelled selection preserves queue and repeated file is not duplicated', () => {
  assert.equal(appendUploadFiles([a], []).length, 1)
  assert.equal(appendUploadFiles([a], [{ ...a }]).length, 1)
})
test('same name with different size or modification time remains selectable', () => {
  assert.equal(appendUploadFiles([a], [{ ...a, size: 20 }, { ...a, lastModified: 2 }]).length, 3)
})
test('removed files can be selected again', () => {
  const both = appendUploadFiles([a], [b])
  const removed = both.filter(f => uploadFileKey(f) !== uploadFileKey(a))
  assert.deepEqual(Array.from(appendUploadFiles(removed, [a]), f => f.name), ['second.pdf', 'first.pdf'])
})
