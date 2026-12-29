// Looks for the best moments of bot matches, to film them with record.mjs: node tools/promo/find.mjs [part 0-2] [seconds]
// One line of JSON each: s is the second it starts, k kills, u ultimates, r reactions. b holds the elements, then the ultimate.
import * as SIM from '../../js/sim/index.js';
const part=+(process.argv[2]||0), end=Date.now()+(process.argv[3]||50)*1e3, B=['EFW','EWF','WFE','FWE','EEF','WWW','FFF','WEF','EFF','FFW','WWF','EWW'], out=[];
for(let q=part;Date.now()<end;q+=3){const seed=5000+q,b=B[q%12],map=[0,2,4,1,3][(q/3|0)%5],skill=q%2?1:2;
 const w=SIM.create({seed,player:b[0],map,skill});const m=w.mages[0];m.bot=true;m.ai.k=1;m.ai.build={picks:b+['F','W','E'][q%3],up:'rate'};
 const S=[];const hit=(k,n)=>{const s=Math.floor(w.t);(S[s]??={})[k]=(S[s][k]||0)+n};
 while(!w.over&&m.alive&&w.t<400){SIM.step(w,{},1/60);for(const e of w.ev){if(e.t==='die'&&e.by===0)hit('kill',1);if(e.t==='ult'&&e.id===0)hit('ult',1);if(['steam','crack','magma'].includes(e.t)&&e.by===0)hit(e.t,1);}w.ev.length=0;}
 const p={seed,b:m.picks,map,skill,win:m.alive&&w.over,place:m.place,kills:m.kills,T:+w.t.toFixed(1)};
 for(let s=3;s<S.length;s++){let k=0,u=0,r='';for(let j=s;j<s+4;j++){const x=S[j]||{};k+=x.kill||0;u+=x.ult||0;for(const y of ['steam','crack','magma'])if(x[y])r+=y[0]+x[y];}
  if(k>=3||(u&&k>=2)||(r.length>=6&&k))out.push({...p,s,k,u,r});}
 if(p.win)out.push({...p,s:'WIN',k:0,u:0,r:''});}
console.log(out.map(x=>JSON.stringify(x)).join('\n'));
