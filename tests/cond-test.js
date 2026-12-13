const {chromium}=require('playwright');const SP='/tmp/claude-0/-home-claude/d976d867-89b0-59f6-ba04-4ac0fc23c8aa/scratchpad/';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:430,height:900},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const ai=[];
await p.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:r.request().url().includes('mj_login')?'"11111111-2222-3333-4444-555555555555"':'{"ok":true}'}));
await p.route(/functions\/v1\/mj-ai/,r=>{const j=JSON.parse(r.request().postData());ai.push({mimes:(j.images||[]).map(i=>i.mime),head:j.input.slice(0,30)});
  const text=/옮겨 쓰세요/.test(j.input)?JSON.stringify({text:'중학교 1학년 국어 「설명하는 글 읽기」\n조건 1. 도입에서 학습 목표를 제시할 것\n조건 2. 학생 B(자폐성장애)에게 시각적 일과표를 활용할 것\n조건 3. 형성평가를 할 것'}):'{}';
  r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({text,used:2})})});
await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
await p.goto('http://localhost:8766/imyong2-practice/');await p.waitForTimeout(1000);await p.fill('#psid','ZZ90001');await p.fill('#ppin','1234');await p.click('#plf button');await p.waitForTimeout(800);
await p.evaluate(()=>location.hash='#demo');await p.waitForTimeout(800);
await p.selectOption('#dqp','k25');await p.waitForTimeout(300);console.log('PRESET',await p.textContent('#dqlist'));await p.fill('#dq','');await p.selectOption('#dqp','s27');console.log('PRESET2',(await p.textContent('#dqlist')).slice(0,80));await p.fill('#dq','');for(const f of ['cond/cond.docx','cond/form.hwp','cond/photo.jpg']){await p.setInputFiles(f.endsWith('.jpg')?'#dqc':'#dqf',SP+f);await p.waitForTimeout(2500);console.log(f,'->',await p.textContent('#dqm'))}
console.log('DQ:',(await p.inputValue('#dq')).replace(/\n/g,' | ').slice(0,400));console.log('LIST:',await p.textContent('#dqlist'));console.log('ai',JSON.stringify(ai),'errs',errs);
await p.evaluate(()=>document.getElementById('dq').scrollIntoView());await p.screenshot({path:SP+'cond/cond_ui.png'});await b.close()})();
