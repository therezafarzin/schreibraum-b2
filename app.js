'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',side:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16',right:'M9 6l6 6-6 6',shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',history:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17v.1',close:'M6 6l12 12M18 6 6 18',pen:'M4 20l1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19zM15 5l4 4M13 20h8',clock:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 9v4l3 2M10 1h4',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',ok:'M5 12l4 4L19 6',done:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z',arrow:'M3 12h17m-6-6 6 6-6 6',retry:'M3 4v6h6M3 10a9 9 0 1 1 2 8'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="'+paths[k]+'"/></svg>';
$$('[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i));
const order=Object.keys(lessons).sort();
let initial, blocked=false, loadedJSON=null;
try {
 {loadedJSON=localStorage.getItem('schreibraum-b2.v1');initial=JSON.parse(loadedJSON||'null')}
 if(initial && (!initial.drafts||!initial.history||typeof initial.current!=='string'))blocked=true;
} catch {blocked=true}
if(blocked)initial=null;
const state={current:'1101',drafts:{},history:{},...initial};

// Keep the old answers readable without grading them against a different text.
if(!state.edition){
 if(initial){
  state.previous={drafts:state.drafts,history:state.history,practice:state.practice||{}};
  state.drafts={};state.history={};state.practice={};
 }
 state.edition='b12';
}
let key=order.includes(state.current)?state.current:'1101',mode='write',attempt=null,comparison=null,tab='diff',timer=false,lastTick=Date.now(),filter='all',showFa=false,paused=false;
const d=()=>lessons[key],partKeys=()=>order.filter(k=>k[0]===key[0]),record=()=>state.history[key]||[];
const draft=()=>state.drafts[key]??={body:'',ms:0};
const time=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
let seq=0,pending=null,status=blocked?'failed':'saved';
function showStatus(){
 const el=$('#save');
 const warning=$('#akWarning');if(warning)warning.hidden=status!=='failed';
 if(el)el.innerHTML=status==='failed'?'Nicht gespeichert':status==='busy'?'Speichern …':draft().body?icon('ok')+' Lokal gespeichert':'';
 $('#error').hidden=status!=='failed';
 if(blocked)$('#error').textContent='Lokaler Speicher nicht verfügbar. Änderungen werden nicht gespeichert.';
}
window.saveReply=(number,ok)=>{
 if(number!==seq)return;
 status=ok?'saved':'failed';showStatus()
};
function save(delayed=false){
 clearTimeout(pending);
 if(blocked){showStatus();return}
 const number=++seq;status='busy';
 const send=()=>{
  try{
   state.current=key;
   const json=JSON.stringify(state);
   {
    if(localStorage.getItem('schreibraum-b2.v1')!==loadedJSON){
     $('#error').textContent='Anderer Tab aktiv. Kopiere deinen Text und lade die Seite neu.';
     throw Error('Stand wurde extern geändert');
    }
    localStorage.setItem('schreibraum-b2.v1',json);loadedJSON=json;window.saveReply(number,true)
   }
  }catch{window.saveReply(number,false)}
 };
 if(delayed){pending=setTimeout(send,170);showStatus()}else send()
}

const validName=n=>typeof n==='string'&&/^[\p{L}][\p{L}\p{M} .’'-]{0,59}$/u.test(n);
const myName=()=>validName(state.name)?state.name:Compare.signature;
const cleanName=n=>n.normalize('NFC').trim().replace(/\s+/gu,' ');
const supplied=new URLSearchParams(location.hash.slice(1)).get('name');
if(supplied!==null){
 history.replaceState(null,'',location.pathname+location.search);
 if(!state.name&&validName(cleanName(supplied))){state.name=cleanName(supplied);save()}
}
$('#nameBtn').onclick=()=>{
 modal('Unterschrift', `<form id="nameForm"><p>Dieser Name zählt in Teil 2 zum Mustertext. Frühere Abgaben behalten die damalige Unterschrift.</p>
 <label for="nameInput">Vor- und Nachname</label>
 <input id="nameInput" required maxlength="60" autocomplete="name" value="${esc(myName())}">
 <p class="muted">Nur in diesem Browser gespeichert.</p><button class="primary">Speichern</button></form>`);
 const input=$('#nameInput');input.select();
 input.oninput=()=>input.setCustomValidity('');
 $('#nameForm').onsubmit=e=>{
  e.preventDefault();
  const n=cleanName(input.value);
  if(!validName(n)){input.setCustomValidity('Bitte gib einen gültigen Namen ein.');input.reportValidity();return}
  state.name=n;save();$('#modal').close();if(narrow.matches)drawer(false)
 }
};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pause();
 else {refreshDay();lastTick=Date.now();timer=document.activeElement===$('#editor')}
});
const narrow=matchMedia('(max-width: 930px)');
function drawer(open){
 document.body.classList.toggle('drawer',narrow.matches&&open);
 document.body.classList.toggle('compact',!narrow.matches&&!open);
 $('main').inert=narrow.matches&&open;
 $('#side').setAttribute('aria-expanded',String(open));
 if(open){$('#list .on')?.scrollIntoView({block:'nearest'});if(narrow.matches)$('#dismiss').focus()}
 else if(narrow.matches)$('#side').focus({preventScroll:true});
}
narrow.addEventListener('change',()=>drawer(!narrow.matches));
$('#dismiss').onclick=$('#shade').onclick=()=>drawer(false);
$('#side').setAttribute('aria-expanded',String(!narrow.matches));
const masteryInfo=`<details class="rules"><summary>Wie wird der Lernstand geschätzt?</summary>
<p>Pro Aufgabe zählt der erste eigene Versuch mit mindestens 10 Wörtern pro Kalendertag. Beginne dafür mit einem leeren Text. Korrekturen und eingefügte Passagen ab 8 Wörtern werden nur verglichen. Alte Ergebnisse nutzen den ersten verfügbaren Versuch pro Tag, da frühere Versionen Kopien nicht erkannt haben.</p>
<p>Die letzten fünf Übungstage zählen mit den Gewichten 5, 4, 3, 2 und 1, vom neuesten zum ältesten. Nach einem Tag zählt der Schnitt zu 60 %, dann zu 75 %, 85 %, 95 % und ab fünf Tagen zu 100 %. Beispiel: Ein erster perfekter Text ergibt 60 % Lernstand.</p>
<p>Ab 85 % Worttreue in Folge wächst der Abstand auf 1, 3, 7, 10 und höchstens 14 Tage. Unter 85 % steht die Aufgabe morgen wieder an. Pro überfälligem Tag sinkt die Schätzung um 3 % ihres Werts. Die bisherigen Ergebnisse bleiben erhalten.</p></details>`;
const reasonLabel={
 counted:'Heute gewertet', short:'Unter 10 Wörtern · nur Textvergleich',
 edit:'Überarbeitung · nur Textvergleich', repeat:'Heute schon gewertet',
 paste:'Eingefügte Passage · nur Textvergleich'
};
let calendarDay=Mastery.day();
if(!state.practice||typeof state.practice!=='object')state.practice={};
for(const k of order){
 const history=state.history[k]||[];
 if(!Array.isArray(state.practice[k])){
  state.practice[k]=Mastery.migrate(history,Compare.count);
  // Avoid counting a corrected legacy draft as a new independent attempt.
  const s=state.drafts[k];
  if(s?.body && history.some(h=>h.body===s.body))s.edited=true;
 }
}
const estimate=k=>Mastery.estimate(state.practice[k],Mastery.day());
const percent=m=>m.value===null?'–':m.value+' %';
function when(m){
 if(!m.days)return 'Noch offen';
 if(m.remaining<0)return m.remaining===-1?'1 Tag überfällig':(-m.remaining)+' Tage überfällig';
 if(m.remaining===0)return 'Heute fällig';
 if(m.remaining===1)return 'Morgen';
 return Mastery.date(m.next);
}
function learningLine(k){
 const m=estimate(k);
 return m.days?'Lernstand '+percent(m)+' · Wiederholen: '+when(m):'Noch kein gewerteter Versuch';
}
function learningResult(){
 if(!$('#learningResult'))return;
 const m=estimate(key);
 $('#learningResult').innerHTML='<div><b>Lernstand '+percent(m)+'</b><small>'+m.days+' '+(m.days===1?'Übungstag':'Übungstage')+' berücksichtigt</small></div><div><b>'+(m.days?'Wiederholen · '+when(m):'Aus dem Gedächtnis schreiben')+'</b><small>'+(attempt.at===record()[0]?.at&&Mastery.day(attempt.at)===Mastery.day()?reasonLabel[attempt.reason]||'Aktuelle Schätzung':'Aktuelle Schätzung')+'</small></div><button id="openPlan">Übungsplan '+icon('right')+'</button>';
 $('#openPlan').onclick=openPlan;
}
function startFresh(k){
 const existing=state.drafts[k];
 if(existing?.body.trim()&&!state.history[k]?.some(a=>a.body===existing.body)){
  enter(k);$('#editor').focus();return;
 }
 state.drafts[k]={body:'',ms:0};enter(k);$('#editor').focus()
}
let planFilter='all';
function drawPlan(){
 const items=order.map(k=>({k,m:estimate(k)}));
 const due=items.filter(x=>x.m.due).length;
 const open=items.filter(x=>!x.m.days).length;
 items.sort((a,b)=>(a.m.next??Infinity)-(b.m.next??Infinity)||a.m.value-b.m.value||a.k.localeCompare(b.k));
 const results=items.filter(x=>planFilter==='all'||(planFilter==='due'&&x.m.due)||(planFilter==='new'&&!x.m.days)||(planFilter==='later'&&x.m.days&&!x.m.due));
 $('#planFilters').innerHTML=[['all','Alle',items.length],['due','Fällig',due],['later','Geplant',items.length-open-due],['new','Offen',open]].map(([k,t,n])=>'<button data-group="'+k+'" class="'+(planFilter===k?'on':'')+'">'+t+' · '+n+'</button>').join('');
 $('#planRows').innerHTML=results.map(({k,m})=>{
  const draftText=state.drafts[k]?.body;
  const resume=draftText?.trim()&&!state.history[k]?.some(a=>a.body===draftText);
  return '<button class="planRow '+(m.due?'due':'')+'" data-practice="'+k+'"><span><small>Teil '+k[0]+' · '+lessons[k].code+'</small>'+esc(lessons[k].de)+'</span><span class="meter"><b>'+percent(m)+'</b><span><i style="width:'+(m.value||0)+'%"></i></span></span><span>'+when(m)+'</span><span>'+(resume?'Fortsetzen':'Üben')+icon('right')+'</span></button>';
 }).join('')||'<p class="muted">Hier stehen gerade keine Aufgaben an.</p>';
 $$('[data-group]').forEach(b=>b.onclick=()=>{planFilter=b.dataset.group;drawPlan()});
 $$('[data-practice]').forEach(b=>b.onclick=()=>{$('#modal').close();startFresh(b.dataset.practice)});
 $('#planRows').scrollTop=0;
}
function openPlan(){
 planFilter='all';
 modal('Lernstand und Wiederholung','<div id="planner"><p class="muted">Die nächste Wiederholung steht zuerst. Auch ein sicherer Text kommt spätestens nach 14 Tagen wieder dran.</p><div id="planFilters" class="pills"></div><div class="planRow planHead"><span>Aufgabe</span><span>Lernstand</span><span>Wiederholen</span><span></span></div><div id="planRows"></div>'+masteryInfo+'</div>');
 drawPlan()
}
$('#plan').onclick=openPlan;
function refreshDay(){
 if(calendarDay===Mastery.day())return;
 calendarDay=Mastery.day();drawList();learningResult();
 if($('#modal').open&&$('#planner'))drawPlan()
}
window.addEventListener('focus',refreshDay);
setInterval(refreshDay,30000);

