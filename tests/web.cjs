const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:48121/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const errors=[];
 for(const width of [390,1280]){
  const mobile=width<930;
  const p=await browser.newPage({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7500);
  await p.goto(url+'#name=Max%20Meier');
  const fit=async()=>assert(await p.evaluate(()=>['#stage','header','#modalBody','#detail','#planRows'].every(q=>{
   const el=document.querySelector(q);return !el||el.scrollWidth<=el.clientWidth+1
  })), 'horizontal overflow at '+p.viewportSize().width);
  assert.equal(await p.evaluate(()=>myName()),'Max Meier');
  assert.equal(await p.evaluate(()=>location.hash),'');
  await fit();
  const ed=p.locator('#editor');
  await ed.fill('Übung');
  assert.equal(await p.locator('#save').innerHTML(),'');
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('schreibraum-b2.v1'))?.drafts?.['1101']?.body==='Übung');
  assert.equal(await p.locator('#save').innerHTML(),'');
  await ed.press('End');await p.click('[data-c="ß"]');assert.equal(await ed.inputValue(),'Übungß');
  await p.click('#expand');await p.click('#expand');
  await p.click('#pause');await p.click('#pause');
  await p.waitForTimeout(300);await p.reload();
  assert.equal(await ed.inputValue(),'Übungß');
  await ed.fill(await p.evaluate(()=>Compare.text(d())));
  await p.click('#submit');await fit();
  assert.equal(await p.innerText('.ring'),'100%');
  assert.match(await p.innerText('#learningResult'),/60 %/);
  await p.click('#openPlan');await fit();assert.equal(await p.locator('[data-practice]').count(),68);
  await p.click('[data-group="later"]');assert.equal(await p.locator('[data-practice]').count(),1);
  await p.click('#close');await p.click('#retry');
  if(mobile)await p.click('#side');
  await p.click('#two');await p.fill('#query','۱۲۱b');await p.click('[data-key="2121b"]');
  assert.equal(await p.evaluate(()=>key),'2121b');
  const txt=await p.evaluate(()=>Compare.text(d(),myName()));
  assert(txt.endsWith('Max Meier'));
  await ed.fill(txt.slice(0,-10));await p.click('#submit');await fit();
  assert.match(await p.innerText('.signwarning'),/Max Meier/);
  assert.notEqual(await p.innerText('.ring'),'100%');
  await p.click('[data-tab="issues"]');await p.click('[data-type="missing"]');
  await p.click('[data-tab="mine"]');await p.click('[data-tab="sample"]');await p.click('#fa');
  assert(await p.locator('.translation').count()>4);await fit();
  await p.click('#edit');await ed.fill(txt);await p.click('#submit');
  assert.equal(await p.innerText('.ring'),'100%');
  await p.click('#next');
  if(mobile)await p.click('#side');
  await p.click('#nameBtn');await p.fill('#nameInput','Mia Müller');await p.click('#nameForm button');
  await p.reload();assert.equal(await p.evaluate(()=>myName()),'Mia Müller');
  await p.click('#plan');await p.click('[data-practice="2121b"]');await p.click('#history');await fit();await p.click('[data-a="0"]');
  assert.equal(await p.innerText('.ring'),'100%');
  await p.click('#edit');await p.click('#random');
  await p.click('#help');await p.click('#close');
  if(mobile){
   for(const w of [320,375,430,700,768,931,1024,1440]){
    await p.setViewportSize({width:w,height:710});
    const over=await p.evaluate(()=>{
     const bad=[];
     for(const k of order){
      key=k;write();
      if($('#stage').scrollWidth>$('#stage').clientWidth+1||$('header').scrollWidth>$('header').clientWidth+1)bad.push(k)
     }
     return bad;
    });
    assert.deepEqual(over,[],w+'px');
    await p.fill('#editor','Ein kleiner Test');await p.click('#submit');await fit();
    await p.click('#plan');await fit();await p.click('#close');await p.click('#edit');
   }
  }
  console.log('Passed',width);
  await p.close()
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
