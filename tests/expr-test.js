const ANA=require(process.argv[2]||'./ana_ext.js');
// 정면 교사: 포즈 33점, 얼굴 23점(FK 순서)
function frame(t,smile,talk,brow){const p=Array.from({length:33},()=>[0.5,0.5,0,0.1]);
 const set=(i,x,y)=>p[i]=[x,y,0,0.99];set(0,0.5,0.25);set(11,0.56,0.35);set(12,0.44,0.35);set(23,0.54,0.6);set(24,0.46,0.6);set(13,0.58,0.47);set(14,0.42,0.47);set(15,0.59,0.58);set(16,0.41,0.58);set(25,0.54,0.75);set(26,0.46,0.75);set(27,0.54,0.9);set(28,0.46,0.9);
 const fw=0.08,cx=0.5,cy=0.25;const F=[];const P=(x,y)=>[cx+x*fw,cy+y*fw/ (9/16),0];
 // FK: 1 nose,4,33,133,362,263,61,291,199,10,152,234,454,468,473,13,14,105,334,159,145,386,374
 const mw=smile?0.48:0.38, cl=smile?0.03:-0.005, mo=talk?0.09:0.01, bh=0.16+(brow||0);
 F[0]=P(0,0);F[1]=P(0,0.05);F[2]=P(-0.3,-0.2);F[3]=P(-0.1,-0.2);F[4]=P(0.1,-0.2);F[5]=P(0.3,-0.2);
 F[6]=P(-mw/2,0.3-cl);F[7]=P(mw/2,0.3-cl);F[8]=P(0,0.55);F[9]=P(0,-0.6);F[10]=P(0,0.7);F[11]=P(-0.5,0);F[12]=P(0.5,0);F[13]=P(-0.2,-0.2);F[14]=P(0.2,-0.2);
 F[15]=P(0,0.3-mo/2);F[16]=P(0,0.3+mo/2);F[17]=P(-0.2,-0.2-bh);F[18]=P(0.2,-0.2-bh);F[19]=P(-0.2,-0.23);F[20]=P(-0.2,-0.17);F[21]=P(0.2,-0.23);F[22]=P(0.2,-0.17);
 return {t,p,f:F,l:null,r:null}}
const run=(name,fn)=>{const fr=[];for(let k=0;k<240;k++)fr.push(fn(k));const R=ANA.analyze(fr,9/16,0.5,null,1280);const G=ANA.grade(R);console.log(name,JSON.stringify(R.expr),'grade',G.face)};
run('굳은 표정(입 다묾)',k=>frame(k*0.5,false,false,0));
run('말하며 가끔 미소',k=>frame(k*0.5,(k%20)<5,(k%4)<2,(k%10<3)?0.03:0));
run('자주 미소·표정 풍부',k=>frame(k*0.5,(k%10)<6,(k%3)<2,(k%6<3)?0.05:0));
