'use strict';
// Local training heuristic. Dates are local calendar days, independent of DST.
const Mastery=(()=>{
 const confidence=[0,.60,.75,.85,.95,1];
 const intervals=[1,1,3,7,10,14];
 function day(at=Date.now()){
  const d=new Date(at);
  return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
 }
 function date(n){
  return new Date(n*86400000).toLocaleDateString('de-DE',{day:'numeric',month:'short',timeZone:'UTC'});
 }
 function add(samples,at,score){
  const n=day(at);
  if(!Number.isFinite(n)||!Number.isFinite(score)||score<0||score>100||samples.some(r=>r.day===n))return false;
  samples.push({day:n,score});
  samples.sort((a,b)=>b.day-a.day);
  samples.splice(5);
  return true;
 }
 function estimate(samples,today=day()){
  const data=samples.filter(e=>e.day<=today).sort((a,b)=>b.day-a.day).slice(0,5);
  if(!data.length)return {value:null,days:0,due:false,next:null,remaining:null};
  let sum=0,weights=0,streak=0;
  data.forEach((s,i)=>{
   const w=5-i;
   sum+=s.score*w;weights+=w;
   if(i===streak&&s.score>=85)streak++;
  });
  const next=data[0].day+intervals[streak], remaining=next-today;
  const avg=sum/weights;
  const value=Math.round(avg*confidence[data.length]*Math.pow(.97,Math.max(0,-remaining)));
  return {value,days:data.length,next,remaining,due:remaining<=0,avg,last:data[0].day,streak};
 }
 function reason(sample,attempt,wordCount){
  if(attempt.pasted)return 'paste';
  if(attempt.edited)return 'edit';
  if(wordCount<10)return 'short';
  if(sample.some(s=>s.day===day(attempt.at)))return 'repeat';
  return 'counted';
 }
 // Historical records have no paste or revision flag. Use the first retained
 // substantial attempt per day and ignore identical resubmissions across days.
 function migrate(entries,count){
  const samples=[];let prior;
  for(const a of entries.slice().sort((x,y)=>x.at-y.at)){
   if(a.body!==prior&&reason(samples,a,count(a.body))==='counted')add(samples,a.at,a.score);
   prior=a.body;
  }
  return samples;
 }
 return {day,date,add,estimate,reason,migrate};
})();
if(typeof module!=='undefined')module.exports=Mastery;
