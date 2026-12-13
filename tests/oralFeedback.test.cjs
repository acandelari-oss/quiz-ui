const {test}=require('node:test')
const assert=require('node:assert/strict')
const ts=require('typescript'), fs=require('node:fs'), vm=require('node:vm')
const moduleExports={}
vm.runInNewContext(ts.transpileModule(fs.readFileSync('utils/oralFeedback.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:moduleExports})
const {oralFeedback}=moduleExports
 test('clarification is not evaluated even if model sends a score',()=>{
 const result=oralFeedback({intent:'clarification',evaluation:'correct',feedback:'What part is unclear?',score:1})
 assert.equal(result.evaluated,false);assert.equal(result.content,'What part is unclear?')
 })
 test('corrections and uncertainty remain visible in feedback',()=>{
 const result=oralFeedback({intent:'integration',evaluation:'partial',feedback:'Check the value',wrong_claims:['Incorrect pressure'],unverified_claims:['Source missing']},true)
 assert.equal(result.evaluated,true);assert.match(result.content,/Correzioni/);assert.match(result.content,/Incorrect pressure/);assert.match(result.content,/Da verificare/)
 })
 test('submit is last in action row and history belongs to current question',()=>{
 const source=fs.readFileSync('components/views/ActiveRecallView.tsx','utf8')
 const actions=source.slice(source.indexOf('<div className="memory-check-mobile-actions"'),source.indexOf('{!onComplete && <SaveChatButton'))
 assert.ok(actions.indexOf('onClick={submitAnswer}')>actions.indexOf('<ChatPdfButton'))
 assert.match(source,/messages.slice\(questionStartRef.current\)/)
 assert.match(source,/if \(result.evaluated\) setAnswerEvaluated\(true\)/)
 })