function drawList(scroll=false){
 const all=partKeys(),q=$('#query').value.toLowerCase().trim().replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776),filtered=all.filter(k=>[lessons[k].de,lessons[k].fa,lessons[k].code,lessons[k].code.replace(' ','')].join(' ').toLowerCase().includes(q));
 $('#one').className=key[0]==='1'?'on':'';$('#two').className=key[0]==='2'?'on':'';
 $('#listhead').innerHTML='Aufgaben · '+filtered.length+' <span>Lernstand</span>';
 const due=order.filter(k=>estimate(k).due).length;
 $('#dueCount').hidden=!due;$('#dueCount').textContent=due+' fällig';
 $('#list').innerHTML=filtered.map(k=>{
  const wip=state.drafts[k]?.body?.trim()&&state.drafts[k].body!==state.history[k]?.[0]?.body;
  const m=estimate(k);
  return '<button class="item '+(k===key?'on':'')+'" data-key="'+k+'" title="'+learningLine(k)+(wip?' · Entwurf':'')+'"><span class="code">'+lessons[k].code+'</span><span class="topic">'+esc(lessons[k].de)+(wip?'<i class="dot"></i>':'')+'</span><em class="value '+(m.due?'due':'')+'">'+percent(m)+(m.due?'<small>fällig</small>':'')+'</em></button>' 
 }).join('')||'<p style="padding:10px">Keine passenden Aufgaben</p>';
 const n=all.filter(k=>state.history[k]?.length).length;
 $('#progress').innerHTML='<div class="between"><span>Teil '+key[0]+' geübt</span><b>'+n+' / '+all.length+'</b></div><div class="track"><div style="width:'+n/all.length*100+'%"></div></div>';
 if(scroll)$('#list .on')?.scrollIntoView({block:'nearest'});
}
function tick(){
 let now=Date.now();if(timer&&mode==='write'&&!paused&&now-lastTick<4000){draft().ms+=Math.max(0,now-lastTick);if($('#clock'))$('#clock').textContent=time(draft().ms)}lastTick=now
}
setInterval(tick,500);setInterval(()=>{if(timer&&!paused)save()},10000);
function pause(){const running=timer;tick();timer=false;if(running||status!=='saved')save()}
window.addEventListener('blur',pause);window.addEventListener('pagehide',pause);
window.addEventListener('focus',()=>{lastTick=Date.now();timer=document.activeElement===$('#editor')});
function modal(title,body){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modal').showModal()}
$('#close').onclick=()=>$('#modal').close();
$('#help').onclick=()=>modal('So wird verglichen',`
<p><b>Schreibe aus dem Gedächtnis.</b> Verglichen wird mit den neuen Mustertexten auf Niveau B1.2, einschließlich Anrede und Grußformel. Schreibe in Teil 2 „Mit freundlichen Grüßen“ ohne Komma auf eine eigene Zeile und deinen Namen in die nächste. Der Wortzähler und der Vergleich berücksichtigen auch die Unterschrift „${esc(myName())}“.</p>
<p><b>Worttreue</b> ist der Anteil exakt passender Wörter an allen Wörtern der Vorlage plus zusätzlichen Wörtern. Vertauschte Wörter zählen als Abweichung. Satzzeichen werden separat angezeigt. Leerzeichen, Zeilenumbrüche und typografische Varianten der Anführungszeichen ändern die Prozentzahl nicht.</p>
<p>Eine andere Formulierung kann korrekt sein. Die App vergleicht den Wortlaut und vergibt keine Prüfungsnote. Die Zuordnung zu den Aufgabenpunkten folgt der Vorlage.</p>
<p><b>Bedienung</b> · ⌘ F sucht einen Code, ⌘ ↩ prüft den Text. Die Uhr läuft beim Schreiben im Textfeld. Deine Entwürfe und die letzten 20 Abgaben pro Aufgabe bleiben nur in diesem Browser. Beim Löschen der Websitedaten gehen sie verloren.</p>
${masteryInfo}`);
function enter(k){
 if(!order.includes(k))return;
 tick();timer=false;key=k;$('#query').value='';
 write();drawList(true);save()
}
function crumb(){
 $('#crumb').innerHTML='Teil '+key[0]+icon('right')+'<span class="kind">'+(key[0]==='1'?'Forumsbeitrag':'Nachricht')+icon('right')+'</span>'+'<b>Code '+d().code+'</b>';
}
$('#list').onclick=e=>{let k=e.target.closest('button')?.dataset.key;if(k){enter(k);if(narrow.matches)drawer(false)}};
$('#query').oninput=()=>drawList();$('#query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.metaKey&&!e.ctrlKey)$('#list button')?.click()};
$('#one').onclick=()=>{if(key[0]!=='1')enter('1'+key.slice(1,4))};
$('#two').onclick=()=>{if(key[0]!=='2')enter('2'+key.slice(1,4))};
$('#side').onclick=()=>{if(document.body.classList.contains('focus'))$('#expand').click();else drawer(narrow.matches||document.body.classList.contains('compact'))};
$('#random').onclick=()=>{let arr=partKeys().filter(k=>k!==key);enter(arr[Math.floor(Math.random()*arr.length)])};
function update(){
 const s=draft().body,n=Compare.count(s),target=key[0]==='1'?150:100;
 $('#words').innerHTML='<strong>'+n+(n===1?' Wort':' Wörter')+'</strong> &nbsp;·&nbsp; Ziel '+target+'<div class="track"><div style="width:'+Math.min(100,n/target*100)+'%"></div></div>';
 $('#submit').disabled=!n;
 $('#fresh').hidden=!s||!record().some(r=>r.body===s);
 showStatus();
}
// Browse model texts separately from the active draft, history and scoring.
paths.book='M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14';
const reader=$('#reader'),readBody=$('#readBody');
let readingIndex=0,readBilingual=true;
function readLanguage(both){
 const top=readBody.getBoundingClientRect().top;
 const anchor=[...readBody.children].find(el=>el.getBoundingClientRect().bottom>top+1);
 const offset=anchor?anchor.getBoundingClientRect().top-top:0;
 readBilingual=both;
 $('#readBoth').setAttribute('aria-pressed',String(both));
 $('#readDe').setAttribute('aria-pressed',String(!both));
 $$('#readBody [lang="fa"]').forEach(el=>el.hidden=!both);
 if(anchor){
  const pos=anchor.getBoundingClientRect();
  readBody.scrollTop+=pos.top-top-Math.max(offset,Math.min(0,40-pos.height));
 }
}
function readPage(i){
 if(i<0||i>=order.length)return;
 readingIndex=i;
 const task=lessons[order[i]];
 $('#readCode').textContent='Teil '+task.part+'  ·  Code '+task.code+'  /  B1.2';
 $('#readTitle').textContent=task.de;
 $('#readPrev').disabled=i===0;
 $('#readNext').disabled=i===order.length-1;
 const pairs=Compare.parts(task,myName());
 readBody.innerHTML=pairs.map(([label,de,fa])=>
  '<section class="readPair"><p lang="de">'+esc(de)+'</p><p lang="fa" dir="rtl"'+(readBilingual?'':' hidden')+'>'+esc(fa)+'</p></section>'
 ).join('');
 readBody.scrollTop=0;
}
function openReader(){
 pause();
 readPage(order.indexOf(key));
 reader.showModal();
 readBody.scrollTop=0;
}
$('#readBoth').onclick=()=>readLanguage(true);
$('#readDe').onclick=()=>readLanguage(false);
$('#readPrev').onclick=()=>readPage(readingIndex-1);
$('#readNext').onclick=()=>readPage(readingIndex+1);
$('#readClose').onclick=()=>reader.close();
$('#readWrite').onclick=()=>{
 const selected=order[readingIndex];
 reader.close();
 if(key!==selected)enter(selected);
 $('#editor').focus()
};
reader.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();readPage(readingIndex+(e.key==='ArrowRight'?1:-1))
 }
});

