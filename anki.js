'use strict';
// Anki practice uses independent queues and schedules, saved with the local profile.
(()=>{
 const dialog=$('#ankiPanel'),open=$('#anki'),body=$('#akBody');
 const decks=$('#akDeck'),sort=$('#akOrder');
 const intervals=[1,3,7,14,30];
 const modelVersion=1;
 const history=()=>state.cards??={version:modelVersion,reviews:{},runs:{}};
 const day=()=>Mastery.day();
 const title=k=>'Teil '+k[0]+' · '+lessons[k].code;
 const split=s=>s.trim().replace(/([.!?؟])\s+/gu,'$1\n').split('\n');
 let cards,answers,scope,mixed,run;
 function catalog(){
  cards=new Map();answers=new Map();
  for(const k of order){
   const lesson=lessons[k];
   const pairs=[lesson.greet,...lesson.rows.map(r=>r.slice(1))];
   if(lesson.part==='2')pairs.push(lesson.sign);
   let pos=0;
   pairs.forEach(([de,fa],i)=>{
    const source=split(de),translation=split(fa);
    if(source.length!==translation.length)throw Error('Satzpaare · '+k+' / '+i);
    source.forEach((g,j)=>{
     const f=translation[j],id=k+'-'+(++pos);
     const variants=answers.get(f)||new Set();
     variants.add(g);answers.set(f,variants);
     cards.set(id,{k,id,g,f,pos,first:pos===2});
    })
   })
  }
 }
 catalog();
 // An identical German sentence shares its review interval across all codes.
 function reviewFor(card){return history().reviews[card.g]}
 function due(card){return reviewFor(card)?.due<=day()}
 function pool(s,shuffle){
  const used=new Set(),ids=[];
  for(const card of cards.values()){
   if(s==='due'?!due(card):s==='all'?false:s.length===1?card.k[0]!==s:card.k!==s)continue;
   if((shuffle||s==='due')&&used.has(card.g))continue;
   used.add(card.g);ids.push(card.id);
  }
  if(shuffle)for(let i=ids.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids
 }
 const runID=()=>scope+(mixed?'*':'');
 function start(ids){
  run={ids,index:0,input:'',outcome:'',missed:[],date:day()};
  history().runs[runID()]=run;
 }
 function choose(s,m){
  scope=s;mixed=m;
  run=history().runs[runID()];
  if(!run||!run.ids.every(id=>cards.has(id))||(scope==='due'&&run.date!==day()&&!run.input&&!run.outcome))start(pool(scope,mixed));
  // Refresh pending due cards without erasing a partial answer.
  if(scope==='due'&&!run.outcome&&!run.input){
   const pending=pool('due',false);
   const last=run.index>=run.ids.length;
   if(last&&pending.length)start(pool(scope,mixed));
   else if(!last){
    const keep=new Set(pending);
    for(const id of run.ids.slice(0,run.index))keep.delete(id);
    const rest=run.ids.slice(run.index).filter(id=>keep.delete(id));
    run.ids=run.ids.slice(0,run.index).concat(rest,[...keep]);
   }
  }
  history().settings={scope,mixed,from:key};
  render();save();
 }
 function countDue(){
  const n=pool('due',false).length;
  $('#akDue').textContent='Heute fällig ('+n+')';
  $('#akDue').title='Fällige Sätze üben';
 }
 function buttons(){
  decks.value=scope;sort.value=mixed?'mix':'ordered';
  countDue();
  $('#akDue').setAttribute('aria-pressed',String(scope==='due'));
 }
 function match(card,input){
  const compare=g=>Compare.analyze({part:'1',greet:[g,''],rows:[]},input);
  const c=compare(card.g);
  if(c.perfect)return {kind:'exact',c};
  if(card.first&&/^[a-zäöü]/u.test(card.g)&&compare(card.g[0].toLocaleUpperCase('de')+card.g.slice(1)).perfect)return {kind:'capital',c};
  for(const g of answers.get(card.f)){
   if(g!==card.g&&compare(g).perfect)return {kind:'variant',c}
  }
  return {kind:'miss',c}
 }
 function advanceReview(card,correct){
  const prev=reviewFor(card);
  if(correct&&prev?.due>day())return;
  // One promotion per calendar day. A corrected card returns tomorrow.
  const level=correct?Math.min(intervals.length-1,prev?.day===day()?Math.max(0,prev.level):(prev?.level??-1)+1):-1;
  history().reviews[card.g]={day:day(),level,due:day()+(correct?intervals[level]:0)};
 }
 function grade(reveal){
  const card=cards.get(run.ids[run.index]);
  if(!card||run.outcome||(!reveal&&!run.input.trim()))return;
  run.outcome=reveal?'shown':match(card,run.input).kind;
  const correct=['exact','capital','variant'].includes(run.outcome);
  if(!correct&&!run.missed.includes(card.id))run.missed.push(card.id);
  advanceReview(card,correct);
  save();render();$('#akNext').focus({preventScroll:true});
  $('#akNext').scrollIntoView({block:'nearest'});
 }
 function next(){
  if(!run.outcome)return;
  run.index++;run.input='';run.outcome='';
  save();render();
  $('#akInput')?.focus({preventScroll:true})
 }
 function feedback(card){
  const status=run.outcome;
  const note={exact:'Genau richtig',capital:'Richtig · nach der Anrede kleingeschrieben',variant:'Richtig in einem anderen Mustertext',shown:'Lösung angesehen',miss:'Abweichung vom Mustertext'}[status];
  const diff=status==='miss'?match(card,run.input).c.groups.map((g,i)=>
   (i&&(g.a[0]||g.b[0]).space?' ':'')+mark(g)).join(''):'';
  const review=reviewFor(card);
  return '<div id="akFeedback" role="status"><div class="akVerdict">'+note+'</div>'+
   (diff?'<div class="akDiff">'+diff+'</div>':'')+
   '<small>Vorlage · '+title(card.k)+'</small><p lang="de">'+esc(card.g)+'</p>'+
   '<div class="akNote">'+(review?.due>day()?'Wiederholung am '+Mastery.date(review.due):'Für die Wiederholung vorgemerkt')+'</div></div>'+
   '<div class="akRow"><button id="akAgain">'+icon('retry')+' Noch einmal</button><button id="akNext" class="primary">'+(run.index+1===run.ids.length?'Ergebnis':'Weiter')+icon('arrow')+'</button></div>'
 }
 function finish(){
  const total=run.ids.length;
  const bad=run.missed.filter(id=>due(cards.get(id)));
  const reviews=Object.values(history().reviews);
  const upcoming=reviews.filter(x=>x.due>day()).sort((a,b)=>a.due-b.due)[0];
  const another=order.includes(scope)?order[order.indexOf(scope)+1]:null;
  body.innerHTML='<div class="akDone"><div class="akBadge">'+icon('done')+'</div><h2>'+(total?'Runde geschafft':'Heute ist nichts fällig')+'</h2>'+
   (total?'<p>'+ (total-run.missed.length)+' von '+total+' ohne Hilfe richtig</p>':'')+
   (upcoming?'<p class="akNote">Nächster Termin · '+Mastery.date(upcoming.due)+'</p>':'')+
   '<div class="akChoices">'+(bad.length?'<button class="primary" id="akMistakes">Fehler üben · '+bad.length+'</button>':'')+
   (another?'<button class="secondary" id="akContinue">Weiter mit '+title(another)+'</button>':'')+
   (total?'<button class="secondary" id="akRepeat">Neue Runde</button>':'<button class="secondary" id="akHome">Zurück zu '+title(key)+'</button>')+
   '</div></div>';
  if($('#akMistakes'))$('#akMistakes').onclick=()=>{start(bad);save();render()};
  if($('#akContinue'))$('#akContinue').onclick=()=>choose(another,mixed);
  if($('#akRepeat'))$('#akRepeat').onclick=()=>{start(pool(scope,mixed));save();render()};
  if($('#akHome'))$('#akHome').onclick=()=>choose(key,false)
 }
 function render(){
  buttons();$('#akScroll').scrollTop=0;dialog.scrollTop=0;
  if(run.index>=run.ids.length){finish();return}
  const card=cards.get(run.ids[run.index]),task=lessons[card.k];
  const tested=!!run.outcome;
  const progress=(run.index+Number(tested))/run.ids.length;
  body.innerHTML='<div class="akRow akInfo"><span>'+title(card.k)+' · '+esc(task.de)+'</span><b>'+(run.index+1)+' / '+run.ids.length+'</b></div>'+
   '<div class="track"><div style="width:'+100*progress+'%"></div></div>'+
   '<div class="akQuestion"><small>FARSI &nbsp; → &nbsp; DEUTSCH</small><p dir="rtl" lang="fa">'+esc(card.f)+'</p></div>'+
   '<label for="akInput">Deine Übersetzung</label>'+
   '<textarea id="akInput" lang="de" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" maxlength="500" rows="2" placeholder="Schreib den Satz auf Deutsch …" '+(tested?'readonly':'')+'></textarea>'+
   (tested?feedback(card):
   '<div class="akKeys">'+[...'äöüßÄÖÜ'].map(c=>'<button data-letter="'+c+'">'+c+'</button>').join('')+'</div>'+
   '<div class="akRow"><button id="akShow">Lösung zeigen</button><button id="akCheck" class="primary">Prüfen '+icon('ok')+'</button></div>');
  const ed=$('#akInput');ed.value=run.input;
  if(tested){
   $('#akNext').onclick=next;
   $('#akAgain').onclick=()=>{
    if(!run.missed.includes(card.id))run.missed.push(card.id);
    advanceReview(card,false);
    run.input='';run.outcome='';save();render();$('#akInput').focus()
   };
   return;
  }
  $('#akCheck').disabled=!run.input.trim();
  ed.oninput=()=>{run.input=ed.value;$('#akCheck').disabled=!run.input.trim();save(true)};
  ed.onkeydown=e=>{
   if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!e.repeat)grade(false)}
  };
  $('#akCheck').onclick=()=>grade(false);
  $('#akShow').onclick=()=>grade(true);
  $$('#akBody [data-letter]').forEach(button=>{
   button.onmousedown=e=>e.preventDefault();
   button.onclick=()=>{
    if(ed.value.length>=ed.maxLength&&ed.selectionStart===ed.selectionEnd)return;
    ed.focus();ed.setRangeText(button.dataset.letter,ed.selectionStart,ed.selectionEnd,'end');ed.oninput()
   }
  })
 }
 decks.innerHTML='<option value="all">Alle Codes</option><option value="due">Wiederholung</option>'+
 ['1','2'].map(part=>'<optgroup label="Teil '+part+'"><option value="'+part+'">Teil '+part+' · Alle Codes</option>'+
 order.filter(k=>k[0]===part).map(k=>'<option value="'+k+'">'+title(k)+' · '+esc(lessons[k].de)+'</option>').join('')+'</optgroup>').join('');
 open.onclick=()=>{
  pause();
  const last=history().settings;
  const s=last?.from===key&&[...decks.options].some(o=>o.value===last.scope)?last.scope:key;
  choose(s,last?.from===key&&!!last.mixed);
  dialog.showModal();
  if(!matchMedia('(pointer:coarse)').matches&&!run.outcome)$('#akInput')?.focus({preventScroll:true})
 };
 decks.onchange=()=>choose(decks.value,mixed);
 sort.onchange=()=>choose(scope,sort.value==='mix');
 $('#akDue').onclick=()=>choose(scope==='due'?key:'due',mixed);
 $('#akClose').onclick=()=>dialog.close();
 dialog.onclose=()=>{if(status==='busy')save()};
 dialog.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()});
 $('#akHelp').onclick=()=>{
  const text=$('#akHint');text.hidden=!text.hidden;
  $('#akHelp').setAttribute('aria-expanded',String(!text.hidden))
 };
})();
