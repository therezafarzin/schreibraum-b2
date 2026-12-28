const assert=require('node:assert/strict'),M=require('../mastery')
const start=new Date(2026,2,7,23,50)
const at=i=>new Date(2026,2,7+i,23,50).getTime()
const n=M.day(start)
assert.equal(M.estimate([]).value,null)
let list=[]
for(let i=0;i<5;i++){
 assert.equal(M.day(at(i)),n+i)
 assert(M.add(list,at(i),100))
 assert(!M.add(list,at(i)+1,13))
 const m=M.estimate(list,n+i);
 assert.equal(m.value,[60,75,85,95,100][i])
 assert.equal(m.remaining,[1,3,7,10,14][i])
 assert(!m.due)
}
assert.equal(M.estimate(list,n+18).due,true)
assert.equal(M.estimate(list,n+19).value,97)
assert(M.add(list,at(19),55))
assert.equal(M.estimate(list,n+19).remaining,1)
assert.equal(M.estimate(list,n+19).value,85)
assert.equal(list.length,5)
const legacy=M.migrate([{at:at(2),body:'two',score:85},{at:at(1)+1,body:'two',score:100},{at:at(1),body:'one',score:80}],()=>100);
assert.deepEqual(legacy,[{day:n+1,score:80}])
assert.equal(M.reason(list,{at:at(20),pasted:true},100),'paste')
assert.equal(M.reason(list,{at:at(20),edited:true},100),'edit')
assert.equal(M.reason(list,{at:at(20)},9),'short')
assert.equal(M.reason(list,{at:at(19)},80),'repeat')
assert.equal(M.reason(list,{at:at(20)},80),'counted')
console.log('Scoring, calendar, review and earlier records OK')