function write(){
 mode='write';timer=false;paused=false;document.body.classList.remove('focus');crumb();
 let a=d(),s=draft();
 $('#stage').innerHTML=`<div class="page">
 <div class="prompt"><div><div class="eyebrow">B1.2 · ${a.part==='1'?'Forumsbeitrag':'Nachricht'} &nbsp;·&nbsp; ${a.code}</div>
 <h1>${esc(a.de)}</h1>${a.s?'<p>'+esc(a.s)+'</p>':''}
 <ul class="tasks">${a.q.map((t,i)=>'<li><span>'+(i+1)+'</span><div>'+esc(t)+'</div></li>').join('')}</ul></div>
 <div class="photo"><img alt="" src="${key.slice(0,4)}.jpg"></div></div>
 <div class="paper"><div class="meta"><div class="flex">${icon('pen')}<b>Dein Text</b><button type="button" id="readText" aria-haspopup="dialog" aria-controls="reader">${icon('book')}Mustertext lesen</button><small id="save" class="flex"></small></div><div class="flex">
 <button class="timer" title="Schreibzeit anhalten oder fortsetzen" id="pause">${icon('clock')} <span id="clock">${time(s.ms)}</span><i id="picon">${icon('pause')}</i></button>
 <button id="expand" title="Fokusmodus">${icon('expand')}</button></div></div>
 <textarea id="editor" aria-label="Dein Text" lang="de" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="16000" placeholder="Schreibe hier ${a.part==='1'?'deinen Forumsbeitrag':'deine Nachricht'} …"></textarea>
 <div class="tools between"><div class="flex">${[...'äöüßÄÖÜ'].map(c=>'<button data-c="'+c+'">'+c+'</button>').join('')}</div></div></div>
 <div class="actions"><div id="words" class="count"></div><button id="fresh" class="fresh" hidden>Neu schreiben</button><button id="submit" class="primary">Text prüfen <kbd>⌘ ↩</kbd></button></div></div>`;
 $('#stage').scrollTop=0;
 $('#readText').onclick=openReader;
 const editor=$('#editor');editor.value=s.body;editor.readOnly=false;
 editor.onfocus=()=>{timer=true;lastTick=Date.now();revealEditor()};editor.onblur=pause;
 const dirty=()=>!!s.body.trim()&&s.body!==record()[0]?.body;
 function flagPaste(e){
  const str=(e.clipboardData||e.dataTransfer)?.getData('text/plain')||'';
  if(Compare.count(str)>=8)s.pasted=true
 }
 editor.addEventListener('paste',flagPaste);editor.addEventListener('drop',flagPaste);
 editor.oninput=()=>{
  let prev=dirty();s.body=editor.value;
  if(!s.body.trim()){delete s.edited;delete s.pasted}
  save(true);update();
  if(prev!==dirty())drawList()
 };
 $('#pause').onclick=()=>{tick();paused=!paused;$('#picon').innerHTML=icon(paused?'play':'pause');editor.focus()};
 $('#expand').onclick=()=>{let focus=document.body.classList.toggle('focus');$('#stage').scrollTop=0;$('#expand').innerHTML=icon(focus?'shrink':'expand');editor.focus()};
 $$('[data-c]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>{
  editor.focus();let before=editor.value;
  if(before.length>=editor.maxLength&&editor.selectionStart===editor.selectionEnd)return;
  if(!document.execCommand('insertText',false,b.dataset.c)&&editor.value===before)editor.setRangeText(b.dataset.c,editor.selectionStart,editor.selectionEnd,'end');
  if(editor.value!==s.body)editor.oninput()
 }});
 $('#fresh').onclick=()=>startFresh(key);$('#submit').onclick=submit;update();
}
function submit(){
 if(mode!=='write'||$('#submit').disabled)return;
 pause();let item={...draft(),at:Date.now(),name:myName()};
 try{comparison=Compare.analyze(d(),item.body,item.name)}catch(e){modal('Text prüfen','<p>'+esc(e.message)+'</p>');return}
 item.score=comparison.score;item.signedVersion=true;item.scoring=2;item.modelRevision=2;
 item.reason=Mastery.reason(state.practice[key],item,comparison.actual);
 if(item.reason==='counted')Mastery.add(state.practice[key],item.at,item.score);
 draft().edited=true;
 if(item.reason==='counted'||record()[0]?.modelRevision!==item.modelRevision||record()[0]?.body!==item.body||record()[0]?.ms!==item.ms)state.history[key]=[item,...record()].slice(0,20);
 save();drawList();review(item,comparison);
}
const fmt=at=>new Date(at).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});
// A saved attempt must keep the ending it was scored against.
function modelForAttempt(a){
 const model=d();
 if(a.modelRevision>=2)return model;
 const rows=model.rows.slice();
 const [point,de,fa]=rows.at(-1);
 const [sentence,translation]=model.part==='1'
  ? ['Was ist euch bei diesem Thema besonders wichtig?','در این موضوع چه چیزی برایتان اهمیت ویژه‌ای دارد؟']
  : ['Bei Fragen können Sie mir gerne schreiben.','اگر سؤالی داشتید، می‌توانید به من پیام بدهید.'];
 rows[rows.length-1]=[point,de.replace(sentence+' ',''),fa.replace(translation+' ','')];
 return {...model,rows};
}
function previousAttempts(){
 const a=state.previous;
 if(!a)return '';
 const draftText=a.drafts[key]?.body||'',entries=a.history[key]||[];
 const scores=a.practice[key]||[];
 if(!entries.length&&!draftText.trim()&&!scores.length)return '';
 const oldValue=Mastery.estimate(scores);
 const item=(title,body)=>'<details><summary>'+title+'</summary><div class="raw">'+esc(body)+'</div></details>';
 const list=entries.map(e=>item(fmt(e.at)+' · '+esc(e.score)+' %',e.body)).join('');
 return '<details class="archive"><summary>Frühere Texte · Archiv</summary>'+
 '<p class="muted">Diese Versuche gehören zur früheren Vorlage. Der Lernstand für B1.2 wird separat berechnet.</p>'+
 (oldValue.days?'<p>Früherer Lernstand · '+percent(oldValue)+'</p>':'')+
 (draftText.trim()&&draftText!==entries[0]?.body?item('Früherer Entwurf',draftText):'')+list+'</details>';
}
$('#history').onclick=()=>{
 modal('Verlauf · Teil '+key[0]+' / '+d().code,'<p class="muted">'+learningLine(key)+'</p>'+(record().length?record().map((a,i)=>'<button class="attempt" data-a="'+i+'"><span>'+fmt(a.at)+'<small class="recordNote">'+(a.reason==="counted"?"Gewertet":a.reason?"Nur Textvergleich":"Frühere Abgabe")+'</small></span><span>'+Compare.count(a.body)+' Wörter</span><b>'+(a.scoring===2?a.score:Compare.analyze(modelForAttempt(a),a.body,a.name).score)+' %</b>'+icon('right')+'</button>').join(''):'<p>Für diese Aufgabe hast du noch keinen Text geprüft.</p>')+previousAttempts());
 $$('[data-a]').forEach(b=>b.onclick=()=>{let a=record()[+b.dataset.a];$('#modal').close();review(a,Compare.analyze(modelForAttempt(a),a.body,a.name))})
};
const names={spacing:'Getrennt- und Zusammenschreibung',missing:'Fehlt',extra:'Zusätzlich',case:'Groß- und Kleinschreibung',near:'Ähnliche Schreibweise',umlaut:'Umlaut oder ß',replace:'Andere Wortwahl',swap:'Reihenfolge',punct:'Satzzeichen',moved:'Hier eingefügt',target:'Hier erwartet'};
const category=k=>['spacing','case','near','umlaut','replace'].includes(k)?'changed':['moved','target'].includes(k)?'swap':k;
const labels={missing:'Fehlend',changed:'Abweichend',extra:'Zusätzlich',swap:'Versetzt',punct:'Satzzeichen'};
function joined(arr){return esc(arr.map((t,i)=>(i&&t.space?' ':'')+t.raw).join(''))}
function mark(g){
 if(g.k==='ok')return joined(g.a);
 let before=g.b.length?'<span class="mark '+(g.k==='punct'?'punct wrong':'wrong')+'">'+joined(g.b)+'</span>':'';
 let after=g.a.length?'<span class="mark '+category(g.k)+'">'+joined(g.a)+'</span>':'';
 return '<span title="'+names[g.k]+'">'+before+(before&&after?' → ':'')+after+'</span>'
}
function review(a,c){
 mode='result';timer=false;attempt=a;comparison=c;tab='diff';filter='all';showFa=false;
 document.body.classList.remove('focus');crumb();
 let s=c.stats,old=record()[0]!==a&&a.at!==record()[0]?.at;
 $('#stage').innerHTML=`<div class="page review"><div><div class="eyebrow">${!a.modelRevision?'Verlauf · Frühere Vorlage':old?'Verlauf':'Auswertung'} · ${fmt(a.at)} · ${time(a.ms)} min</div><h1 style="margin-bottom:0">${esc(d().de)}</h1></div>
 <div class="result"><div class="ring" style="--score:${c.score}%"><strong>${c.score}%</strong></div>
 <div><h2>${c.perfect?'Genau wie die Vorlage!':'Worttreue zur Vorlage'}</h2><p class="muted">${s.correct} von ${c.total} Wörtern stimmen überein. Zusätze senken die Worttreue. Keine Prüfungsnote.</p>
 <div class="stats">${Object.entries(labels).map(([k,l])=>'<span class="'+(s[k]?k:'')+'"><b>'+s[k]+'</b>'+l+'</span>').join('')}</div>
 </div></div>
 ${c.needsSignature?'<div class="signwarning" role="status"><b>Unterschrift prüfen</b><span>Beende die Nachricht mit „Mit freundlichen Grüßen“ ohne Komma. Schreibe <strong>'+esc(a.name||myName())+'</strong> allein in die nächste Zeile.</span></div>':''}
 <div id="learningResult"></div>
 <div class="tabs">${Object.entries({diff:'Vergleich',issues:'Abweichungen',mine:'Dein Text',sample:'Mustertext'}).map(([k,v])=>'<button data-tab="'+k+'">'+v+'</button>').join('')}</div>
 <div id="detail" class="textbox"></div>
 <div class="actions"><button id="edit" class="secondary">${icon('pen')} ${a.body===draft().body?'Weiterbearbeiten':'Zum Entwurf'}</button>
 <div class="flex"><button id="retry" class="secondary">${icon('retry')} Neu schreiben</button>
 <button id="next" class="primary">Nächste Aufgabe ${icon('arrow')}</button></div></div></div>`;
 learningResult();$('#stage').scrollTop=0;
 $('#edit').onclick=()=>{write();let ed=$('#editor');ed.focus();if(c.needsSignature&&a.body===ed.value){ed.setSelectionRange(ed.value.length,ed.value.length);ed.scrollTop=ed.scrollHeight}};
 $('#retry').onclick=()=>{
  function reset(){state.drafts[key]={body:'',ms:0};save();drawList();write();$('#editor').focus()}
  if(draft().body&&!record().some(r=>r.body===draft().body)){
   modal('Entwurf ersetzen?','<p>Der aktuelle Entwurf wurde noch nicht geprüft. Beim Neustart geht er verloren. Deine früheren Abgaben bleiben im Verlauf.</p><button id="yes" class="primary">Entwurf ersetzen</button>');
   $('#yes').onclick=()=>{$('#modal').close();reset()}
  }else reset()
 };
 $('#next').onclick=()=>enter(order[(order.indexOf(key)+1)%order.length]);
 $$('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;detail()});detail()
}
function detail(){
 const c=comparison,groups=c.groups,wrap=$('#detail');
 $$('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 const para=(title,body)=>'<div class="para"><small>'+title+'</small><div>'+body+'</div></div>';
 if(tab==='mine')wrap.innerHTML='<div class="raw">'+esc(attempt.body)+'</div>';
 if(tab==='sample'){
  wrap.innerHTML='<div class="between"><b>B1.2 · Code '+d().code+'</b><button id="fa" class="secondary">Übersetzung '+(showFa?'ausblenden':'zeigen')+'</button></div>'+c.sections.map(([t,g,f])=>para(t,esc(g)+(showFa?'<div class="translation" lang="fa">'+esc(f)+'</div>':''))).join('');
  $('#fa').onclick=()=>{showFa=!showFa;detail()}
 }
 if(tab==='diff'){
  wrap.innerHTML=(c.perfect?'':'<div class="summary muted"><span class="mark extra">Deine Eingabe</span><span class="mark changed">Vorlage</span><span class="mark missing">Fehlende Wörter</span><span class="mark punct">Satzzeichen</span></div>')+
   c.sections.map(([t],i)=>para(t,groups.filter(g=>g.part===i).map((g,j)=>(j&&(g.a[0]||g.b[0]).space?' ':'')+mark(g)).join(''))).join('')+
   '<p class="muted">Die Absätze folgen dem Mustertext. Andere Formulierungen können richtig sein.</p>';
 }
 if(tab==='issues'){
  const errors=groups.filter(g=>g.k!=='ok'),sel=errors.filter(g=>filter==='all'||category(g.k)===filter);
  wrap.innerHTML=errors.length?'<div class="pills">'+Object.entries({all:'Alle',...labels}).filter(([k])=>k==='all'||errors.some(g=>category(g.k)===k)).map(([k,v])=>'<button class="'+(filter===k?'on':'')+'" data-type="'+k+'">'+v+'</button>').join('')+'</div>'+sel.map(g=>{
   const idx=groups.indexOf(g),prev=[],after=[];
   for(let j=idx-1;j>=0&&prev.length<4;j--)prev.unshift(...groups[j].a.slice(prev.length-4));
   for(let j=idx+1;j<groups.length&&after.length<4;j++)after.push(...groups[j].a.slice(0,4-after.length));
   return '<div class="issue"><div class="muted"><b>'+names[g.k]+'</b> · '+c.sections[g.part][0]+(g.other!=null?' ↔ '+c.sections[g.other][0]:'')+'</div><p>'+joined(prev)+' '+mark(g)+' '+joined(after)+'</p></div>'
  }).join(''):c.needsSignature?'Prüfe die letzten beiden Zeilen deiner Nachricht.':'Keine Abweichungen gefunden.';
  $$('[data-type]').forEach(b=>b.onclick=()=>{filter=b.dataset.type;detail()})
 }
}
document.addEventListener('keydown',e=>{
 if($('#ankiPanel').open||reader.open||$('#modal').open||e.isComposing)return;
 if(e.key==='Escape'&&document.body.classList.contains('drawer')){drawer(false);return}
 if(e.key==='Escape'&&document.body.classList.contains('focus'))$('#expand')?.click();
 if(e.metaKey||e.ctrlKey){
  if(e.key==='Enter'&&e.target===$('#editor')&&!e.isComposing){e.preventDefault();submit()}
  if(e.key.toLowerCase()==='f'){e.preventDefault();document.body.classList.remove('focus','compact');if($('#expand'))$('#expand').innerHTML=icon('expand');drawer(true);$('#query').focus();$('#query').select()}
 }
});
write();drawList(true);

// Let the writing surface follow the usable viewport above the mobile keyboard.
function revealEditor(){
 if(!narrow.matches||document.activeElement!==$('#editor'))return;
 const paper=$('.paper'),stage=$('#stage');
 if(!paper)return;
 const room=stage.clientHeight-paper.offsetHeight;
 if(room>0 && paper.getBoundingClientRect().bottom<=stage.getBoundingClientRect().bottom)return;
 stage.scrollTop+=paper.getBoundingClientRect().top-stage.getBoundingClientRect().top-6;
}
function fitScreen(){
 const h=visualViewport.height;
 if(visualViewport.scale!==1)return;
 document.documentElement.style.setProperty('--visible',h+'px');
 requestAnimationFrame(revealEditor)
}
if(window.visualViewport){visualViewport.addEventListener('resize',fitScreen);fitScreen()}
if(!/Mac|iPhone|iPad/.test(navigator.platform)){
 document.querySelectorAll('kbd').forEach(el=>el.textContent=el.textContent.replace('⌘','Ctrl'));
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
