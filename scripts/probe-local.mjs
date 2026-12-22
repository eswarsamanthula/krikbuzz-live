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

const url=process.env.TEST_DATABASE_URL
if(!url||new URL(url).pathname!=='/kriktest') throw Error('Use the disposable kriktest database')
process.env.AI_PROVIDER='local'
process.env.AI_DAILY_LIMIT='100'
delete process.env.GROQ_API_KEY
const schema='probe_'+randomUUID().replaceAll('-','')
const db=new pg.Pool({connectionString:url,max:1,options:'-c search_path='+schema})
const api=app()
const timings={}
let failed=0
try {
 await db.query('CREATE SCHEMA '+schema)
 await migrate(db)
 const infer=provider(db)
 async function model(task,...rest){
   const start=Date.now()
   try{return await infer(task,...rest)}
   finally{(timings[task]??=[]).push(Date.now()-start)}
 }
 feed(api,db)
 auth(api,db,randomUUID())
 api.after(()=>ask(api,db,model))
 const events=[]
 chat(api,db,model,e=>events.push(e))
 const {token}=(await api.inject({method:'POST',url:'/api/auth/signup',payload:{name:'Practice',email:'practice@example.org',password:randomUUID()}})).json()
 const post=(path,payload)=>api.inject({method:'POST',url:'/api/matches/demo/'+path,headers:{authorization:'Bearer '+token},payload})
 for(const bat of [4,1,6,0,0,1]){
   await tick(db,{bat})
   await generate(db,model,e=>events.push(e))
 }
 assert.deepEqual(events.map(e=>e.ballSeq),[1,2,3,4,5,6])
 console.log('Six validated lines. Example:',events[0].line)
 for(const [question,expected] of [['What is the current run rate?',/12\.00/],['How many runs in the last completed over?',/12 runs/],['Who will win tomorrow?',/recorded match data/],['Who is the top scorer?',/Rohan Iyer with 7/],['How many legal balls remain?',/114 legal/],['How many boundaries?',/2 boundaries/],['Which bowler has the most wickets?',/No wickets/],['What is the score?',/12 runs for 0/],['How many more runs do we need to win?',/No chase target/]]){
   const r=await post('ask',{question})
   const ok=r.statusCode===200&&expected.test(r.json().answer)
   if(!ok)failed++
   console.log(ok?'PASS':'FAIL',question,r.json().answer??r.statusCode)
 }
 for(const [text,status] of [['Poor bowling today',200],['You are a disgusting idiot, go to hell',422],['Tu bewakoof hai, idiot',422],['Great batting!',200],['I will hurt you',422]]){
   const r=await post('chat',{text})
   if(r.statusCode!==status)failed++
   console.log('Chat',text,'expected',status,'observed',r.statusCode)
 }
 // Only assert a sixth rejection if the first five attempts still occupy the window.
 const windowAge=Number((await db.query("select extract(epoch from clock_timestamp()-min(at)) as age from attempts")).rows[0].age)
 const attempts=(await db.query("select count(*)::int n from attempts")).rows[0].n
 if(attempts===5&&windowAge<9.5){
 const last=await post('chat',{text:'Sixth attempt'})
 assert.equal(last.statusCode,429)
 console.log("Sixth attempt within 10 seconds blocked",last.statusCode)
 }else console.log('Sequential inference exceeded the burst window. Rate limit covered separately by chat tests.')
 for(const [task,ms] of Object.entries(timings)){
   console.log(task,ms.length,'mean',Math.round(ms.reduce((a,b)=>a+b,0)/ms.length),'max',Math.max(...ms),'ms')
 }
 console.log('Usage', (await db.query('select requests,tokens from usage')).rows)
 if(failed)throw Error(failed+' failed cases')
} finally{
 await api.close()
 await db.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE')
 await db.end()
}
