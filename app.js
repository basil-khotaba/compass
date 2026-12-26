const $=i=>document.getElementById(i),KEY='shvil1';
let S={i:0,a:QS.map(()=>[]),done:false,gs:false,cs:false,wp:false,ws:false,ch:['','',''],g:{},ab:{},cur:null,seed:Date.now()%1e6,v:3,open:false,opt:null,sc:{},cn:[],fit:{}};
const ok=s=>s&&Array.isArray(s.a)&&s.a.length===QS.length&&s.i>=0&&s.i<QS.length;
// ---- languages: English text is the key, lang.js holds [Hebrew, Arabic]
let L='en';
function t(s,v){let x=L==='en'?s:(LANG[s]||[])[L==='he'?0:1]||s;return v?x.replace(/\{(\w)\}/g,(_,k)=>v[k]):x}
const alt=f=>L==='he'?`<span class="he" lang="en" dir="ltr">${f.n}</span>`:`<span class="he" lang="he" dir="rtl">${f.he}</span>`;
const fixed=[];{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(/[a-z]/i.test(n.data)&&!n.parentElement.closest('style,script,svg,[data-raw]'))fixed.push([n,n.data.trim()])}
const holders=[...document.querySelectorAll('[placeholder]')].map(e=>[e,e.placeholder]);
// sources, admission and subjects are pages of their own, at #sources, #admission and #subjects
const VIEWS={sources:'Sources',admission:'How admission works',subjects:'All subjects'},view=()=>document.body.dataset.view||'';
let from=0,lastY=0;
const title=()=>document.title=t(VIEWS[view()]||'Compass study guide');
function route(){const h=location.hash.slice(1),to=Object.hasOwn(VIEWS,h)?h:'',was=view();if(to===was)return;
  if(!was)from=lastY;if(to)document.body.dataset.view=to;else delete document.body.dataset.view;title();
  if(to){scrollTo(0,0);$(to).querySelector('h2').focus({preventScroll:true})}else if(!h||h==='start')scrollTo(0,from);else $(h)?.scrollIntoView()}
