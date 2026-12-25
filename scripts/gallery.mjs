import {chromium,expect} from "@playwright/test"
import {randomUUID} from "node:crypto"
import fs from "node:fs"
const browser=await chromium.launch()
const output="docs/screenshots/"
fs.mkdirSync(".local/tour",{recursive:true})
try{
const page=await browser.newPage({viewport:{width:1280,height:910}})
const click=name=>page.getByRole("button",{name,exact:true}).first().click()
const go=async name=>{await page.getByRole("link",{name,exact:true}).click();await expect(page.locator("h1")).toHaveText(name);await expect(page.locator(".skeleton")).toHaveCount(0)}
const shot=(name,fullPage=false)=>page.screenshot({path:output+name+".png",fullPage})
const frame=async n=>page.screenshot({path:".local/tour/"+n+".png"})
let upcoming=false
await page.route("**/api/matches",async route=>{
 const response=await route.fetch(),data=await response.json()
 if(upcoming){
  const base=data.matches.find(m=>m.id==="demo")
  data.matches.push({...base,id:"gallery-upcoming",seq:0,starts:Date.now()+3*3600e3,repeating:false,waiting:false,updated:undefined,state:{...base.state,result:"",sides:[4,5]}})
 }
 await route.fulfill({response,json:data})
})
await page.goto("http://localhost:4280/")
await expect(page.locator(".game").first()).toBeVisible()
upcoming=true
await go("Schedule")
await shot("schedule")
upcoming=false
await go("Standings")
await shot("standings",true)
await go("Players")
await page.locator(".player summary").first().click()
await shot("players")
await click("Sign in")
await page.getByText("Create account").click()
await page.getByLabel("Name",{exact:true}).fill("Scorebook guest")
await page.getByLabel("Email").fill(randomUUID()+"@example.org")
await page.getByLabel("Password").fill(randomUUID())
await click("Continue")
await expect(page.getByText("Sign out")).toBeVisible()
await page.getByRole("link",{name:"Home",exact:true}).click()
await expect(page.locator(".feature")).toBeVisible()
await frame(1)
await page.locator("a[href='#/match/demo']").first().click()
await expect(page.locator(".score")).toBeVisible()
await expect(page.getByText("Live",{exact:true})).toBeVisible({timeout:12000})
await frame(2)
const first=await page.locator(".entry").first().textContent()
await expect(page.locator(".entry").first()).not.toHaveText(first,{timeout:10000})
await frame(3)
await click("Ask")
await page.locator("article input").fill("What is the current run rate?")
await page.locator("article").scrollIntoViewIfNeeded()
await frame(4)
await click("Send")
await expect(page.locator("article")).toContainText("runs per over",{timeout:12000})
await frame(5)
await shot("ask")
async function brief(button){
 for(let k=0;k<10;k++){
 const task=page.waitForResponse(r=>r.url().endsWith("/insights"))
 const at=Date.now()
 await click(button)
 const reply=await task
 if(reply.status()===429){await page.waitForTimeout(1150);continue}
 expect(reply.status()).toBe(200)
 const data=await reply.json()
 console.log(button,data.seq,data.angle,data.cached,Date.now()-at,"ms")
 expect(data.highlights).toHaveLength(3)
 await expect(page.locator(".brief li")).toHaveCount(3)
 return data
 }
 throw Error("No idle inference window")
}
await brief("Get match brief")
await page.locator(".brief").scrollIntoViewIfNeeded()
await frame(6)
await shot("brief")
await page.goto("http://localhost:4280/#/match/derby/1")
await expect(page.getByText("PREDICTIONS CLOSED")).toBeVisible()
await click("Scorecard")
await page.evaluate(()=>window.scrollTo(0,0))
await shot("scorecard-full",true)
await click("Ask")
await page.waitForTimeout(4100)
await brief("Get match report")
expect((await brief("Get match report")).cached).toBe(true)
await page.waitForTimeout(4200)
await brief("First innings summary")
}finally{await browser.close()}
