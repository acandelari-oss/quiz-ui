const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), ts=require('typescript'), vm=require('node:vm');
const box={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('utils/topicStatusRequest.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,box);
const {requestTopicStatus,TopicStatusAuthError}=box.exports;
const session=token=>({data:{session:token?{access_token:token}:null}});
test('each poll uses current token and returns completion unchanged',async()=>{
 let token='old';const headers=[];const auth={getSession:async()=>session(token),refreshSession:async()=>{throw Error('unexpected')}};
 const response={status:200,json:async()=>({status:'completed'})};const fetcher=async(u,o)=>{headers.push(o.headers.Authorization);return response};
 await requestTopicStatus('/status',auth,fetcher);token='new';assert.equal(await requestTopicStatus('/status',auth,fetcher),response);assert.deepEqual(headers,['Bearer old','Bearer new']);
});
test('401 refreshes once and retries same URL with new token',async()=>{
 let refreshes=0;const calls=[];const auth={getSession:async()=>session('old'),refreshSession:async()=>{refreshes++;return session('new')}};
 const result=await requestTopicStatus('/status?module_id=m',auth,async(u,o)=>{calls.push([u,o.headers.Authorization]);return {status:calls.length===1?401:200}});
 assert.equal(result.status,200);assert.equal(refreshes,1);assert.deepEqual(calls,[['/status?module_id=m','Bearer old'],['/status?module_id=m','Bearer new']]);
});
test('missing session and failed refresh require sign-in without retry loop',async()=>{
 for(const missing of [true,false]){let calls=0;await assert.rejects(requestTopicStatus('/s',{getSession:async()=>session(missing?null:'old'),refreshSession:async()=>({data:{session:null},error:Error('expired')})},async()=>{calls++;return {status:401}}),TopicStatusAuthError);assert.equal(calls,missing?0:1)}
});
test('second 401 terminates authentication retry',async()=>{
 let calls=0;await assert.rejects(requestTopicStatus('/s',{getSession:async()=>session('old'),refreshSession:async()=>session('new')},async()=>{calls++;return {status:401}}),TopicStatusAuthError);assert.equal(calls,2);
});
test('server errors do not refresh credentials',async()=>{
 const result=await requestTopicStatus('/s',{getSession:async()=>session('t'),refreshSession:async()=>{throw Error('unexpected')}},async()=>({status:503}));assert.equal(result.status,503);
});