addEventListener('scroll',()=>{if(!view()&&!Object.hasOwn(VIEWS,location.hash.slice(1)))lastY=scrollY},{passive:true});
addEventListener('hashchange',route);
function setLang(l){L=l;const h=document.documentElement;h.lang=l;h.dir=l==='en'?'ltr':'rtl';title();
  fixed.forEach(([n,s])=>n.data=t(s));holders.forEach(([e,s])=>e.placeholder=t(s));
  document.querySelectorAll('.langs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===l));$('copied').textContent='';
  const a=$('area').value,open=[...document.querySelectorAll('.s[open]')].map(x=>x.id);lists();$('area').value=a;open.forEach(i=>$(i).open=true);filter();draw();results();renderTest();compare()}
document.querySelectorAll('.langs').forEach(x=>{x.onclick=e=>{const l=e.target.dataset.l;if(l){S.lang=l;setLang(l);save();x.open=false;x.firstChild.focus()}};
  x.onkeydown=e=>{if(e.key==='Escape'&&x.open){x.open=false;x.firstChild.focus()}};document.addEventListener('click',e=>{if(!x.contains(e.target))x.open=false})});
// ---- matching
// Suggestions need the whole ability test. A subject fits when its abilities average at least 5 (or the person's own average,
// if that is lower) and none of its core abilities (weight 3) is far below that.
const tested=()=>Object.keys(AB).every(k=>S.ab[k]||(k==='sound'&&S.nosound));
function fits(f,ab){const v=Object.values(S.ab),need=Math.min(5,v.reduce((x,y)=>x+y,0)/v.length),core=Math.min(4,need-1),w=AV[f.id];
  const low=Object.keys(w).filter(k=>w[k]===3&&(S.ab[k]||0)<core);return{ok:ab.v>=need-1e-9&&!low.length,low:low.length?low:Object.keys(w).filter(k=>S.ab[k]<need)}}
function ability(f){const w=AV[f.id],have=Object.keys(w).filter(k=>S.ab[k]);if(Object.keys(S.ab).length<5||have.length<2)return null;
  let n=0,d=0;have.forEach(k=>{n+=w[k]*S.ab[k];d+=w[k]});return{v:n/d,hi:have.filter(k=>S.ab[k]>=7),lo:have.filter(k=>S.ab[k]<=4)}}
function match(ans){
  const u={},flags=new Set(),picks=[];
  ans.forEach((sel,q)=>sel.forEach(k=>{const o=QS[q].o[k];if(!o)return;picks.push(o);if(o[3])flags.add(o[3]);for(const t in o[1])u[t]=(u[t]||0)+o[1][t]}));
  const len=v=>Math.sqrt(Object.values(v).reduce((s,x)=>s+x*x,0))||1,ul=len(u);
  const ready=tested(),list=FS.map(f=>{const fl=len(f.v);let d=0;for(const t in f.v)d+=f.v[t]*(u[t]||0);let s=d/fl/ul;const warn=[],hit=(f.tp||[]).some(k=>flags.has('t:'+k)),asked=[...flags].some(k=>k.startsWith('t:'));if(hit)s+=f.niche?.24:.14;else if(f.niche)s-=asked?.16:.1;
    if(flags.has('nomath')&&f.m){s-=.09*f.m;if(f.m>=.6)warn.push('You want as little maths as possible, and this degree includes some.')}
    if(flags.has('lowmath')&&f.m){s-=.04*f.m;if(f.m>=1.5)warn.push('You’d rather avoid maths, and this degree uses it a lot.')}
    if(flags.has('noclinic')&&f.clin){s-=.3*f.clin;warn.push('You’d rather not work in a clinic, and this work happens there.')}
    if(flags.has('heavy')&&(f.heavy||f.clin||f.id==='psych')){s-=.1;warn.push('Painful stories drain you, and you’d hear them here.')}
    if(flags.has('notext')&&(f.v.words||0)>=2.5){s-=.12;warn.push('Long texts drain you, and there is a lot to read.')}
    if(flags.has('short')&&f.long){s-=.12;warn.push('You wanted about 3 years. This takes far longer.')}
    const why=picks.filter(o=>o[2]).map(o=>{let c=0;if(o[3]&&o[3].startsWith('t:')&&(f.tp||[]).includes(o[3].slice(2)))c=9;for(const t in o[1])c+=o[1][t]*(f.v[t]||0);return[c,o[2]]}).filter(x=>x[0]>1).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]);
    const ab=ability(f),fit=ready?fits(f,ab):null;return{f,s,why,warn,ab,fit,r:ready?s*.5+ab.v/18-(fit.ok?0:1):s}}).sort((a,b)=>b.r-a.r);
  const top=Object.entries(u).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
  const fam=new Set(),can=ready?list.filter(x=>x.fit.ok&&x.s>.3):[],sug=can.filter(x=>fam.size<3&&!fam.has(x.f.fam)&&fam.add(x.f.fam));return{list,ready,sug,rest:can.filter(x=>!sug.includes(x)).slice(0,5),held:ready?list.filter(x=>!x.fit.ok).sort((a,b)=>b.s-a.s).filter(x=>x.s>.5).slice(0,3):[],top,flags,n:picks.length};
}
// ---- requirements
const OR=()=>t(' or ');const mathTxt=m=>t('Also maths: {x}',{x:m.map(([u,g])=>g?t('{u} units at {g}',{u,g}):t('{u} units',{u})).join(OR())});
function reqTxt(r){const w=[],x=[];
  if(r.sek)w.push(t(r.sek[0])+' '+r.sek[1]+(r.min?' '+t('with psychometric {p}',{p:r.min}):''));else if(r.min)w.push(t('Psychometric {p} or higher',{p:r.min}));
  if(r.bag)w.push(t('Bagrut average {b}',{b:r.bag}));if(r.psy)w.push(t('Psychometric {p}',{p:r.psy}));if(r.both)w.push(t('Bagrut average {b}',{b:r.both[0]})+' '+t('with psychometric {p}',{p:r.both[1]}));
  if(r.math)x.push(mathTxt(r.math));if(r.note)x.push(t(r.note));
  if(!w.length&&!x.length)return t('Offered here. We couldn’t confirm a current figure, so check the university’s site.');
  return[w.join(OR()),...x].filter(Boolean).map(s=>s.replace(/\.$/,'')).join('. ')+'.'}
const calc={tau:(b,p)=>(b*9.62-349.9+p)*.52-43.1,tech:(b,p)=>.5*Math.min(b,119)+.075*p-19};
function status(r,g){const b=+g.bag||0,p=+g.psy||0,mu=+g.mu||0,mg=+g.mg||0;
  if(!b&&!p)return null;
  if(r.math&&mu&&mg){const pass=r.math.some(([u,x])=>mu>=u&&mg>=x);if(!pass)return['n',t('Maths is below the requirement')]}
  const extra=/interview|test|exam|assessment|MOR|tests/i.test(r.note||'')?t(', then selection steps'):'';
  if(r.bag&&b>=r.bag)return['y',t('Meets the Bagrut route')+extra];
  if(r.psy&&p>=r.psy)return['y',t('Meets the psychometric route')+extra];
  if(r.both&&b>=r.both[0]&&p>=r.both[1])return['y',t('Meets both scores')+extra];
  if(r.min&&p&&p<r.min)return['n',t('Psychometric is below {p}',{p:r.min})];
  if(r.sek&&r.sek[2]&&b&&p){const c=calc[r.sek[2]](b,p),v=r.sek[2]==='tau'?Math.round(c):Math.round(c*10)/10;return c>=r.sek[1]?['y',t('Estimated sekem {v}',{v})+extra]:['n',t('Estimated sekem {v}, needs {n}',{v,n:r.sek[1]})]}
  if(r.sek)return b&&p?['q',t('Check the university’s sekem calculator')]:['q',t(b?'Needs a psychometric score to check':'Needs a Bagrut average to check')];
  if(r.bag||r.psy||r.both){if((r.psy||r.both)&&!p)return['q',t('Needs a psychometric score to check')];if((r.bag||r.both)&&!b)return['q',t('Needs a Bagrut average to check')];return /Listed|route/.test(r.note||'')?['q',t('Below the Bagrut route. Ask about others.')]:['n',t('Below the published routes')]}
  return['q',t('Check with the institution')]}
