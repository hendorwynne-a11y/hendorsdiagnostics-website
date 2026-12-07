import assert from 'node:assert/strict';
import handler from '../api/claude.js';
const reply = (status, value) => ({ok:status>=200&&status<300,status,json:async()=>value});
let calls=[];
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.body=v;return this;},end(){return this;}};}
async function run(req, replies=[]){calls=[];globalThis.fetch=async(url,options)=>{calls.push({url,options});assert(replies.length,'Unexpected network call');return replies.shift();};const res=response();await handler({method:'POST',headers:{host:'hendorsdiagnostics-website.vercel.app'},body:{messages:[{role:'user',content:'Synthetic QA text'}]},...req},res);return res;}
process.env.OPENAI_API_KEY='test-only-placeholder';
let r=await run({});assert.equal(r.code,401);assert.equal(calls.length,0);
r=await run({headers:{authorization:'Bearer invalid',host:'hendorsdiagnostics-website.vercel.app'}},[reply(401,{})]);assert.equal(r.code,401);assert.equal(calls.length,1);
r=await run({headers:{authorization:'Bearer staff',host:'hendorsdiagnostics-website.vercel.app'}},[reply(200,{id:'qa'}),reply(403,{})]);assert.equal(r.code,403);assert.equal(calls.length,2);
r=await run({headers:{authorization:'Bearer staff',host:'hendorsdiagnostics-website.vercel.app'}},[reply(200,{id:'qa'}),reply(200,{}),reply(200,{choices:[{message:{content:'Synthetic response'}}]})]);assert.equal(r.code,200);assert.equal(r.body.content[0].text,'Synthetic response');assert.equal(JSON.parse(calls[2].options.body).model,'gpt-4o');assert.equal(JSON.parse(calls[2].options.body).max_tokens,1000);
r=await run({headers:{authorization:'Bearer staff'},body:{messages:[{role:'user',content:'QA'}],max_tokens:999999}},[reply(200,{id:'qa'}),reply(200,{}),reply(200,{choices:[]})]);assert.equal(JSON.parse(calls[2].options.body).max_tokens,4000);
r=await run({headers:{authorization:'Bearer staff'},body:{messages:[],max_tokens:1000}},[reply(200,{id:'qa'}),reply(200,{})]);assert.equal(r.code,400);assert.equal(calls.length,2);
r=await run({headers:{origin:'https://untrusted.invalid',host:'hendorsdiagnostics-website.vercel.app'}});assert.equal(r.code,403);assert.equal(calls.length,0);
const memory=new Map();globalThis.sessionStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const sessions=await import('../src/hd-staff-session.js');
await assert.rejects(()=>sessions.staffToken(),/Staff sign-in/);assert.equal(await sessions.staffToken(false),null);
globalThis.fetch=async()=>reply(400,{});await assert.rejects(()=>sessions.staffSignIn('qa@example.invalid','bad'));assert.equal(memory.size,0);
let step=0;globalThis.fetch=async()=>++step===1?reply(200,{access_token:'qa',refresh_token:'refresh',expires_at:Date.now()/1000+3600,user:{email:'qa@example.invalid'}}):reply(403,{});
await assert.rejects(()=>sessions.staffSignIn('qa@example.invalid','test'),/active HD ONE staff/);assert.equal(memory.size,0);
globalThis.fetch=async()=>reply(200,{});memory.set('hd_staff_session_v1',JSON.stringify({access_token:'qa',refresh_token:'refresh',expires_at:0}));let refreshes=0;
globalThis.fetch=async()=>{refreshes++;return reply(200,{access_token:'refreshed',refresh_token:'next',expires_at:Date.now()/1000+3600});};assert.deepEqual(await Promise.all([sessions.staffToken(),sessions.staffToken()]),['refreshed','refreshed']);assert.equal(refreshes,1);
console.log('Passed: anonymous/invalid/nonstaff requests blocked before AI, staff flow preserved, bounded request size/output, untrusted origin blocked, failed sign-in not persisted, refresh serialised. Mocked requests only; no API charges.');
