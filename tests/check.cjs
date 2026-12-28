const C=require('../compare.js'), D=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../lessons.js'),'utf8').replace(/^const lessons=/,'')), assert=require('node:assert')
let issues=[],num=0;
for(let [k,d] of Object.entries(D)){
 const t=C.text(d),a=x=>{num++;return C.analyze(d,x)};
 assert(a(t).perfect)
 const [closing,translated,delta]=d.part==='1'
  ? ['Was ist euch bei diesem Thema besonders wichtig?','در این موضوع چه چیزی برایتان اهمیت ویژه‌ای دارد؟',8] : ['Bei Fragen können Sie mir gerne schreiben.','اگر سؤالی داشتید، می‌توانید به من پیام بدهید.',7];
 assert.equal(t.split(closing).length,2);
 assert.equal(d.rows.at(-1)[2].split(translated).length,2);
 assert.equal(C.count(d.rows.map(row=>row[1]).join(' ')),d.wc);
 const omitted=a(t.replace(closing+' ',''));
 assert.equal(omitted.stats.missing,delta);
 assert(omitted.score<100);
 assert(a(t.normalize('NFD').replace(/ /g,'   ')).perfect);
 if(d.sign[0]){
  const bare=t.slice(0,-1-C.signature.length);
  assert(t.endsWith('Mit freundlichen Grüßen\nMax Mustermann'));
  assert(a(bare).stats.missing===2&&a(bare).needsSignature);
  for(let tail of ['\n[Name]','\nMax','\nmax mustermann','\nMax Mustermannn','\nMustermann Max',' Max Mustermann']){
   const bad=a(bare+tail);assert(!bad.perfect&&bad.needsSignature)
  }
  assert(a(bare+'\n  Max  Mustermann  \n').perfect)
  assert(!a(t.replace('Grüßen','Grussen')).perfect)
 }else{
  assert(!t.includes('Max Mustermann')&&!a(t).needsSignature)
 }
 for(let r of C.parts(d)){
  let b=a(t.replace(r[1],'')),n=C.count(r[1]);
  if(b.stats.missing!==n||b.stats.correct!==b.total-n||b.stats.punct||b.groups.some(g=>g.k==='missing'&&b.sections[g.part][1]!=r[1]))issues.push([k,r[0],n,b.stats]);
 }
 let b=a(t.replace(' ', ' wirklich ')); assert.equal(b.stats.extra,1);assert.equal(b.stats.correct,b.total)
}
console.log(num,issues.length,issues.slice(0,4))
assert.equal(issues.length,0);
const d=D[1101],ref=C.text(d),q=s=>C.analyze(d,s);
for(let [x,y,kind] of [['ihr morgens','morgens ihr','swap'],['Arbeit','arbeit','case'],['für','fur','umlaut'],['für','fuer','umlaut'],['wie kommt','wie komt','near'],['wie kommt','wiekommt','spacing'],['Parkplatz','Park platz','spacing'],['Arbeit?','Arbeit','punct'],['das Auto','das Auto Auto','extra'],['kurze Wege','Wege','missing']]){
 const result=q(ref.replace(x,y));assert.deepEqual(result.groups.filter(g=>g.k!=='ok').map(g=>g.k),[kind],x)
}
let moved=q(ref.replace(d.rows[2][1],'')+' '+d.rows[2][1]);assert.equal(moved.stats.swap,C.count(d.rows[2][1]))
assert.equal(moved.stats.missing,0);assert.equal(moved.stats.extra,0)
assert.equal(q('Hallo zusammen,').stats.correct,2)
assert.equal(q(ref.replace('wie kommt ihr morgens zur Arbeit?','')).stats.missing,6)
assert.equal(q(ref.replace('Arbeit?','Arbeit')).score,100)
console.log('Additional cases OK')
const small=(src,dst)=>C.analyze({part:'1',greet:[src],rows:[]},dst);
for(const [x,y,n] of [['A B C D E','A D B C E',1],['Das ist gut. Das ist schlecht.','Das ist schlecht. Das ist gut.',2]]){
 const z=small(x,y);assert.equal(z.stats.swap,n);assert.equal(z.stats.missing+z.stats.extra+z.stats.changed,0)
}
assert(!C.signed('Max Mustermann'))
assert(!C.signed('Mit freundlichen Grüßen,\nMax Mustermann'))
assert(C.signed('Mit  freundlichen Grüßen\r\n\r\nMax  Mustermann '))
assert(!C.signed('Mit freundlichen Grüßen\nFreundliche Grüße\nMax Mustermann'))
assert.throws(()=>small('x','foo '.repeat(3001)),/lang/)
assert.equal(Object.keys(D).length,68)
for(const [id,d] of Object.entries(D)){
 assert.equal(d.part,id[0]);assert(d.s.length&&d.q.length>=4)
 assert(require('node:fs').existsSync(require('node:path').join(__dirname,'../'+id.slice(0,4)+'.jpg')))
 assert.deepStrictEqual(d.rows.flatMap(r=>r[0].match(/[1-6]/g)||[]).sort(),d.q.map((_,i)=>String(i+1)))
}
let seed=21;const rand=n=>((seed=(seed*1664525+1013904223)>>>0)%n);
const alphabet=['ich','Auto','Tag','Öl','die','am','11','sehr','am','und','nicht','denn','Büro','?','.',',','!'];
const randomSentence=()=>Array.from({length:rand(24)+1},()=>alphabet[rand(alphabet.length)]).join(' ')
for(let i=0;i<3000;i++){
 const x=randomSentence(),y=randomSentence(),r=small(x,y)
 for(const [side,t] of [['a',x],['b',y]])assert.deepEqual(r.groups.flatMap(g=>g[side].map(v=>v.raw)),t.split(' '))
 assert(r.score>=0&&r.score<=100)
 assert(Object.values(r.stats).every(n=>n>=0))
 assert.equal(r.stats.correct+r.stats.missing+r.stats.changed+r.stats.swap,r.total)
}
console.log('Catalog and 3000 alignment invariants OK')
