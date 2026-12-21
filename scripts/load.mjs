import WebSocket from 'ws'
import {once} from 'node:events'
import os from 'node:os'
const base=process.env.BASE_URL||'http://127.0.0.1:4280'
const url=base.replace(/^http/,'ws')+'/ws?matchId=demo&since='
const read=async()=> (await (await fetch(base+'/api/matches')).json()).matches[0].seq
console.log(os.cpus()[0].model,os.totalmem(),base)
for(const n of process.env.COHORTS?.split(',').map(Number) ?? [1,10,50,100]){
 const since=await read(),start=Date.now(),records=[]
 const clients=Array.from({length:n},(_,id)=>{
 const ws=new WebSocket(url+since)
 ws.on('message',data=>{const b=JSON.parse(data);if(b.type==='ball')records.push({id,seq:b.seq,lag:Date.now()-b.at,at:b.at})})
 return ws
 })
 await Promise.all(clients.map(s=>once(s,'open')))
 const low=await read()
 await new Promise(r=>setTimeout(r,Number(process.env.LOAD_MS||54000)))
 const high=await read()
 await new Promise(r=>setTimeout(r,1050))
 for(const s of clients)s.close()
 const live=records.filter(r=>r.seq>low&&r.seq<=high)
 let missing=0,duplicates=0,reordered=0
 for(let i=0;i<n;i++){
 const seq=live.filter(r=>r.id===i).map(r=>r.seq)
 const unique=new Set(seq)
 missing+=high-low-unique.size;duplicates+=seq.length-unique.size
 reordered+=seq.filter((s,j)=>j&&s<seq[j-1]).length
 }
 const lags=live.map(r=>r.lag).sort((a,b)=>a-b)
 const p=q=>lags[Math.ceil(q*lags.length)-1]
 const times=live.filter(r=>r.id===0).map(r=>r.at)
 const t=Date.now(),retry=new WebSocket(url+(high-5))
 const recovered=await new Promise(resolve=>retry.on('message',msg=>{if(JSON.parse(msg).seq===high)resolve(Date.now()-t)}))
 retry.close()
 console.log(JSON.stringify({n,ms:Date.now()-start,low,high,count:lags.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1),missing,duplicates,reordered,recovered,maxInterval:Math.max(...times.slice(1).map((x,i)=>x-times[i]))}))
 if(!lags.length||missing||duplicates||reordered||p(1)>1000)process.exitCode=1
}
