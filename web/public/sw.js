const version="krikbuzz-score-v1"
self.addEventListener("install",e=>e.waitUntil((async()=>{
const cache=await caches.open(version)
const page=await fetch("/",{cache:"reload"})
if(!page.ok)throw Error("Shell unavailable")
const html=await page.clone().text()
const assets=Array.from(html.matchAll(/"(\/assets\/[^"]+)"/g),m=>m[1])
await cache.addAll([...assets,"/icon.svg","/app.webmanifest"])
await cache.put("/",page)
await self.skipWaiting()
})()))
self.addEventListener("activate",e=>e.waitUntil((async()=>{
for(const name of await caches.keys())if(name.startsWith("krikbuzz-score-")&&name!==version)await caches.delete(name)
await self.clients.claim()
})()))
self.addEventListener("fetch",e=>{
const req=e.request,url=new URL(req.url)
if(req.method!=="GET"||url.origin!==location.origin||req.headers.has("Authorization"))return
const path=url.pathname
const score=/^\/api\/(results|matches(?:\/[a-z]+(?:\/balls)?)?)$/.test(path)
if(!score&&path!=="/"&&!path.startsWith("/assets/")&&!["/icon.svg","/app.webmanifest"].includes(path))return
if(score&&url.search&&!/^\?cycle=\d+$/.test(url.search))return
if(path.endsWith("/balls")&&!url.search)return
e.respondWith((async()=>{
const cache=await caches.open(version)
try{
 const res=await fetch(req)
 if(res.ok){
 try{
 await cache.put(req,res.clone())
 if(score&&url.search){
 const keys=(await cache.keys()).filter(k=>new URL(k.url).pathname===path&&new URL(k.url).search)
 for(const old of keys.slice(0,-3))await cache.delete(old)
 }
 }catch{}
 }
 return res
}catch{
const saved=await cache.match(req)
if(saved&&score)return new Response(await saved.arrayBuffer(),{headers:{"Content-Type":"application/json","X-Krikbuzz-Saved":"1"}})
if(saved)return saved
throw Error("Not available offline")
}
})())
})
self.addEventListener("push",e=>{
const data=e.data.json()
if(!/^[a-z]+$/.test(data.room))return
e.waitUntil(self.registration.showNotification("Krikbuzz · Wicket",{body:data.text,tag:data.room+"-"+data.seq,data:data.room,icon:"/icon.svg"}))
})
self.addEventListener("notificationclick",e=>{
e.notification.close()
e.waitUntil(self.clients.openWindow("/#/match/"+e.notification.data))
})
