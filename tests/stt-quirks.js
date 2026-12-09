const {chromium}=require('playwright');
const UA={android:'Mozilla/5.0 (Linux; Android 14; SM-X810) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
desk:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
ios:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
kakao:'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 KAKAOTALK 10.9.0'};
const cases=[['안드로이드 기본','android','normal'],['데스크톱 사이트 보기(태블릿)','desk','normal'],['resultIndex 어긋남','android','badIndex'],['확정 없이 끝남','android','noFinal'],['연속 누적 결과(중복 위험)','desk','cumulative'],['아이폰 사파리','ios','normal'],['권한 거부','android','denied'],['카카오톡 안 브라우저','kakao','normal']];
(async()=>{const b=await chromium.launch();const out=[];
for(const [name,ua,mode] of cases){
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:ua!=='desk',hasTouch:true,userAgent:UA[ua]});
 await ctx.addInitScript(m=>{window.__mode=m;const said=['첫째 민수의 문제점은 참여가 어렵다는 것입니다','둘째 해결 방안으로 그림 카드를 쓰겠습니다'];
  class F{constructor(){window.__made=(window.__made||0)+1;this.cont=null}start(){const me=this;window.__starts=(window.__starts||0)+1;if(m==='denied'){setTimeout(()=>{me.onerror&&me.onerror({error:'not-allowed'});me.onend&&me.onend()},30);return}
   setTimeout(()=>{me.onstart&&me.onstart();window.__cont=me.continuous;const n=window.__starts;
    if(n>2){setTimeout(()=>me.onend&&me.onend(),300);return}
    const t=said[n-1];const ev=(list,ri)=>me.onresult&&me.onresult({resultIndex:ri,results:list});const R=(tx,f)=>Object.assign([{transcript:tx}],{isFinal:f});
    if(m==='badIndex'){ev([R(t.slice(0,8),false)],5);setTimeout(()=>ev([R(t,true)],5),80)}
    else if(m==='noFinal'){ev([R(t.slice(0,8),false)],0);setTimeout(()=>ev([R(t,false)],0),80)}
    else if(m==='cumulative'){if(n>1){setTimeout(()=>me.onend&&me.onend(),100);return}ev([R(said[0],true)],0);setTimeout(()=>ev([R(said[0],true),R(said[1],true)],0),80);setTimeout(()=>ev([R(said[0],true),R(said[1],true)],1),160)}
    else {ev([R(t.slice(0,8),false)],0);setTimeout(()=>ev([R(t,true)],0),80)}
    setTimeout(()=>me.onend&&me.onend(),250)},30)}stop(){setTimeout(()=>this.onend&&this.onend(),30)}abort(){}}
  window.webkitSpeechRecognition=F;window.SpeechRecognition=F},mode);
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/supabase\.co/,r=>{const u=r.request().url();r.fulfill({status:200,contentType:'application/json',body:u.includes('mj_login')?'"11111111-2222-3333-4444-555555555555"':u.includes('mj_since')?'{"now":"2026-12-09T06:00:00Z","rows":[]}':'{"ok":true}'})});
 await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
 await p.goto('http://localhost:8766/imyong2-practice/');await p.waitForTimeout(900);
 console.error('case',name);const hint=(await p.textContent('#pt'))||'';
 await p.click('#mic');await p.waitForTimeout(1400);
 if(await p.evaluate(()=>!document.getElementById('mic').hidden&&document.getElementById('mic').textContent.includes('멈춤')))await p.click('#mic');await p.waitForTimeout(400);
 const ans=await p.inputValue('#ans');const info=await p.evaluate(()=>({starts:window.__starts,made:window.__made,cont:window.__cont}));
 if(mode==='denied'){const hid=await p.evaluate(()=>document.getElementById('mic').hidden);if(!hid){await p.click('#mic');await p.waitForTimeout(300)}}
 const info2=await p.evaluate(()=>window.__starts);
 const dup=(ans.match(/첫째 민수/g)||[]).length;
 out.push(`${name}: 글자「${ans.slice(0,60)}」(${ans.length}자, 첫 문장 ${dup}번) 시작 ${info.starts}회/객체 ${info.made}개 continuous=${info.cont} ${mode==='denied'?'재클릭 후 시작 '+info2+'회 안내「'+(await p.textContent('#pt')).slice(0,40)+'」':''}${hint?' 첫 안내「'+hint.slice(0,30)+'」':''} 오류 ${errs.length}`);
 await ctx.close()}
console.log(out.join('\n'));await b.close()})();
