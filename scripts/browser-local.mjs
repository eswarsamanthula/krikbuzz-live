import { chromium, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN})
try{
 const page=await browser.newPage({viewport:{width:390,height:900}})
 const button=name=>page.getByRole('button',{name,exact:true}).first().click()
 await page.goto((process.env.LOCAL_PORT==='4281'?'http://localhost:4281':'http://localhost:4280')+'/#/match/demo')
 await expect(page.locator('.byline').first()).toBeVisible({timeout:15000})
 await expect(page.getByRole('button',{name:'Live',exact:true})).toBeVisible({timeout:12000})
 await button('Switch theme')
 await button('Scorecard')
 await page.screenshot({path:'docs/screenshots/mobile-live.png'})
 await button('Sign in')
 await page.getByText('Create account').click()
 await page.getByLabel('Name',{exact:true}).fill('Local reviewer')
 await page.getByLabel('Email').fill(randomUUID()+'@example.org')
 await page.getByLabel('Password').fill(randomUUID())
 await button('Continue')
 await expect(page.getByText('Sign out')).toBeVisible()
 for(const [tab,text,code] of [['Ask','What is the current run rate?',200],['Chat','Great batting!',200],['Chat','I will hurt you',422]]){
 await button(tab)
 await page.locator('article input').fill(text)
 const response=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/'+tab.toLowerCase()))
 await button('Send')
 const result=await response
 console.log(tab,result.status())
 expect(result.status()).toBe(code)
 if(tab==='Ask') await expect(page.locator('article')).toContainText('runs per over')
 else await expect(page.locator(code===422?'[role=alert]':'article')).toContainText(code===422?'Message rejected':text)
 }
}finally{await browser.close()}
