const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const target=process.argv[2]||'http://127.0.0.1:48123/',mac=target.endsWith('.app')
 const url=mac?pathToFileURL(path.resolve(target,'Contents/Resources/index.html')).href:target
 try{
  for(const w of (mac?[1250,940]:[390,320,768,1280])){
   const errors=[]
   const p=await b.newPage({viewport:{width:w,height:w===940?600:820},isMobile:w<800,hasTouch:w<800})
   p.on('pageerror',err=>errors.push(err.message))
   p.setDefaultTimeout(7500)
   await p.goto(url)
   const shot=async n=>{if(process.env.PREVIEW){await p.waitForTimeout(200);await p.screenshot({path:path.join(process.env.PREVIEW,w+'-'+n+'.png')})}}
   await p.fill('#editor','Mein Entwurf bleibt hier.')
   await p.waitForTimeout(300)
   await shot('write')
   const fit=()=>p.evaluate(()=>['.meta','#reader','#readBody','#stage','header'].every(q=>{const el=document.querySelector(q);return el.scrollWidth<=el.clientWidth+1}))
   assert(await fit(),'writing view overflow at '+w)
   await p.click('#readText')
   await p.waitForSelector('#reader[open]')
   await shot('read')
   const before=await p.evaluate(()=>JSON.stringify(state))
   assert(await p.locator('#readBody [lang=fa]').first().isVisible())
   await p.click('#readDe')
   assert(await p.locator('#readBody [lang=fa]').first().isHidden())
   await p.click('#readNext')
   assert.match(await p.innerText('#readCode'),/102/)
   await p.click('#readBoth')
   await p.click('#readPrev')
   assert(await p.isDisabled('#readPrev'))
   await p.evaluate(()=>{
    for(const k of order){
     const n=typeof myName==='function'?myName():Compare.signature;
     const pairs=Compare.parts(lessons[k],n);
     if($('#readTitle').textContent!==lessons[k].de||!$('#readCode').textContent.includes(lessons[k].code))throw Error(k+' heading')
     const rows=$$('#readBody .readPair')
     if(rows.length!==pairs.length)throw Error(k+' paragraphs')
     rows.forEach((row,i)=>{
      if(row.children[0].textContent!==pairs[i][1]||row.children[1].textContent!==pairs[i][2]||row.children[1].dir!=='rtl')throw Error(k+' line '+i)
     })
     for(const el of [$('#reader'),$('#readBody'),$('.readHead')]){
      if(el.scrollWidth>el.clientWidth+1)throw Error(k+' overflow '+el.scrollWidth)
     }
     $('#readNext').click()
    }
   })
   assert(await p.isDisabled('#readNext'))
   assert.equal(await p.evaluate(()=>JSON.stringify(state)),before)
   await p.keyboard.press('Escape')
   assert.equal(await p.inputValue('#editor'),'Mein Entwurf bleibt hier.')
   assert.equal(await p.evaluate(()=>key),'1101')
   await p.click('#readText');await p.click('#readNext');await p.click('#readWrite')
   assert.equal(await p.evaluate(()=>key),'1102')
   assert.equal(await p.inputValue('#editor'),'')
   await p.evaluate(()=>enter('1101'))
   assert.equal(await p.inputValue('#editor'),'Mein Entwurf bleibt hier.')
   if(mac){await p.click('#theme');await p.click('#readText');await shot('light');await p.click('#readClose')}
   if(!mac&&w===390){
    await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:100000})
    await p.context().setOffline(true);await p.reload()
    await p.click('#readText');assert(await p.locator('#readBody [lang=fa]').first().isVisible())
   }
   assert.deepEqual(errors,[])
   console.log(w,'all 68 bilingual texts, draft, timer, navigation OK')
   await p.close()
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err.message.slice(0,440));process.exitCode=1})
