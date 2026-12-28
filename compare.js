'use strict';
// Each token retains the whitespace immediately before it and the section in the reference.
const Compare=(()=>{
 const words=/[\p{L}\p{M}\p{N}]+(?:[-'’][\p{L}\p{M}\p{N}]+)*|[^\s]/gu;
 function tokens(text,part=0){
  text=text.normalize('NFC').replace(/[\u200B\u00AD\uFEFF]/g,'').replace(/[‐‑]/g,'-');
  let a=[],pos=0;
  for(let m of text.matchAll(words)){
   const raw=m[0],value=raw.replace(/[„“”«»]/g,'"').replace(/[‘’‚]/g,"'").replace(/[—–]/g,'–');
   const low=value.toLocaleLowerCase('de');
   a.push({raw,value,low,flat:low.replace(/ß/g,'ss').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u'),
    word:/[\p{L}\p{N}]/u.test(raw),part,space:text.slice(pos,m.index)});
   pos=m.index+raw.length
  }
  return a
 }
 const count=t=>tokens(t).filter(x=>x.word).length;
 const signature='Max Mustermann';
 function parts(d,name=signature){return [['Anrede',...d.greet],...d.rows.map(([n,de,fa],i)=>[n==='0'?(i===0?'Einleitung':i===d.rows.length-1?'Schluss':'Beispiel'):(n.includes(',')?'Punkte ':'Punkt ')+n,de,fa]),...(d.part==='2'?[['Grußformel',...d.sign],['Unterschrift',name,'نام و نام خانوادگی']]:[])]}
 function text(d,name){return parts(d,name).map(([label,g],i)=>(i===0?'':label==='Unterschrift'?'\n':'\n\n')+g).join('')}
 function signed(t,name=signature){
  const last=t.normalize('NFC').trimEnd().split(/[\r\n\u2028\u2029]/u).map(line=>line.trim().replace(/\s+/gu,' ')).filter(Boolean);
  return last.at(-1)===name && last.at(-2)==='Mit freundlichen Grüßen'
 }
 // Bounded Damerau-Levenshtein, including single letter swaps.
 function close(a,b){
  const n=a.length,m=b.length,k=Math.min(3,Math.max(1,Math.floor(Math.max(n,m)/4)));
  if(Math.abs(n-m)>k||Math.max(n,m)>54||Math.max(n,m)<3)return false;
  let older,prev=Array.from({length:m+1},(_,i)=>i);
  for(let i=1;i<=n;i++){
   let row=[i],min=i;
   for(let j=1;j<=m;j++){
    let v=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,older[j-2]+1);
    row.push(v);min=Math.min(min,v)
   }
   if(min>k)return false;
   older=prev;prev=row
  }
  return prev[m]<=k
 }
 function kind(a,b){
  if(a.value===b.value)return 'ok';
  if(a.word!==b.word)return 'incompatible';
  if(!a.word)return 'punct';
  if(a.low===b.low)return 'case';
  if(a.flat===b.flat||a.low.replace(/ä/g,'ae').replace(/ü/g,'ue').replace(/ö/g,'oe').replace(/ß/g,'ss')===b.low.replace(/ä/g,'ae').replace(/ü/g,'ue').replace(/ö/g,'oe').replace(/ß/g,'ss'))return 'umlaut';
  return close(a.low,b.low)?'near':'replace'
 }
 const weights={ok:0,incompatible:1e6,punct:22,case:16,umlaut:28,near:57,replace:142};
 // Global alignment with separate gap states. One long omission should not scatter through the text.
 function align(A,B){
  const n=A.length,m=B.length,stride=m+1,size=(n+1)*stride;
  const best=new Int32Array(size),del=new Int32Array(size).fill(1e7),add=new Int32Array(size).fill(1e7);
  const op=new Uint8Array(size),cont=new Uint8Array(size);
  const cache=new Map();
  for(let i=0;i<=n;i++){
   let a=A[i-1];
   for(let j=0;j<=m;j++){
    if(i+j===0)continue;
    let b=B[j-1],s=i*stride+j,cost=1e8,choice=0;
    if(i&&j){
     let w=0;
     if(a.value!==b.value){
      const key=a.value+'\0'+b.value;
      w=cache.get(key);
      if(w===undefined){w=weights[kind(a,b)];if(cache.size<40000)cache.set(key,w)}
     }
     cost=best[s-stride-1]+w;
     if(i>1&&j>1&&a.word&&b.word&&A[i-2].part===a.part&&A[i-2].value===b.value&&a.value===B[j-2].value&&best[s-2*stride-2]+78<cost){choice=3;cost=best[s-2*stride-2]+78}
    }
    if(i){
     const u=s-stride,open=best[u]+42;
     const extend=del[u]+(i>1&&a.part!==A[i-2].part?3:0);if(extend<open)cont[s]|=1;
     del[s]=Math.min(open,extend)+(a.word?100:23);
     if(del[s]<=cost){choice=1;cost=del[s]}
    }
    if(j){
     const l=s-1,open=best[l]+42;
     if(add[l]<open)cont[s]|=2;
     add[s]=Math.min(open,add[l])+(b.word?100:23);
     if(add[s]<=cost){choice=2;cost=add[s]}
    }
    best[s]=cost;op[s]=choice
   }
  }
  let out=[],forced=0;
  for(let i=n,j=m;i||j;){
   let s=i*stride+j,type=forced||op[s];forced=0;
   let a=[],b=[],k;
   if(type===0){a=[A[--i]];b=[B[--j]];k=kind(a[0],b[0])}
   if(type===1){a=[A[--i]];k=a[0].word?'missing':'punct';forced=cont[s]&1}
   if(type===2){b=[B[--j]];k=b[0].word?'extra':'punct';forced=cont[s]&2}
   if(type===3){a=A.slice(i-2,i);b=B.slice(j-2,j);i-=2;j-=2;k='swap'}
   out.push({a,b,k,part:(a[0]||A[Math.max(i-1,0)]).part})
  }
  out.reverse()
  // Keep contiguous skipped or inserted punctuation attached to its own passage.
  for(let i=0;i<out.length;){
   const side=out[i].b.length===0?'a':out[i].a.length===0?'b':''
   if(!side){i++;continue}
   let j=i
   while(j<out.length&&out[j][side].length&&out[j][side==='a'?'b':'a'].length===0&&out[j].part===out[i].part)j++
   if(out.slice(i,j).some(o=>o[side][0].word))for(let k=i;k<j;k++)out[k].k=side==='a'?'missing':'extra'
   i=j
  }
  return out
 }
 function analyze(d,t,name=signature){
  let sections=parts(d,name),A=sections.flatMap((p,i)=>tokens(p[1],i)),B=tokens(t);
  if(B.length>3000)throw Error('Der Text ist zu lang. Bitte kürze ihn auf weniger als 3.000 Wörter und Satzzeichen insgesamt.');
  const ops=A.length===B.length&&A.every((t,i)=>t.value===B[i].value)?A.map((t,i)=>({a:[t],b:[B[i]],k:'ok',part:t.part})):align(A,B),groups=[],stats={missing:0,extra:0,changed:0,swap:0,punct:0,correct:0};
  for(let x of ops){
   if(x.k==='ok'){if(x.a[0].word)stats.correct++}
   else if(x.k==='swap')stats.swap+=2;
   else if(x.k in stats)stats[x.k]+=x.k==='punct'?1:(x.a[0]||x.b[0]).word?1:0;
   else stats.changed++;
   let last=groups[groups.length-1];
   if(last&&x.k===last.k&&x.part===last.part&&['ok','missing','extra','replace','punct'].includes(x.k)){last.a.push(...x.a);last.b.push(...x.b)}
   else groups.push(x)
  }
  // Recognise a word split in two, or two words run together.
  for(let i=0;i<groups.length-1;i++){
   let x=groups[i],y=groups[i+1];
   if(x.part!==y.part||![x,y].some(g=>['missing','extra'].includes(g.k))||![x,y].some(g=>['near','replace'].includes(g.k)))continue;
   const a=x.a.concat(y.a),b=x.b.concat(y.b);
   if(a.length+b.length===3&&a.concat(b).every(t=>t.word)&&a.map(t=>t.low).join('')===b.map(t=>t.low).join('')){
    groups.splice(i,2,{k:'spacing',a,b,part:x.part});
    if(a.length===2){stats.missing--;stats.changed++}else stats.extra--;
   }
  }
  // A displaced word must only be charged once. Do not infer moves
  // from ambiguous repetitions, or a single article in another paragraph.
  const key=seq=>seq.map(x=>x.value).join(' ');
  const moves=new Map();
  for(const g of groups){
   if(g.k!=='missing'&&g.k!=='extra')continue;
   const seq=g.a.length?g.a:g.b;
   const k=key(seq);
   if(!moves.has(k))moves.set(k,{missing:[],extra:[]});
   moves.get(k)[g.k].push(g)
  }
  for(const {missing,extra} of moves.values()){
   if(missing.length!==1||extra.length!==1)continue;
   let g=missing[0],h=extra[0],len=g.a.filter(x=>x.word).length;
   if(len===1&&g.part!==h.part)continue;
   g.k='target';h.k='moved';g.other=h.part;h.other=g.part;
   stats.extra-=len;stats.missing-=len;stats.swap+=len;
  }
  // An exact exchange separated by unchanged words can appear as two substitutions.
  for(let i=0;i<groups.length;i++){
   const x=groups[i],y=groups[i+2];
   if(!y||x.part!==y.part||groups[i+1].k!=='ok')continue;
   if(![x,y].every(g=>['replace','near'].includes(g.k)&&g.a.length===1&&g.b.length===1))continue;
   if(x.a[0].value===y.b[0].value&&x.b[0].value===y.a[0].value){
    x.k=y.k='swap';stats.changed-=2;stats.swap+=2;
   }
  }
  const total=A.filter(x=>x.word).length,actual=B.filter(x=>x.word).length,den=total+stats.extra;
  let score=Math.floor(100*stats.correct/den);
  return {sections,groups,score,stats,total,actual,needsSignature:d.part==='2'&&!signed(t,name),perfect:groups.every(g=>g.k==='ok')&&(d.part!=='2'||signed(t,name))}
 }
 return {analyze,text,count,parts,tokens,signature,signed}
})();
if(typeof module!=='undefined')module.exports=Compare;