const table=f=>{const rows=f.r.map(r=>[r,status(r,S.g)]),has=rows.some(x=>x[1]);
  return`<h4>${t('Where, and what they ask for')}</h4>${rows.some(x=>x[1]&&x[1][0]==='y')?`<p><strong>${t('With your grades you meet a published route in {a} of the {b} rows below.',{a:rows.filter(x=>x[1]&&x[1][0]==='y').length,b:rows.length})}</strong></p>`:''}<table><thead><tr><th>${t('Institution')}</th><th>${t('Published requirement')}</th>${has?`<th>${t('You')}</th>`:''}</tr></thead><tbody>${rows.map(([r,s])=>`<tr><td>${URL[r.u]?`<a href="${URL[r.u]}" target="_blank" rel="noopener">${t(r.u)}</a>`:t(r.u)}${r.p?`<br><span class="small">${t(r.p)}</span>`:''}</td><td>${reqTxt(r)}</td>${has?`<td class="st ${s?s[0]:''}">${s?s[1]:''}</td>`:''}</tr>`).join('')}</tbody></table>`};
const ul=a=>`<ul>${a.map(x=>`<li>${t(x)}</li>`).join('')}</ul>`,cap=s=>s[0].toUpperCase()+s.slice(1);
const ends=(id,d)=>RT[id].map((v,i)=>[v,i]).sort((x,y)=>d*(y[0]-x[0])||x[1]-y[1]).slice(0,d>0?5:4).map(x=>CN[x[1]]);
const facts=(f,warn=[])=>`<div class="cols"><div><h4>${t('What you’d learn')}</h4>${ul(f.l)}</div><div><h4>${t('Where it leads')}</h4>${ul(f.c)}</div><div><h4>${t('Abilities it needs most')}</h4>${ul(Object.keys(AV[f.id]).filter(k=>AV[f.id][k]>1).sort((x,y)=>AV[f.id][y]-AV[f.id][x]).slice(0,6).map(k=>AB[k]))}</div><div><h4>${t('Try it first')}</h4><p>${t(f.t)}</p></div><div><h4>${t('The work stands out for')}</h4>${ul(ends(f.id,1))}</div><div><h4>${t('Expect less of')}</h4>${ul(ends(f.id,-1))}</div><div><h4>${t('Know before you choose')}</h4>${ul([f.w,...warn])}</div></div>`;
const tables=()=>document.querySelectorAll('[data-t]').forEach(d=>d.innerHTML=table(FS.find(f=>f.id===d.dataset.t)));
// ---- quiz
function draw(focus){const q=QS[S.i],sel=S.a[S.i];$('gcard').hidden=S.gs;$('ccard').hidden=!S.gs||S.cs;if(S.gs&&!S.cs)choices();$('pcard').hidden=!S.gs||!S.cs||S.wp;if(!$('pcard').hidden)pool();$('wcard').hidden=!S.gs||!S.cs||!S.wp||S.ws;if(!$('wcard').hidden)weigh();const fin=S.gs&&S.cs&&S.wp&&S.ws;$('quiz').hidden=!fin||S.done;$('done').hidden=!fin||!S.done;
  $('qn').textContent=t('Question {a} of {b}',{a:S.i+1,b:QS.length})+(q.max>1?' · '+t('choose up to {n}',{n:q.max}):'');$('qt').textContent=t(q.t);$('qh').textContent=q.h?t(q.h):'';$('qh').hidden=!q.h;
  $('mark').style.insetInlineStart=`calc(${S.i/(QS.length-1)*100}% - ${S.i/(QS.length-1)*28}px)`;
  $('opts').innerHTML=q.o.map((o,k)=>`<button data-k="${k}" aria-pressed="${sel.includes(k)}">${t(o[0])}</button>`).join('');
  $('next').disabled=!sel.length;$('next').textContent=S.i===QS.length-1?t('Show my results'):t('Next');
  $('skip').hidden=S.i===QS.length-1;if(focus)$('qt').focus({preventScroll:true})}
$('opts').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=+b.dataset.k,q=QS[S.i];let s=S.a[S.i];
  s=s.includes(k)?s.filter(x=>x!==k):q.max===1?[k]:[...s,k].slice(-q.max);S.a[S.i]=s;save();
  [...$('opts').children].forEach((c,j)=>c.setAttribute('aria-pressed',s.includes(j)));$('next').disabled=!s.length};
function step(d){if(d>0&&S.i===QS.length-1){S.done=true;S.opt=null;save();draw();results();compare();if(!S.open)renderTest();go('results');return}if(d<0&&!S.i)return weights();S.i+=d;save();draw(true);if($('quiz').getBoundingClientRect().top<0)go('quiz')}
$('next').onclick=()=>step(1);$('back').onclick=()=>step(-1);$('skip').onclick=()=>{S.a[S.i]=[];step(1)};
$('see').onclick=()=>go('results');const grades=()=>{S.gs=false;save();draw();$('gh').focus({preventScroll:true});go('start')};
const inRange=(k,a,b)=>!$(k).value||(+$(k).value>=a&&+$(k).value<=b);
$('gform').onsubmit=e=>{e.preventDefault();const bad=!inRange('bag',50,127)?'The Bagrut average should be between 50 and 127.':!inRange('psy',200,800)?'The psychometric score should be between 200 and 800.':!inRange('mg',0,100)?'The maths grade should be between 0 and 100.':'';
  $('gerr').hidden=!bad;$('gerr').textContent=bad?t(bad):'';if(!bad)leave()};
