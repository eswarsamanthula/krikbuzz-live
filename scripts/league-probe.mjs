import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
const base="http://localhost:"+(process.env.LOCAL_PORT==="4281"?"4281":"4280")+"/api/"
async function request(path,body,token){
 const response=await fetch(base+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined})
 assert.equal(response.status,200,path+" HTTP "+response.status)
 return response.json()
}
const {token}=await request("auth/signup",{email:randomUUID()+"@example.org",password:randomUUID(),name:"League reviewer"})
for(const id of ["demo","harbour","derby"]){
 const path="matches/"+id+"/"
 const start=Date.now()
 const result=await request(path+"ask",{question:"What is the score?",...(id==="derby"?{cycle:1}:{})},token)
 const {balls}=await request(path+"balls?since="+(result.seq-1))
 const b=balls[0]
 assert.equal(b.seq,result.seq)
 assert.equal(b.matchId,id)
 assert.equal(result.innings,b.innings)
 assert.match(result.answer,new RegExp("^"+b.score+" runs? for "+b.wickets+" wickets?"))
 console.log(id,b.seq,result.answer,Date.now()-start,"ms")
 if(id!=="derby"){
 const tail=await request(path+"balls?tail=20")
 const written=tail.balls.filter(x=>x.line)
 assert(written.length)
 assert(tail.balls.every(x=>x.matchId===id))
 console.log(id,written.length,"of",tail.balls.length,"recent captions ready",written.at(-1).line)
 }
}
const msg=await request("matches/harbour/chat",{text:"Great batting!"},token)
for(const id of ["demo","harbour"]){
 const {messages}=await request("matches/"+id+"/chat")
 assert.equal(messages.some(x=>x.id===msg.id),id==="harbour")
}
console.log("Room-specific moderation and chat passed")
