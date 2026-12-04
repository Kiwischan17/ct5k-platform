import assert from 'node:assert/strict';
import {createAdvisorHandler} from '../server/advisor.mjs';
const seen=[];const fetcher=async url=>{seen.push(url);if(url.includes('groq.com'))return new Response('',{status:429,headers:{'retry-after':'120'}});return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({title:'Test',sections:[{title:'Mục',body:'Kết quả'}],sources:['x','fake'],gaps:[],next:[]})}]}}],usageMetadata:{promptTokenCount:10,candidatesTokenCount:5}})};
const h=createAdvisorHandler({env:{GROQ_API_KEY:'test',GEMINI_API_KEY:'test',OPENROUTER_API_KEY:'test',OPENROUTER_MODEL:'paid/model'},fetcher});
assert.equal((await (await h(new Request('http://localhost/api/m4'))).json()).providers.length,2);
const req=consent=>new Request('http://localhost/api/m4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({intent:'chat',question:'test',context:[{id:'x',text:'data'}],allowed:['groq','gemini'],consent})});
assert.equal((await h(req(false))).status,400);const r=await h(req(true));assert.equal(r.status,200);const a=await r.json();assert.equal(a.provider,'gemini');assert.deepEqual(a.artifact.sources,['x']);assert.equal(a.usage.input,10);assert.equal(seen.length,2);assert.equal((await h(req(true))).status,200);assert.equal(seen.length,3);console.log('M4 gateway mock checks passed');