$('gskip').onclick=()=>{S.g={};['bag','psy','mu','mg'].forEach(k=>$(k).value='');$('gerr').hidden=true;tables();leave()};
function leave(){S.gs=true;save();if(S.done&&S.cs&&S.wp&&S.ws){draw();results();compare();go('results')}else pickThree()}
const pickThree=()=>{S.cs=false;save();draw();$('ch').focus({preventScroll:true});go('start')};
const fitList=id=>S.cn.length&&wsum()?`<div><strong>${t('How it fits what matters to you')}${totW(id)!==null?` · ${t('{n} of 500',{n:totW(id)})}`:''}</strong><ul>${[...S.cn].filter(c=>c[1]>0&&rate(id,c[0])).sort((x,y)=>y[1]-x[1]).map(c=>`<li>${esc(t(c[0]))}: ${t(LV[rate(id,c[0])])}</li>`).join('')}</ul></div>`:'';
const got=f=>{const r=f.r.map(x=>status(x,S.g));return r.some(Boolean)?t('Your grades meet a published route in {a} of {b} places listed.',{a:r.filter(x=>x&&x[0]==='y').length,b:r.length})+(r.some(x=>x&&x[0]==='q')?' '+t('Need checking with the institution: {c}.',{c:r.filter(x=>x&&x[0]==='q').length}):''):''};
function choices(){$('cs3').innerHTML=S.ch.map((id,i)=>{const f=FS.find(x=>x.id===id);return`<label>${t('Choice {n}',{n:i+1})}<select id="ch-${i}"><option value="">${t('Choose a subject')}</option>${menu(id,S.ch)}</select>${f&&got(f)?`<span class="small" style="font-weight:400">${got(f)}</span>`:''}</label>`}).join('');$('cnext').disabled=!S.ch.every(Boolean)}
$('cs3').onchange=e=>{S.ch[+e.target.id.slice(3)]=e.target.value;S.opt=null;save();choices();compare();$(e.target.id).focus()};
function chosen(){S.cs=true;results();compare();matters()}
const matters=()=>{S.wp=false;S.ws=false;save();draw();$('ph').focus({preventScroll:true});go('start')};
const MAX=8,MIN=3;
function pool(){const on=S.cn.map(c=>c[0]),n=on.length;$('chips').innerHTML=[...CN,...on.filter(x=>!CN.includes(x))].map(x=>`<button type="button" aria-pressed="${on.includes(x)}" ${n>=MAX&&!on.includes(x)?'disabled':''}>${esc(t(x))}</button>`).join('');
  [...$('chips').children].forEach((b,i)=>b.onclick=()=>{const x=[...CN,...on.filter(y=>!CN.includes(y))][i];S.cn=on.includes(x)?S.cn.filter(c=>c[0]!==x):[...S.cn,[x,0]];save();pool();compare();$('chips').children[i]?.focus()});
  $('pnext').disabled=n<MIN;$('addb').disabled=n>=MAX;$('pmsg').textContent=t(n>=MAX?'You chose {n}, the most you can. Tap one to remove it.':'Chosen: {n}',{n})}
