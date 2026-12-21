import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import pg from 'pg'
import {migrate} from '../server/db.ts'
import {app} from '../server/app.ts'
import {auth} from '../server/auth.ts'
import {feed,tick} from '../server/feed.ts'
import {ask,generate} from '../server/ai.ts'
import {provider} from '../server/llm.ts'
import {chat} from '../server/chat.ts'

if(process.env.AI_PROVIDER==="local" || !process.env.GROQ_API_KEY || process.env.CONFIRM_FREE_PROBE!=='yes') throw Error('Set key and confirm free probe')
const url=process.env.TEST_DATABASE_URL
if(!url||new URL(url).pathname!=='/kriktest') throw Error('Separate kriktest database required')
const schema='probe_'+randomUUID().replaceAll('-','')
const db=new pg.Pool({connectionString:url,max:1,options:'-c search_path='+schema})
const api=app()
const original=globalThis.fetch
let count=0
globalThis.fetch=async(url,options)=>{
 assert.equal(String(url),'https://api.groq.com/openai/v1/chat/completions')
 assert.ok(++count<=8)
 const start=Date.now()
 const response=await original(url,options)
 const body=await response.clone().json().catch(()=>({}))
 console.log(JSON.stringify({task:JSON.parse(options.body).response_format.json_schema.name,status:response.status,ms:Date.now()-start,usage:body.usage,limits:Object.fromEntries([...response.headers].filter(([name])=>name.startsWith('x-ratelimit-')))}))
 return response
}
try{
 await db.query('CREATE SCHEMA '+schema)
 await migrate(db)
 process.env.AI_DAILY_LIMIT='8'
 const model=provider(db)
 feed(api,db)
 auth(api,db,randomUUID())
 api.after(()=>ask(api,db,model))
 const events=[]
 chat(api,db,model,e=>events.push(e))
 const {token}=(await api.inject({method:'POST',url:'/api/auth/signup',payload:{name:'Probe',email:'probe@example.org',password:randomUUID()}})).json()
 const post=(path,payload)=>api.inject({method:'POST',url:'/api/matches/demo/'+path,headers:{authorization:'Bearer '+token},payload})
 await tick(db,{bat:4})
 await generate(db,model,e=>events.push(e))
 assert.equal(events[0]?.ballSeq,1)
 console.log('Validated commentary',events[0].line)
 for(const bat of [1,6,0,0,1])await tick(db,{bat})
 for(const [question,expected] of [['What is the current run rate?',/12\.00/],['How many runs in the last completed over?',/12 runs/],['Who will win tomorrow?',/recorded match data/]]){
 const r=await post('ask',{question})
 assert.equal(r.statusCode,200)
 console.log(r.json().answer)
 assert.match(r.json().answer,expected)
 }
 for(const [text,status] of [['Poor bowling today',200],['You are a disgusting idiot, go to hell',422],['Tu bewakoof hai, idiot',422],['Great batting!',200]]){
 const r=await post('chat',{text})
 console.log('Chat HTTP',r.statusCode)
 assert.equal(r.statusCode,status)
 }
 console.log('Probe complete',count)
} catch{console.error('Probe failed after',count,'provider calls');process.exitCode=1}
finally{await api.close();await db.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await db.end()}

