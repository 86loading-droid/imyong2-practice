const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SP='/tmp/claude-0/-home-claude/d976d867-89b0-59f6-ba04-4ac0fc23c8aa/scratchpad/';
const MP=SP+'mp/node_modules/@mediapipe/holistic/';
const mode=process.argv[2];
(async()=>{
const args=mode==='live'?['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+SP+'vid/cam.y4m','--use-file-for-fake-audio-capture='+SP+'vid/cam.wav','--autoplay-policy=no-user-gesture-required']:[];
const b=await chromium.launch({args});
const ctx=await b.newContext({viewport:{width:1280,height:900},permissions:['camera','microphone']});
const p=await ctx.newPage();const errs=[],logs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.text().startsWith('EXDBG'))console.log(m.text());if(m.type()==='error')logs.push(m.text().slice(0,200))});
await p.route(/supabase\.co/,r=>{const u=r.request().url();r.fulfill({status:200,contentType:'application/json',body:u.includes('mj_login')?'"11111111-2222-3333-4444-555555555555"':u.includes('mj_since')?'{"now":"2026-12-09T04:00:00Z","rows":[]}':'{"ok":true}'})});
let mpHits=0;
await p.route(/cdn\.jsdelivr\.net\/npm\/@mediapipe\/holistic@[^/]+\/(.+)$/,r=>{const f=r.request().url().match(/holistic@[^/]+\/([^?]+)/)[1];const fp=MP+f;mpHits++;if(!fs.existsSync(fp))return r.fulfill({status:404,body:''});
  const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.wasm')?'application/wasm':'application/octet-stream';r.fulfill({status:200,contentType:ct,headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(fp)})});
let aiBodies=[];await p.route(/functions\/v1\/mj-ai/,r=>{const j=JSON.parse(r.request().postData()||'{}');aiBodies.push({len:(j.input||'').length,imgs:(j.images||[]).length,head:(j.input||'').slice(0,40)});
 const sup=/언어적 지원/.test(j.input)&&/utter/.test(j.input);const stt=/받아쓰세요/.test(j.input);if(stt){aiBodies.push({stt:true,mimes:(j.images||[]).map(i=>i.mime),kb:(j.images||[]).map(i=>Math.round(i.data.length/1024))});return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({text:JSON.stringify({lines:[{t:'00:05',text:'여러분, 안녕하세요. 오늘은 자석에 붙는 물건을 찾아볼 거예요.'},{t:'00:12',text:'민수야, 이 클립을 자석에 대 볼까?'},{t:'00:19',text:'그렇지, 클립을 자석에 잘 붙였구나.'},{t:'00:25',text:'지우는 어떻게 생각해요?'},{t:'00:31',text:'선생님이 손을 잡아 줄게요. 같이 대 보자.'},{t:'00:40',text:'음 지우개는 붙지 않았어요. 왜 그럴까요?'}]}),used:4})})}
 const text=sup?JSON.stringify({utter:[{i:0,type:'설명'}],episodes:[{t:'00:12',kind:'언어',level:2,evidence:'민수야, 이 클립을 자석에 대 볼까'}],order:'최소-최대',fading:'있음',wait:'짧음',eval:{verbal:{g:3,c:'구체적 지시가 분명함'},physical:{g:2,c:'몸짓이 적음'},fit:{g:3,c:''},vexp:{g:3,c:''},pexp:{g:2,c:''}},fix:['학생 쪽으로 몸을 돌리기']}):JSON.stringify({areas:[{name:'도입·학습 목표',score:6,comment:'목표 제시 있음'}],conds:[{c:'도입에서 학습 목표 제시',met:'이행',ev:'00:05 오늘은 자석에 붙는 물건을 찾아볼 거예요'},{c:'학생 A에게 보조공학 활용',met:'미이행',ev:'보조공학 사용 장면 없음'}],strength:'목소리 명료',fix:'시선, 순회'});
 r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({text,used:3})})});
