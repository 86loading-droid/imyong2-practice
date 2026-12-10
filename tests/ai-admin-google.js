const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const p=await ctx.newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));let aiMode='ok',used=0;
const users=[{sid:'25B2004',uid:'11111111-2222-3333-4444-555555555555',pin_plain:'1234',created:'2026-12-09T01:00:00Z',last_login:'2026-12-10T01:30:00Z',fails:0,answers:3,ai_today:4}];
await p.route(/supabase\.co/,async r=>{const u=r.request().url();const h=r.request().headers();const body=JSON.parse(r.request().postData()||'{}');calls.push(u.split('.co/')[1].split('?')[0]);let st=200,out='{"ok":true}';
 if(u.includes('/functions/v1/mj-ai')){if(aiMode==='limit'){st=429;out='{"code":"daily_limit","limit":10}'}else if(aiMode==='busy1'){aiMode='ok';st=503;out='{"code":"ai_busy"}'}else{used++;const g={score:78,items:[{name:'민수의 문제점',verdict:'적절',comment:'좋음'}],domains:[],strength:'두괄식',fix:'근거 보강',outline:'a\nb'};out=JSON.stringify({text:body.json?'```json\n'+JSON.stringify(g)+'\n```':'피드백',used,limit:10})}}
 else if(u.includes('mj_login'))out='"11111111-2222-3333-4444-555555555555"';else if(u.includes('mj_since'))out='{"now":"2026-12-10T02:00:00Z","rows":[]}';
 else if(u.includes('mj_admin')){out=h.authorization==='Bearer GTOKEN'?JSON.stringify({ok:true,email:'86loading@gmail.com',users}):'{"ok":false,"err":"not_admin","email":"x@y.com"}'}
 else if(u.includes('/auth/v1/authorize')){return r.fulfill({status:302,headers:{location:'http://localhost:8766/imyong2-practice/?admin=1#access_token=GTOKEN&expires_in=3600&token_type=bearer'}})}
 r.fulfill({status:st,contentType:'application/json',body:out})});
await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
const U='http://localhost:8766/imyong2-practice/';
await p.goto(U);await p.waitForTimeout(900);
console.log('gate admin link',!!await p.$('a[href="#admin"]'));
await p.fill('#psid','25B2004');await p.fill('#ppin','1234');await p.click('#plf button');await p.waitForTimeout(1000);
console.log('aiuse note',await p.textContent('#aiuse'));
await p.fill('#ans','민수의 문제점은 수업 참여가 어렵다는 것입니다. 해결 방안으로 그림 카드와 또래 지원을 쓰겠습니다. 학급 전체는 규칙을 함께 정하겠습니다.');await p.click('#grade');await p.waitForTimeout(1500);
const t1=await p.evaluate(()=>document.querySelector('#pv').innerText);console.log('AI grade:',/78/.test(t1),'auto label?',t1.includes('자동 채점 점수'),'| aiuse',await p.textContent('#aiuse'));
aiMode='busy1';await p.click('#grade');await p.waitForTimeout(5000);console.log('busy retry ->',/\d+ \/ 100/.test(await p.evaluate(()=>document.querySelector('#pv').innerText)),(await p.evaluate(()=>document.querySelector('#pv').innerText)).includes('규칙 채점으로 대신'));aiMode='limit';await p.click('#grade');await p.waitForTimeout(1500);const t2=await p.evaluate(()=>document.querySelector('#pv').innerText);console.log('limit fallback:',t2.includes('10회를 모두 썼습니다'),t2.includes('규칙 채점으로 대신'),t2.includes('자동 채점 점수'));
// admin
await p.evaluate(()=>location.hash='#admin');await p.waitForTimeout(600);console.log('admin page:',await p.evaluate(()=>document.querySelector('#main h2')?.textContent+' / btn '+!!document.getElementById('admg')));
await p.click('#admg');await p.waitForTimeout(2000);
console.log('admin after google:',await p.evaluate(()=>({url:location.href,h:document.querySelector('#main h2')?.textContent,rows:document.querySelectorAll('.adm tbody tr').length,head:[...document.querySelectorAll('.adm th')].map(t=>t.textContent).join('|'),ai:document.querySelector('.adm tbody td:nth-child(5)')?.textContent})));
await p.screenshot({path:'admin_g.png'});
console.log('calls',[...new Set(calls)].join(' '));console.log('errs',JSON.stringify(errs));await b.close()})();
