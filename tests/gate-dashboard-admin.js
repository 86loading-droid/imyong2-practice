const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const p=await ctx.newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));let admin=false;
const users=[{sid:'PROF01',uid:'aaaaaaaa-0000-0000-0000-000000000001',pin_plain:'9999',created:'2026-12-10T01:00:00Z',last_login:'2026-12-10T02:00:00Z',fails:0,admin:true,answers:0},{sid:'25B2004',uid:'11111111-2222-3333-4444-555555555555',pin_plain:'1234',created:'2026-12-09T01:00:00Z',last_login:'2026-12-10T01:30:00Z',fails:2,admin:false,answers:3},{sid:'24A1001',uid:'bbbbbbbb-0000-0000-0000-000000000002',pin_plain:null,created:'2026-12-08T01:00:00Z',fails:0,admin:false,answers:1}];
await p.route(/supabase\.co/,async r=>{const u=r.request().url();const body=JSON.parse(r.request().postData()||'{}');calls.push(u.split('/rpc/')[1]+(body.p_act?':'+body.p_act:''));let out='{"ok":true}';
 if(u.includes('mj_login'))out='"11111111-2222-3333-4444-555555555555"';else if(u.includes('mj_since'))out='{"now":"2026-12-10T02:00:00Z","rows":[]}';else if(u.includes('mj_admin')){if(!admin)out='{"ok":false,"err":"not_admin"}';else{if(body.p_act==='reset'){const t=users.find(x=>x.sid===body.p_target);t.pin_plain=null;t.reset=true}out=JSON.stringify({ok:true,users})}}
 r.fulfill({status:200,contentType:'application/json',body:out})});
await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
const U='http://localhost:8766/imyong2-practice/';
await p.goto(U+'#practice');await p.waitForTimeout(1000);
const g=await p.evaluate(()=>({hash:location.hash,gate:document.body.classList.contains('gate'),navVis:getComputedStyle(document.getElementById('nav')).display,form:!!document.getElementById('plf'),txt:document.querySelector('.gatebox h2')?.textContent,priv:document.body.innerText.includes('관리자)가 학생 비밀번호')}));console.log('1 gate',JSON.stringify(g));
await p.fill('#psid','25B2004');await p.fill('#ppin','1234');await p.click('#plf button');await p.waitForTimeout(1200);
console.log('2 after login',await p.evaluate(()=>({hash:location.hash,gate:document.body.classList.contains('gate'),nav:getComputedStyle(document.getElementById('nav')).display,h:document.querySelector('#main h2')?.textContent})));
await p.evaluate(()=>location.hash='#today');await p.waitForTimeout(800);
console.log('3 dash',await p.evaluate(()=>({cards:document.querySelectorAll('.dcard').length,admin:!!document.querySelector('.adm'),top:document.querySelector('.dash-top')?.innerText.replace(/\n/g,' | ')})));
await p.screenshot({path:'dash_student.png',fullPage:false});
// reload with saved cred -> booting then dashboard
admin=true;await p.reload();await p.waitForTimeout(150);const boot=await p.evaluate(()=>document.querySelector('#main')?.innerText.slice(0,40));await p.waitForTimeout(1500);
console.log('4 reload boot:',JSON.stringify(boot),'cards',await p.$$eval('.dcard',x=>x.length));
console.log('5 admin',await p.evaluate(()=>({rows:document.querySelectorAll('.adm tbody tr').length,pw:[...document.querySelectorAll('.adm tbody tr td:nth-child(2)')].map(t=>t.textContent).join(',')})));
await p.click('#admshow');console.log('6 show',await p.$$eval('.adm tbody tr td:nth-child(2)',t=>t.map(x=>x.textContent).join(',')));
await p.fill('#admq','25b');await p.waitForTimeout(200);console.log('7 search rows',await p.$$eval('.adm tbody tr',t=>t.length));
await p.fill('#admq','');await p.waitForTimeout(200);
await p.click('[data-rs="25B2004"]');console.log('8 armed',await p.textContent('[data-rs="25B2004"]'));await p.click('[data-rs="25B2004"]');await p.waitForTimeout(500);
console.log('9 reset',await p.textContent('#admmsg'),'|',await p.$$eval('.adm tbody tr td:nth-child(2)',t=>t.map(x=>x.textContent).join(',')));
await p.screenshot({path:'dash_admin.png',fullPage:true});
await p.click('#plo');await p.waitForTimeout(1000);console.log('10 logout gate',await p.evaluate(()=>document.body.classList.contains('gate')));
console.log('calls',calls.filter(c=>!c.startsWith('mj_since')).join(' '));console.log('errs',JSON.stringify(errs));await b.close()})();