await p.route(/fonts\.googleapis|gstatic/,r=>r.abort());
await p.goto('http://localhost:8766/imyong2-practice/');await p.waitForTimeout(1200);
await p.fill('#psid','ZZ90001');await p.fill('#ppin','1234');await p.click('#plf button');await p.waitForTimeout(800);
await p.evaluate(()=>location.hash='#demo');await p.waitForTimeout(1500);
const btns=await p.evaluate(()=>({dcam:!document.getElementById('dcam').hidden,dvcl:!document.getElementById('dvcl').hidden,note:document.getElementById('dcamnote').textContent.slice(0,80)}));
console.log('buttons',JSON.stringify(btns));
const t0=Date.now();
if(mode==='file'){
  await p.fill('#dq','초등 3학년 과학 「자석의 성질」\n조건 1. 도입에서 학습 목표를 제시할 것\n조건 2. 학생 A에게 보조공학을 활용할 것');await p.selectOption('#dstep','1');await p.setInputFiles('#dvc',SP+''+(process.argv[3])+'');await p.waitForSelector('#dpick:not([hidden])',{timeout:120000});await p.waitForTimeout(800);if(process.env.TAP){const [tx,ty]=process.env.TAP.split(',').map(Number);const bb=await (await p.$('#dv')).boundingBox();const vw=await p.evaluate(()=>{const v=document.getElementById('dv');return v.videoWidth/v.videoHeight});const h=bb.width/vw;await p.mouse.click(bb.x+tx*bb.width,bb.y+(bb.height-h)/2+ty*h);console.log('tapped',tx,ty)}else await p.click('#dpickgo');
  await p.waitForFunction(()=>/분석을 마쳤|열지 못|불러오지 못/.test(document.getElementById('dmsg').textContent),null,{timeout:900000,polling:2000});
}else{
  await p.click('#dcam');
  await p.waitForFunction(()=>!document.getElementById('dlgo').disabled,null,{timeout:180000,polling:1000});
  console.log('ready after',((Date.now()-t0)/1000).toFixed(0),'s; frame note:',await p.textContent('#dlframe'));
  await p.screenshot({path:SP+'vid/live_ready.png'});
  await p.click('#dlgo');for(let i=0;i<10;i++){await p.waitForTimeout(3000);const o=await p.evaluate(()=>{const c=document.getElementById('dlov');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k+3]>0)n++;return n});console.log('t',(i+1)*3,'overlayPx',o,(await p.textContent('#dlframe')).slice(0,40))}
  console.log('clock',await p.textContent('#dlclock'));
  await p.screenshot({path:SP+'vid/live_rec.png'});
  await p.click('#dlstop');await p.waitForTimeout(3000);
}
console.log('elapsed',((Date.now()-t0)/1000).toFixed(0),'s msg:',await p.textContent('#dmsg'));
const r=await p.evaluate(()=>({res:document.getElementById('dres').innerText.slice(0,1500),beh:document.getElementById('dbeh').innerText.slice(0,600),ai:!document.getElementById('dai').hidden,sup:!document.getElementById('dsup').hidden}));
console.log(JSON.stringify(r,null,1));
await p.evaluate(()=>document.getElementById('dres').scrollIntoView());
await p.screenshot({path:SP+'vid/'+mode+'_result.png',fullPage:false});
if(mode==='file'){console.log('sttBtn visible',await p.isVisible('#dstt'),await p.textContent('#dsttm'));await p.evaluate(()=>document.getElementById('dtrd').open=true);await p.click('#dstt');await p.waitForFunction(()=>/받아쓴 문장|못|오류|받지/.test(document.getElementById('dsttm').textContent),null,{timeout:60000});console.log('STT',await p.textContent('#dsttm'));console.log('TXT',(await p.textContent('#dtxt')).slice(0,700));
 await p.click('#dsup');await p.waitForFunction(()=>document.getElementById('dsupr').innerText.length>30,null,{timeout:60000});
 await p.click('#dai');await p.waitForFunction(()=>document.getElementById('dair').innerText.length>30,null,{timeout:60000});
 console.log('SUP',(await p.textContent('#dsupr')).slice(0,300));console.log('AI10',(await p.textContent('#dair')).slice(0,600));console.log('aiBodies',JSON.stringify(aiBodies));}
console.log('mpHits',mpHits,'errs',errs.slice(0,5),'console',logs.slice(0,5));
await b.close()})();
