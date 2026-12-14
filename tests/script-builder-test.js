const {chromium}=require('playwright');const SP='/tmp/claude-0/-home-claude/d976d867-89b0-59f6-ba04-4ac0fc23c8aa/scratchpad/';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:430,height:900},isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:r.request().url().includes('mj_login')?'"11111111-2222-3333-4444-555555555555"':r.request().url().includes('mj_since')?'{"now":"2026-12-09T04:00:00Z","rows":[]}':'{"ok":true}'}));
await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
await p.goto('http://localhost:8766/imyong2-practice/');await p.waitForTimeout(1000);await p.fill('#psid','ZZ90001');await p.fill('#ppin','1234');await p.click('#plf button');await p.waitForTimeout(800);
await p.evaluate(()=>location.hash='#script');await p.waitForTimeout(800);
for(const id of ['26c1','x_s3','26c2','26c4']){await p.selectOption('#sbq',id);await p.waitForTimeout(300);
  console.log('\n##',id,await p.textContent('#sbdem'));
  const chips=await p.$$('#sbbank .chip');const rec=await p.$$eval('#sbbank .chip',bs=>bs.filter(b=>b.textContent.includes('●')).map(b=>b.dataset.slot+':'+b.dataset.k).slice(0,12));console.log('rec',rec.join(' | '));
  // click top recommended 2 per slot + 1 basis
  const slots=[...new Set(rec.map(r=>r.split(':')[0]))];for(const sl of slots){const ks=rec.filter(r=>r.startsWith(sl+':')).slice(0,sl==='basis'?1:2).map(r=>r.slice(sl.length+1));for(const k of ks){await p.click(`#sbbank .chip[data-slot="${sl}"][data-k="${k}"]`);await p.waitForTimeout(80)}}
  if(id==='26c1')await p.fill('#sbname','동규'),await p.waitForTimeout(100);
  console.log(await p.inputValue('#sbout'));console.log(await p.textContent('#sbstat'))}
await p.selectOption('#sbq','26c1');await p.click('#sbbank .chip[data-slot="d0"]');await p.click('#sbsave');await p.waitForTimeout(1500);
console.log('hash',await p.evaluate(()=>location.hash),'loadBtn',await p.isVisible('#sbload'));if(await p.isVisible('#sbload')){await p.click('#sbload');await p.waitForTimeout(300);console.log('ans:',(await p.inputValue('#ans')).slice(0,80))}
await p.evaluate(()=>location.hash='#script');await p.waitForTimeout(600);await p.screenshot({path:SP+'sb.png',fullPage:false});console.log('errs',errs);await b.close()})();