$('pback').onclick=()=>pickThree();$('pnext').onclick=()=>{if(S.cn.length>=MIN)weights()};$('cnedit').onclick=()=>matters();
const weights=()=>{S.wp=true;S.ws=false;save();draw();$('wh').focus({preventScroll:true});go('start')};
function weigh(){const c=S.ch.filter(Boolean);$('mx1').innerHTML=matrix2(c,'s');$('mx1').style.setProperty('--n',Math.max(1,c.length));totals()}
$('wback').onclick=()=>matters();
$('wnext').onclick=()=>{S.ws=true;save();draw(!S.done);results();compare();go(S.done?'results':'start')};
$('wbal').onclick=()=>{const w=wsum();if(!w)S.cn.forEach(c=>c[1]=0);const n=S.cn.length;let v=S.cn.map(c=>w?Math.floor(c[1]*100/w):Math.floor(100/n)),r=100-v.reduce((x,y)=>x+y,0);for(let i=0;r>0;i=(i+1)%n)if(!w||v[i]){v[i]++;r--}S.cn.forEach((c,i)=>c[1]=v[i]);save();weigh();compare()};
$('cform').onsubmit=e=>{e.preventDefault();if(S.ch.every(Boolean))chosen()};
$('cskip').onclick=()=>{S.ch=['','',''];S.opt=null;chosen()};$('cback').onclick=()=>grades();
$('gedit').onclick=grades;$('lockgo').onclick=()=>{go('abilities');if(!S.open)begin()};
$('edit').onclick=()=>{S.done=false;S.i=0;save();draw(true)};
$('again').onclick=()=>{S={i:0,a:QS.map(()=>[]),done:false,gs:false,cs:false,wp:false,ws:false,ch:['','',''],g:S.g,lang:L,ab:S.ab,nosound:S.nosound,cur:S.cur,seed:S.seed,v:3,open:S.open,opt:null,sc:{},cn:[],fit:{}};save();draw(true);results();compare();if(!S.open)renderTest()};
const go=id=>$(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
// ---- results
let last;
function results(){$('results').hidden=!S.done;$('suggest').hidden=!S.done;if(!S.done)return;const m=last=match(S.a);$('suggest').hidden=!m.top.length;
  const few=!m.top.length;$('rh').textContent=t(few?'We need a little more from you':'Your results');
  $('doneText').textContent=few?t('You skipped most questions, so there isn’t enough to match yet.'):t(!m.ready?'First see how your three choices fit you. Then take the ability test, and after it you’ll find what we suggest.':'See how your three choices fit you, your abilities and what we suggest.');
  $('heard').textContent=few?t('Go back and answer a few questions, or browse the subjects below.'):t('Here is what we heard: your answers keep coming back to {x}.',{x:new Intl.ListFormat(L).format(m.top.map(k=>t(TR[k])))});
  {const k=[...m.flags].find(x=>WORRY[x]);$('worry').textContent=k?t(WORRY[k]):''};
  {const g=S.g,p=[g.bag&&t('Bagrut average {b}',{b:+g.bag}),g.psy&&t('Psychometric {p}',{p:+g.psy}),g.mu&&g.mg&&t('Maths units')+' '+g.mu+', '+t('Maths grade')+' '+(+g.mg)].filter(Boolean);$('gsum').textContent=p.length?t('Your grades')+': '+p.join(' · '):t('You haven’t entered grades yet. Add them to see where you can get in.');$('gedit').textContent=t(p.length?'Change my grades':'Add my grades')}
  const C=S.ch.filter(Boolean),pos=id=>m.list.findIndex(x=>x.f.id===id);$('sugh').hidden=few;
  $('mine').innerHTML=few?'':`<h3 style="font-size:28px">${t('Your three choices')}</h3>`+(C.length?`<p style="margin-top:8px">${!m.ready?t('This is based on your interests. After the ability test you’ll also see whether your abilities fit each one.'):(n=>t(n===C.length?'All your choices are also among our three suggestions.':n?'Your choices that are also among our three suggestions: {n}.':'None of your choices is among our three suggestions. That doesn’t make them wrong, but read both sides before you decide.',{n}))(C.filter(id=>m.sug.some(x=>x.f.id===id)).length)}</p><div class="mine">${C.map((id,i)=>{const x=m.list[pos(id)];return`<article><p class="small">${t('Choice {n}',{n:i+1})}</p><h3>${t(x.f.n)}</h3><p class="fit">${m.ready&&!x.fit.ok?t('Your abilities don’t fit yet'):t(x.s>.68?'Strong match':x.s>.45?'Good match':x.s>.25?'Possible match':'Weak match')} · ${t('place {a} in your ranking',{a:pos(id)+1})}</p>${m.ready?`<p>${t('Average {v} of 9 in the abilities this subject uses.',{v:x.ab.v.toFixed(1)})}${!x.fit.ok?' '+t(x.fit.low.every(k=>!S.ab[k])?'Not tested for this subject: {x}.':'Low for this subject: {x}.',{x:abl(x.fit.low)}):''}</p>`:''}${x.why.length?`<div><strong>${t('For it')}</strong>${ul(x.why.slice(0,3).map(w=>cap(t(w))+'.'))}</div>`:`<p>${t('Your answers gave no strong reason for this one. What draws you to it?')}</p>`}<div><strong>${t('Think about')}</strong>${ul([...x.warn,x.f.w])}</div>${fitList(id)}${got(x.f)?`<p>${got(x.f)}</p>`:''}<button data-go="${id}">${t('Full details')}</button></article>`}).join('')}</div>`:`<p style="margin-top:8px">${t('You haven’t chosen subjects yet.')}</p>`)+`<button id="chedit" style="margin-bottom:22px">${t(C.length?'Change my choices':'Choose three subjects')}</button>`;
  if($('chedit'))$('chedit').onclick=pickThree;
  const done=Object.keys(AB).filter(k=>S.ab[k]||(k==='sound'&&S.nosound)).length;$('lock').hidden=m.ready;$('sugbody').hidden=!m.ready;
  $('lockn').textContent=t('Tested so far: {a} of {b} abilities.',{a:done,b:Object.keys(AB).length});$('lockb').style.width=done/Object.keys(AB).length*100+'%';$('lockgo').textContent=t(done||S.cur?'Continue the test':'Start the test');
  $('nosug').hidden=!m.ready||!!m.sug.length;$('alsoh').hidden=!m.rest.length;
  $('held').innerHTML=m.held.length?`<h3>${t('Fits your interests, but not your ability scores')}</h3><p style="margin-top:8px">${t('We don’t suggest these now. The test is short, so if a score surprises you, check it with a professional test before giving up on a subject.')}</p><ul style="margin-bottom:26px">${m.held.map(x=>`<li><strong>${t(x.f.n)}</strong>. ${t(x.fit.low.every(k=>!S.ab[k])?'Not tested for this subject: {x}.':'Low for this subject: {x}.',{x:abl(x.fit.low)})}</li>`).join('')}</ul>`:'';
  $('picks').innerHTML=few?'':m.sug.map((x,i)=>`<article class="pick"><header><h3>${t(x.f.n)}</h3>${alt(x.f)}<b>${t(i?(x.r>.75?'Strong match':x.r>.58?'Good match':'Possible match'):'Closest match')}${C.includes(x.f.id)?' · '+t('also your choice'):''}</b></header><div class="body"><p style="font-size:19px">${t(x.f.s)} ${t('Length: {y}.',{y:t(x.f.y)})}</p><h4>${t('Why this fits you')}</h4>${x.why.length?ul(x.why.map(w=>cap(t(w))+'.')):`<p>${t('Your answers were mixed, and this sits closest to the middle of them.')}</p>`}${x.ab?`<h4 style="margin-top:18px">${t('Your abilities here')}</h4><p>${t('Average {v} of 9 in the abilities this subject uses.',{v:x.ab.v.toFixed(1)})}${x.ab.hi.length?' '+t('Strong: {x}.',{x:abl(x.ab.hi)}):''}${x.ab.lo.length?' '+t('Will need work: {x}.',{x:abl(x.ab.lo)}):''}</p>`:''}<div style="height:18px"></div>${facts(x.f,x.warn)}<div data-t="${x.f.id}">${table(x.f)}</div><div style="margin-top:20px">${fitList(x.f.id)}</div></div></article>`).join('');
  const byW=m.ready&&S.cn.length&&wsum()?m.list.filter(x=>x.fit.ok).map(x=>[x.f,totW(x.f.id)]).filter(x=>x[1]!==null).sort((x,y)=>y[1]-x[1]).slice(0,5):[];
  $('topw').hidden=!byW.length;$('topwl').innerHTML=byW.map(([f,v])=>`<button data-go="${f.id}">${t(f.n)} · ${v}</button>`).join('');
  $('also').innerHTML=few?'':m.rest.map(x=>`<button data-go="${x.f.id}">${t(x.f.n)}</button>`).join('')}
$('mine').onclick=$('topwl').onclick=$('also').onclick=e=>{const id=e.target.dataset.go;if(id){$('q').value='';$('area').value='';filter();$('s-'+id).open=true;go('s-'+id)}};
$('copy').onclick=async()=>{const out=last.sug.map((x,i)=>`${i+1}. ${t(x.f.n)}${L==='he'?'':' ('+x.f.he+')'}\n${t('Why this fits you')}: ${x.why.map(w=>t(w)).join('; ')}\n${x.f.r.map(r=>`- ${t(r.u)}${r.p?' ('+t(r.p)+')':''}: ${reqTxt(r)}`).join('\n')}`).join('\n\n')+'\n\n'+t('Figures published for 2026/27. Confirm with each university.');
  try{await navigator.clipboard.writeText(out);$('copied').textContent=t('Copied.')}catch{$('copied').textContent=t('Your browser blocked copying. Select the text above instead.')}};
// ---- compare and decide
const abl=ks=>new Intl.ListFormat(L).format(ks.map(k=>t(AB[k]).toLowerCase())),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function fresh(){save();results();compare()}
const opts=()=>{if(S.opt)return S.opt;const c=S.ch.filter(Boolean),m=S.done&&last&&last.top.length?[...last.sug,...last.rest].map(x=>x.f.id).filter(x=>!c.includes(x)):[];return[...c,...m.slice(0,c.length?4-c.length:3),'','','',''].slice(0,4)};
const C3=[['a','Ability'],['e','Enjoyment'],['j','Job opportunities and advancement']];
function score(id,k){const o=k!=='a'&&S.sc[id]&&S.sc[id][k];if(o)return[o,1];
  if(k==='a'){const b=ability(FS.find(f=>f.id===id));if(b)return[Math.max(1,Math.round(b.v/9*10)),0]}
  if(k==='j')return[RT[id][0]+RT[id][7],0];
  if(k==='e'&&S.done&&last&&last.top.length)return[Math.min(10,Math.max(1,Math.round(last.list.find(x=>x.f.id===id).s*10))),0];return null}
const menu=(id,used)=>[...new Set(FS.map(f=>f.a))].map(g=>`<optgroup label="${t(g)}">${FS.filter(f=>f.a===g).map(f=>`<option value="${f.id}" ${f.id===id?'selected':''} ${f.id!==id&&used.includes(f.id)?'disabled':''}>${t(f.n)}</option>`).join('')}</optgroup>`).join('');
const nameOf=id=>t(FS.find(f=>f.id===id).n);
const tot3=id=>{const v=C3.map(([k])=>score(id,k));return v.every(Boolean)?v.reduce((s,x)=>s+x[0],0):null};
const wsum=()=>S.cn.reduce((s,c)=>s+(+c[1]||0),0);
const rate=(id,c)=>{const i=CN.indexOf(c);return i>=0&&RT[id]?RT[id][i]:(S.fit[id]||{})[c]||0};
const LV=['','Very low','Low','Medium','High','Very high'];
function totW(id){const u=S.cn.filter(c=>+c[1]>0),w=wsum();if(!w||!u.every(c=>rate(id,c[0])))return null;return Math.round(u.reduce((s,c)=>s+c[1]*rate(id,c[0]),0)*100/w)}
function matrix2(ids,p){return`<div class="mr hd"><span>${t('Consideration')}</span><span>${t('Weight, %')}</span>${ids.map(id=>`<span>${nameOf(id)}</span>`).join('')}</div>`+S.cn.map((c,r)=>`<div class="mr" data-r="${r}"><span class="nm">${esc(t(c[0]))}</span><span class="wt"><input type="number" inputmode="numeric" id="w${p}-${r}" min="0" max="100" value="${+c[1]||''}" placeholder="0" aria-label="${esc(t('Weight, %')+' '+t(c[0]))}"></span>${ids.map(id=>CN.includes(c[0])?`<span><span class="k small">${nameOf(id)}</span><span class="rt" title="${t(LV[rate(id,c[0])])}">${rate(id,c[0])}<i style="--w:${rate(id,c[0])*20}%"></i></span></span>`:`<label><span class="k small">${nameOf(id)}</span><select id="f${p}-${r}-${id}" data-f="${id}" aria-label="${esc(nameOf(id)+', '+t(c[0]))}"><option value="">–</option>${[1,2,3,4,5].map(v=>`<option ${(S.fit[id]||{})[c[0]]===v?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')}</div>`).join('')+(S.cn.some(c=>!CN.includes(c[0]))&&ids.length?`<p class="small" style="margin:12px 0 0">${t('You added a consideration of your own, so rate it yourself for each subject.')}</p>`:'')+`<div class="mr sum"><strong class="nm">${t(ids.length?'Score out of 500':'Total')}</strong><span class="wt wsum"></span>${ids.map(id=>`<span><span class="k small">${nameOf(id)}</span><b data-w="${id}"></b></span>`).join('')}</div>`}
function compare(){const O=opts(),A=O.map((id,i)=>[id,i]).filter(x=>x[0]);
  $('optg').innerHTML=O.map((id,i)=>`<div class="opt" data-i="${i}"><label>${t('Option {n}',{n:i+1})}<select id="op-${i}"><option value="">${t('Choose a subject')}</option>${menu(id,O)}</select></label>${id?C3.map(([k,n])=>{const s=score(id,k);if(k==='a')return s?`<div><strong style="font-size:15px;display:flex;justify-content:space-between"><span>${t(n)}</span><span>${s[0]}</span></strong><div class="tbar" style="margin:10px 0 0"><i style="width:${s[0]*10}%;background:var(--blue)"></i></div></div>`:`<div><strong style="font-size:15px">${t(n)}</strong><br><a href="#abilities">${t('Take the ability test')}</a></div>`;return`<label class="r ${s?'':'off'}">${t(n)}<output>${s?s[0]:'–'}</output><input type="range" id="sc-${i}-${k}" data-c="${k}" min="1" max="10" value="${s?s[0]:5}"></label>`}).join('')+`<div><span class="tot"></span> <span class="small">${t('of 30')}</span></div>`:''}</div>`).join('');
  $('mx').style.setProperty('--n',Math.max(1,A.length));
  $('mx').innerHTML=!S.cn.length?`<p style="padding:14px 0;margin:0">${t('Choose what matters to you first.')}</p>`:A.length?matrix2(A.map(x=>x[0]),'c'):`<p style="padding:14px 0;margin:0">${t('Choose at least two options above to compare them.')}</p>`;
  totals()}
function totals(){const O=opts(),A=O.filter(Boolean),a=A.map(id=>[id,tot3(id)]),b=A.map(id=>[id,totW(id)]);
  const best=l=>{const v=l.filter(x=>x[1]!==null);if(v.length<2||v.length<l.length)return null;const m=Math.max(...v.map(x=>x[1]));return v.filter(x=>x[1]===m).map(x=>x[0])},p=best(a),q=best(b);
  document.querySelectorAll('.opt').forEach((e,i)=>{const id=O[i];if(!id)return;const v=tot3(id);e.querySelector('.tot').textContent=v===null?'–':v;e.classList.toggle('best',!!p&&p.includes(id))});
  b.forEach(([id,v])=>{document.querySelectorAll(`[data-w="${id}"]`).forEach(e=>e.textContent=v===null?'–':v)});
  S.ch.filter(id=>id&&!A.includes(id)).forEach(id=>{const v=totW(id);document.querySelectorAll(`[data-w="${id}"]`).forEach(e=>e.textContent=v===null?'–':v)});
  const w=wsum();document.querySelectorAll('.wsum').forEach(e=>e.textContent=w+'%');$('wbal').hidden=w===100;$('wnext').disabled=w!==100;$('wbal').textContent=t(w?'Balance to 100':'Split equally');$('wmsg').textContent=w===100?t('All 100 points are shared.'):w<100?t('Points left to give: {r}',{r:100-w}):t('Over 100 by {r}. Lower some weights.',{r:w-100});
  const L2=x=>new Intl.ListFormat(L).format(x.map(nameOf)),out=[];
  if(A.length<2)out.push(t('Choose at least two options above to compare them.'));
  else{out.push(p?t(p.length>1?'Tied on ability, enjoyment and opportunities: {x}.':'Highest on ability, enjoyment and opportunities: {x}.',{x:L2(p)}):t('Score all three points for every option to see which leads.'));
    if(q)out.push(t(q.length>1?'Tied on your considerations: {x}.':'Highest on your considerations: {x}.',{x:L2(q)}));
    if(p&&q&&!p.some(x=>q.includes(x)))out.push(t('The two methods disagree. Ask yourself which score you would argue with, and why.'));
    const v=b.map(x=>x[1]).sort((x,y)=>y-x);if(q&&q.length===1&&v[0]-v[1]<=15)out.push(t('The top scores are very close, so don’t let a few points decide. Visit both departments.'))}
  $('verdict').innerHTML=out.map(x=>`<p>${x}</p>`).join('')}
$('optg').oninput=e=>{const c=e.target.dataset.c;if(!c)return;const id=opts()[+e.target.closest('.opt').dataset.i];(S.sc[id]=S.sc[id]||{})[c]=+e.target.value;e.target.previousElementSibling.textContent=e.target.value;e.target.parentNode.classList.remove('off');save();totals()};
$('optg').onclick=e=>{if(e.target.dataset.c)$('optg').oninput(e)};
$('optg').onchange=e=>{if(e.target.tagName!=='SELECT')return;const id=e.target.id,o=[...opts()];o[+id.slice(3)]=e.target.value;S.opt=o;save();compare();$(id).focus()};
$('mx').oninput=$('mx1').oninput=e=>{if(!e.target.closest('.mr'))return;const c=S.cn[+e.target.closest('.mr').dataset.r],id=e.target.dataset.f;if(id){(S.fit[id]=S.fit[id]||{})[c[0]]=+e.target.value||undefined}else c[1]=Math.min(100,Math.max(0,Math.round(+e.target.value)||0));save();totals()};
$('mx').onchange=$('mx1').onchange=()=>{if(S.done)results()};
$('addf').onsubmit=e=>{e.preventDefault();const v=$('addn').value.trim(),k=CN.find(c=>t(c).toLowerCase()===v.toLowerCase())||v;if(!v||S.cn.length>=MAX)return;$('addn').value='';if(!S.cn.some(c=>c[0]===k))S.cn.push([k,0]);save();pool();compare()};
// ---- grades
['bag','psy','mu','mg'].forEach(k=>$(k).addEventListener('input',()=>{S.g[k]=$(k).value;save();tables()}));
// ---- subjects
function lists(){
$('area').innerHTML=['',...new Set(FS.map(f=>f.a))].map(a=>`<option value="${a}">${t(a||'All areas')}</option>`).join('');
$('list').innerHTML=FS.map(f=>`<details class="s" id="s-${f.id}"><summary><b>${t(f.n)}</b>${alt(f)}<span class="small">${t(f.a)}</span></summary><div class="body"><p>${t(f.s)} ${t('Length: {y}.',{y:t(f.y)})}</p>${facts(f)}<div data-t="${f.id}">${table(f)}</div></div></details>`).join('');
$('src').innerHTML=[...SRC,['Official admission sites','Check here before you apply. These are the final word.',Object.entries(URL)]].map(([n,d,l])=>`<section><h3>${t(n)}</h3><p>${t(d)}</p><ul>${l.map(([x,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${t(x)}</a></li>`).join('')}</ul></section>`).join('')}
function filter(){const q=$('q').value.trim().toLowerCase(),a=$('area').value;let n=0;FS.forEach(f=>{const hit=(!a||f.a===a)&&(!q||[f.n,f.he,f.s,...f.c,...f.r.map(r=>r.u)].flatMap(x=>[x,t(x)]).join(' ').toLowerCase().includes(q));$('s-'+f.id).hidden=!hit;n+=hit});$('none').hidden=!!n}
$('q').oninput=$('area').oninput=filter;
// ---- state
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
window.claude?.hot?.snapshot?.(()=>S);
function boot(d){let s=d&&d.a?d:null;if(!s)try{s=JSON.parse(localStorage.getItem(KEY))}catch{}
  if(s&&Array.isArray(s.a)&&s.a.length===QS.length-1){s.a.splice(9,0,[]);if(s.i>=9)s.i++}
  if(ok(s))S={...S,...s,g:s.g||{}};if(s&&s.wp===undefined){const c=Array.isArray(s.cn)?s.cn:[];S.cn=c.map(x=>+x[1]).join()==='20,15,15,10,15,15,10'?[]:c.filter(x=>+x[1]>0).slice(0,8);S.wp=S.ws=false}if(!Array.isArray(S.ch)||S.ch.length!==3)S.ch=['','',''];S.ch=S.ch.map(o=>AV[o]?o:'');if(s&&s.v!==3){S.ab={};S.cur=null;S.open=false;S.v=3;Object.values(S.sc).forEach(x=>delete x.a)}if(S.cur&&S.cur.step==='speed')S.cur.step='card';if(S.opt)S.opt=S.opt.map(o=>AV[o]?o:'');['bag','psy','mu','mg'].forEach(k=>$(k).value=S.g[k]||'');
  setLang(S.lang||[...(navigator.languages||['en'])].map(x=>x.slice(0,2)).map(x=>x==='iw'?'he':x).find(x=>['en','he','ar'].includes(x))||'en')}
route();
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
