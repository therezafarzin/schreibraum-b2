const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const target=process.argv[2]||'http://127.0.0.1:48125/',mac=target.endsWith('.app')
 const url=mac?pathToFileURL(path.resolve(target,'Contents/Resources/index.html')).href:target
 const p=await b.newPage({viewport:{width:mac?940:390,height:mac?610:822},isMobile:!mac,hasTouch:!mac})
 const errors=[]
 p.setDefaultTimeout(4500);p.on('pageerror',err=>errors.push(err.message))
 try{
 await p.goto(url);await p.fill('#editor','Entwurf 1')
 await p.click('#anki');const ed=p.locator('#akInput')
 const get=s=>p.innerText(s)
 assert.equal(await get('.akQuestion p'),'سلام به همه،')
 assert(await p.isDisabled('#akCheck'))
 await ed.fill('Hallo zusammen,');await ed.press('Enter')
 assert.equal(await get('.akVerdict'),'Genau richtig')
 await p.keyboard.press('Enter')
 assert.match(await get('.akQuestion p'),/صبح/)
 await ed.fill('Wie kommt ihr morgens zur Arbeit?');await p.click('#akCheck')
 assert.match(await get('.akVerdict'),/Richtig/)
 await p.click('#akNext')
 await ed.fill('falsch');await p.click('#akCheck')
 assert.match(await get('#akDue'),/1/)
 assert(await p.locator('.akDiff .mark').count()>0)
 await p.click('#akAgain');await ed.fill('falsch');await p.click('#akCheck')
 assert.equal(await p.evaluate(()=>state.cards.runs['1101'].missed.length),1)
 await p.click('#akNext');await ed.fill('Andere Eingabe')
 await p.click('#akDue');assert.match(await get('.akInfo b'),/1 \/ 1/)
 await ed.fill('Ich fahre meistens mit dem Fahrrad.');await p.click('#akCheck')
 assert.match(await get('#akDue'),/0/)
 await p.click('#akNext');await p.click('#akDue')
 assert.equal(await ed.inputValue(),'Andere Eingabe')
 await p.selectOption('#akDeck','all')
 await p.selectOption('#akOrder','mix')
 const mixed=await p.evaluate(()=>state.cards.runs['all*'].ids)
 assert.equal(mixed.length,new Set(mixed).size)
 assert(mixed.length>650)
 assert(mixed.some((id,i)=>i&&id<mixed[i-1]))
 await ed.fill('Test mit ä')
 await p.click('[data-letter="ß"]')
 assert.equal(await ed.inputValue(),'Test mit äß')
 await p.keyboard.press('Escape')
 assert.equal(await p.inputValue('#editor'),'Entwurf 1')
 await p.reload();await p.click('#anki')
 assert.deepEqual(await p.evaluate(()=>state.cards.runs['all*'].ids),mixed)
 assert.equal(await ed.inputValue(),'Test mit äß')
 await p.selectOption('#akOrder','ordered')
 const count=await p.evaluate(()=>{
   let n=0
   const de=s=>s.trim().replace(/([.!?؟])\s+/gu,'$1\n').split('\n')
   const select=document.querySelector('#akDeck')
   const change=k=>{select.value=k;select.dispatchEvent(new Event('change'))}
   for (const k of order){
    change(k)
    const a=lessons[k]
    const arr=[a.greet,...a.rows.map(r=>r.slice(1)),...(k[0]==='2'?[a.sign]:[])]
    const expected=arr.flatMap(([g,f])=>de(g).map((text,j)=>[text,de(f)[j]]))
    const r=state.cards.runs[k]
    if(r.ids.length!==expected.length)throw Error('size '+k)
    for(let i=0;i<expected.length;i++){
     if(r.ids[i]!==k+'-'+(i+1))throw Error('order '+k)
     if(i<r.index)continue
     if($('.akQuestion p').textContent!==expected[i][1])throw Error('prompt '+k)
     $('#akShow').click()
     if($('#akFeedback p').textContent!==expected[i][0])throw Error('solution '+k)
     $('#akNext').click()
    }
    if(!$('.akDone'))throw Error('summary '+k)
    n+=r.ids.length
   }
   return n
 })
 assert.equal(count,1146)
 await p.click('#akMistakes')
 assert(await ed.isVisible())
 await p.click('#akShow');await p.click('#akNext')
 for(const w of mac?[940,1024,1180,1300]:[320,369,390,425,471,512,600,740,780,931,1180,1280]){
  await p.setViewportSize({width:w,height:690})
  assert(await p.evaluate(()=>['#ankiPanel','.akHeader','#akScroll','header','.akRow'].every(q=>{const el=document.querySelector(q);return el.scrollWidth<=el.clientWidth+1})),w+' overflow')
 }
 assert(await p.evaluate(()=>!Object.keys(state.history).length&&Object.values(state.practice).every(s=>s.length===0)))
 assert.deepEqual(errors,[])
 if(!mac){
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:100000})
  await p.context().setOffline(true);await p.reload();await p.click('#anki')
  assert(await ed.isVisible())
 }
 console.log('OK',count,'ordered',mixed.length,'mixed, all codes, feedback, repeats, saved state, sizing, isolation',mac?'Mac':'web offline')
 }finally{await b.close()}
})().catch(err=>{console.error(err.message.slice(0,400),err.stack.split('\n').slice(-2));process.exitCode=1})
