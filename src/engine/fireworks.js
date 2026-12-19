/*
 * The fireworks deck: a small wooden platform at the edge of the pond, a string of firecrackers to light,
 * and a hanabi show that ends with their name in the sky.
 * Every spark is moved by the graphics card from its launch values, so a full sky costs very little.
 */
import * as THREE from 'three';

const ANGLE=.47, FAR=17.6;                          /* where the deck stands, measured from the blossom tree */
export const CX=Math.cos(ANGLE)*FAR, CZ=Math.sin(ANGLE)*FAR;
const DX=-Math.cos(ANGLE), DZ=-Math.sin(ANGLE);     /* the way it faces: over the pond */
const TURN=Math.atan2(DX,DZ), COS=Math.cos(TURN), SIN=Math.sin(TURN);
const TOP=.24, W=2.3, BACK=-1.7, FRONT=1.7;
const local=function(x,z){var a=x-CX,b=z-CZ;return [a*COS-b*SIN,a*DX+b*DZ]};
/* the walk from the bridge path to the deck, as points to pass through */
export const WALK=[[19.6,0],[19.9,2.6],[CX-DX*4.5,CZ-DZ*4.5],[CX-DX*.5,CZ-DZ*.5]];
export const FACING=Math.atan2(-DX,-DZ);
/* ground that plants must leave free */
export function nearDeck(x,z,m){
  if(x*x+z*z<14.9*14.9)return false; var l=local(x,z);
  return (Math.abs(l[0])<W+.5+m&&l[1]>BACK-.9-m&&l[1]<4)||(x>18.4-m*.6&&x<20.6+m*.6&&z>-.2&&z<10.4)||Math.hypot(x-CX+DX*3,z-CZ+DZ*3)<1.4+m*.6;
}

const GOLD=[1,.7,.32], PINK=[1,.42,.66], BLUE=[.4,.66,1], GREEN=[.45,1,.6], VIOLET=[.74,.5,1], RED=[1,.3,.26], WHITE=[1,.94,.84];

export function createDeck(K){
var M=K.M,merge=K.merge,vmat=K.vmat,mat=K.mat,col=K.col,glow=K.glow,haloTex=K.haloTex,LOW=K.LOW;
var G=new THREE.Group(); G.position.set(CX,0,CZ); G.rotation.y=TURN; K.scene.add(G); G.updateMatrixWorld(true);
var S={on:false,t:-1,seen:false,flash:0,tint:[1,1,1]}, r=K.rng(61);

/* ---------- the deck, dressed for a summer festival ---------- */
/* grain, weave and stone drawn in the shader, in the deck's own coordinates */
function skin(m,code,h){
  m.onBeforeCompile=function(sh){
    sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    var f='varying vec3 vP;\n'+K.N3+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code);
    if(h&&!LOW)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float hh='+h+';vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(dt)*normal-gr);}');
    sh.fragmentShader=f};
  m.customProgramCacheKey=function(){return 'deck'+code+(h||'')};return m;
}
var AX=['vec3(vP.x,vP.y,vP.z)','vec3(vP.y,vP.x,vP.z)','vec3(vP.z,vP.x,vP.y)'];
function woodSkin(m,k,soft){return skin(m,'vec3 wv='+AX[k]+';float wo=n3(vec3(wv.x*1.2,wv.yz*4.));float gr=n3(vec3(wv.x*.8,wv.yz*36.+wo*4.5));'+(LOW?'float fi=gr;':'float fi=n3(vec3(wv.x*5.,wv.yz*110.));')+(soft?'diffuseColor.rgb*=.82+.2*gr+.12*fi;':'diffuseColor.rgb*=.55+.62*gr+.24*fi;'),soft?'gr*.0008':'gr*.003+fi*.0012')}
function lists(){return {ax:[[],[],[]]}}
function build(t,opts,soft){t.ax.forEach(function(L,k){if(L.length)solid(merge(L),woodSkin(vmat(opts),k,soft))})}
function solid(g,m,x,y,z){var o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=o.receiveShadow=true;if(K.env&&m.isMeshStandardMaterial){m.envMap=K.env;m.envMapIntensity=.28}G.add(o);return o}
function ctex(w,h,f){var c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);var t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
function V(a){return a.map(function(q){return new THREE.Vector2(q[0],q[1])})}
var KANJI='"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Sans CJK JP","Noto Sans JP",serif';
var flames=[], flags=[];
(function(){
  var T=lists(),R=lists(),P=[],St=[],Pl=[],i,k;
  var wood=col(0x6e4a32),dark=col(0x3e2a20),red=col(0x8f2c1e),gold=col(0xb58c3e),blk=col(0x17120f),iron=col(0x1b1a1c),straw=col(0xa88a52),stone=col(0x5e6070);
  function box(L,w,h,d,x,y,z,c,ry,rz){L.ax[w>=h&&w>=d?0:h>=d?1:2].push([new THREE.BoxGeometry(w,h,d),M(x,y,z,0,ry||0,rz||0),c])}
  function cyl(L,r0,r1,h,x,y,z,c,n){L.push([new THREE.CylinderGeometry(r1,r0,h,n||14),M(x,y,z),c])}
  /* raked sand underneath, fading into the grass */
  var sand=ctex(512,512,function(g,w,h){var q=K.rng(8),im=g.createImageData(w,h);for(var y=0;y<h;y++)for(var x=0;x<w;x++){var dx=(x-w/2)/(w/2),dy=(y-h/2)/(h/2),d=Math.sqrt(dx*dx+dy*dy)+.06*Math.sin(Math.atan2(dy,dx)*7)+.04*Math.sin(Math.atan2(dy,dx)*17),n=q(),v=150+n*70-26*(.5+.5*Math.sin(d*64)),j=(y*w+x)*4;im.data[j]=v;im.data[j+1]=v*.9;im.data[j+2]=v*.76;im.data[j+3]=255*Math.max(0,Math.min(1,(1-d)*5-n*.5))}g.putImageData(im,0,0)});
  var sm=new THREE.Mesh(new THREE.PlaneGeometry(8.6,8.6),mat(0x6a5c4c,{map:sand,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));sm.rotation.x=-Math.PI/2;sm.position.set(0,.016,-.75);sm.receiveShadow=true;G.add(sm);

  /* floor on stone footings, with a framed edge and two stone steps */
  for(i=0;i<21;i++){var v=.78+r()*.4;box(T,.214,.05,3.46,-2.2+i*.22,TOP-.025,0,K.rgb(wood.r*v,wood.g*v,wood.b*v))}
  [-1.74,1.74].forEach(function(z){box(T,4.72,.15,.07,0,TOP-.075,z,dark)});[-2.33,2.33].forEach(function(x){box(T,.07,.15,3.5,x,TOP-.075,0,dark)});
  [-2.1,-.7,.7,2.1].forEach(function(x,n){[-1.6,0,1.6].forEach(function(z,m){St.push([K.blob(.2,2,.18,1.4,n*3+m),M(x,.04,z,0,n,0,1,.6,1),stone])})});
  St.push([new THREE.BoxGeometry(2.1,.12,.46),M(0,.06,-2.02),stone],[new THREE.BoxGeometry(1.7,.06,.42),M(0,.03,-2.5),stone]);

  /* rail towards the water */
  [-2.25,-1.12,0,1.12,2.25].forEach(function(x){box(R,.085,.78,.085,x,TOP+.39,1.66,red);box(R,.11,.035,.11,x,TOP+.79,1.66,blk);Pl.push([new THREE.LatheGeometry(V([[0,0],[.04,0],[.052,.02],[.03,.045],[.05,.085],[.04,.13],[.012,.165],[0,.17]]),14),M(x,TOP+.805,1.66),gold])});
  box(R,4.62,.06,.075,0,TOP+.7,1.66,red);box(R,4.6,.045,.045,0,TOP+.4,1.66,red);box(R,4.6,.045,.045,0,TOP+.16,1.66,red);

  /* four poles */
  [[-2.25,-1.6],[2.25,-1.6],[-2.25,1.6],[2.25,1.6]].forEach(function(q){R.ax[1].push([new THREE.CylinderGeometry(.048,.06,3.2,14),M(q[0],TOP+1.6,q[1]),dark]);cyl(Pl,.075,.07,.1,q[0],TOP+.05,q[1],iron);cyl(Pl,.056,.054,.06,q[0],TOP+3.0,q[1],gold);Pl.push([new THREE.SphereGeometry(.075,16,12),M(q[0],TOP+3.24,q[1]),gold])});

  /* ribbed paper lanterns, each marked "festival" */
  var lt=ctex(512,256,function(g,w,h){var q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#e2793c');q.addColorStop(.25,'#ffd596');q.addColorStop(.6,'#ffe9c0');q.addColorStop(1,'#e08a48');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#b92c20';g.fillRect(0,0,w,34);g.fillRect(0,h-34,w,34);g.font='600 118px '+KANJI;g.textAlign='center';g.fillStyle='#a5211a';[w*.25,w*.75].forEach(function(x){g.fillText('祭',x,h/2+42)});g.fillStyle='rgba(95,40,15,.38)';for(var y=6;y<h;y+=15)g.fillRect(0,y,w,2)});
  var prof=[],LN=LOW?16:30;for(i=0;i<=LN;i++){var t=i/LN,rr=.075+.1*Math.pow(Math.sin(Math.PI*t),.55)+.004*Math.cos(t*Math.PI*2*15);prof.push([rr,-.2+t*.4])}
  var at2=[],cord=[];
  [[-2.25,-1.6,2.25,-1.6,5],[-2.25,-1.6,-2.25,1.6,3],[2.25,-1.6,2.25,1.6,3]].forEach(function(q){var pt=function(t){return K.vec(q[0]+(q[2]-q[0])*t,TOP+3.02-Math.sin(Math.PI*t)*.34,q[1]+(q[3]-q[1])*t)};for(k=0;k<14;k++)cord.push(K.seg(pt(k/14),pt((k+1)/14),.007,.007,blk,5));for(k=0;k<q[4];k++){var c=pt((k+.5)/q[4]);at2.push([c.x,c.y-.31,c.z,k*1.7])}});
  var lm=new THREE.InstancedMesh(new THREE.LatheGeometry(V(prof),LOW?18:30),new THREE.MeshBasicMaterial({map:lt,color:0xa09488}),at2.length);
  at2.forEach(function(a,n){lm.setMatrixAt(n,M(a[0],a[1],a[2],0,a[3]+TURN,0));cyl(cord,.078,.078,.035,a[0],a[1]+.21,a[2],blk);cyl(cord,.078,.078,.035,a[0],a[1]-.21,a[2],blk);cyl(cord,.004,.004,.12,a[0],a[1]+.28,a[2],blk,4);cord.push([new THREE.ConeGeometry(.02,.11,8),M(a[0],a[1]-.29,a[2]),red]);halo(0xffa050,.95,.2,a[0],a[1],a[2])});
  lm.frustumCulled=false;G.add(lm);solid(merge(cord),vmat({roughness:.5}));

  /* bench spread with red felt, under a striped canopy */
  box(T,1.42,.06,.56,-1.38,TOP+.4,-1.12,wood);[-2.0,-.76].forEach(function(x){[-1.33,-.91].forEach(function(z){box(T,.06,.38,.06,x,TOP+.19,z,dark)})});box(T,1.24,.05,.05,-1.38,TOP+.14,-1.12,dark);
  var felt=skin(vmat({roughness:1,side:THREE.DoubleSide}),'diffuseColor.rgb*=.78+.2*n3(vP*140.)+.16*n3(vP*9.);','n3(vP*120.)*.0012'), fc=col(0xa3231c), F=[];
  F.push([new THREE.BoxGeometry(1.14,.014,.6),M(-1.38,TOP+.438,-1.12),fc],[new THREE.BoxGeometry(1.14,.2,.01),M(-1.38,TOP+.345,-.822),fc],[new THREE.BoxGeometry(1.14,.2,.01),M(-1.38,TOP+.345,-1.418),fc]);solid(merge(F),felt);
  var cn=ctex(512,256,function(g,w,h){for(var n=0;n<12;n++){g.fillStyle=n%2?'#e9dfcd':'#b02a20';g.fillRect(n*w/12,0,w/12+1,h)}var q=K.rng(2);for(n=0;n<2600;n++){g.fillStyle='rgba(0,0,0,'+q()*.07+')';g.fillRect(q()*w,q()*h,1+q()*6,1)}});
  var cg=new THREE.PlaneGeometry(1.7,1.35,24,10),cp=cg.attributes.position;for(i=0;i<cp.count;i++){var cx=cp.getX(i),cy=cp.getY(i);cp.setXYZ(i,cx,-.16*(1-Math.pow(cx/.85,2))*.5-.1*Math.sin((cy/1.35+.5)*Math.PI)+.2*(cy/1.35),-cy)}cg.computeVertexNormals();
  var cm=mat(0xb4aca4,{map:cn,side:THREE.DoubleSide,roughness:1});solid(cg,cm,-1.42,TOP+2.42,-1.0);
  var vg=new THREE.PlaneGeometry(1.7,.2,48,3),vp=vg.attributes.position;for(i=0;i<vp.count;i++){var x0=vp.getX(i),y0=vp.getY(i);if(y0<-.09)vp.setY(i,y0+.06*Math.abs(Math.cos((x0/1.7+.5)*Math.PI*12)));vp.setZ(i,.012*Math.sin(x0*22))}vg.computeVertexNormals();solid(vg,cm,-1.42,TOP+2.22,-.325);
  [-.61].forEach(function(x){R.ax[1].push([new THREE.CylinderGeometry(.028,.034,2.4,12),M(x,TOP+1.2,-.36),dark],[new THREE.CylinderGeometry(.028,.034,2.62,12),M(x,TOP+1.31,-1.64),dark])});R.ax[1].push([new THREE.CylinderGeometry(.028,.034,2.4,12),M(-2.25,TOP+1.2,-.36),dark]);
  /* tea, three-colour dango and a paper fan */
  var tr=[],cup=col(0x9a8f7c);box(T,.46,.018,.3,-1.0,TOP+.455,-1.1,col(0x2a1510));box(T,.46,.03,.012,-1.0,TOP+.465,-.955,col(0x2a1510));box(T,.46,.03,.012,-1.0,TOP+.465,-1.245,col(0x2a1510));
  [[-1.14,-1.04],[-1.12,-1.17]].forEach(function(q){tr.push([new THREE.LatheGeometry(V([[0,.004],[.022,.004],[.026,0],[.036,.03],[.038,.066],[.033,.066],[.03,.03],[0,.018]]),20),M(q[0],TOP+.464,q[1]),cup],[new THREE.CylinderGeometry(.032,.032,.002,16),M(q[0],TOP+.516,q[1]),col(0x55682a)])});
  tr.push([new THREE.CylinderGeometry(.1,.07,.016,24),M(-.9,TOP+.472,-1.1),col(0x8a847a)]);[-.03,.03].forEach(function(z,n){tr.push([new THREE.CylinderGeometry(.003,.003,.2,5),M(-.9,TOP+.5,-1.1+z,0,n*.2,Math.PI/2),straw]);[0xd88a9a,0xd8d0bc,0x8aa860].forEach(function(c,m){tr.push([new THREE.SphereGeometry(.022,14,10),M(-.945+m*.042,TOP+.5,-1.1+z-(m-1)*.008*n),col(c)])})});
  solid(merge(tr),vmat({roughness:.35,side:THREE.DoubleSide}));
  var fan=new THREE.Mesh(new THREE.CircleGeometry(.13,28),mat(0xffffff,{side:THREE.DoubleSide,roughness:.9,map:ctex(256,256,function(g,w,h){g.fillStyle='#24406c';g.fillRect(0,0,w,h);g.strokeStyle='#e8e0d0';g.lineWidth=5;for(var y=0;y<7;y++)for(var x=0;x<7;x++)for(var n=1;n<4;n++){g.beginPath();g.arc(x*44+(y%2)*22,250-y*24,n*7,Math.PI,0);g.stroke()}g.fillStyle='#d84030';g.beginPath();g.arc(176,78,36,0,7);g.fill()})}));fan.position.set(-1.62,TOP+.46,-1.1);fan.rotation.set(-Math.PI/2+.05,0,.6);G.add(fan);cyl(Pl,.006,.006,.001,0,-1,0,straw,4);box(T,.012,.008,.2,-1.7,TOP+.455,-.95,straw,.6);

  /* taiko drum on its stand */
  var dx=1.72,dy=TOP+.78,dz=-1.02,tk=lists(),sk=[];
  var bar=new THREE.LatheGeometry(V([[.3,-.27],[.355,-.2],[.385,-.08],[.39,0],[.385,.08],[.355,.2],[.3,.27]]),40);tk.ax[1].push([bar,new THREE.Matrix4().identity(),col(0x7a2a1a)]);
  var dm=new THREE.Group();dm.position.set(dx,dy,dz);dm.rotation.set(0,-.75,0);G.add(dm);var body=new THREE.Mesh(merge(tk.ax[1]),woodSkin(vmat({roughness:.28,side:THREE.DoubleSide}),1,true));body.rotation.z=Math.PI/2;body.castShadow=true;if(K.env){body.material.envMap=K.env;body.material.envMapIntensity=.45}dm.add(body);
  [-1,1].forEach(function(s){sk.push([new THREE.CylinderGeometry(.305,.315,.03,40),M(s*.275,0,0,0,0,Math.PI/2),col(0x9c8a68)]);for(var n=0;n<22;n++){var a=n/22*6.283;sk.push([new THREE.SphereGeometry(.016,8,6),M(s*.245,Math.cos(a)*.326,Math.sin(a)*.326),iron])}});
  [0,1,2].forEach(function(n){var a=n*2.094;sk.push([new THREE.TorusGeometry(.075,.02,8,16,2.6),M(-.293,Math.cos(a)*.07,Math.sin(a)*.07,0,Math.PI/2,a),blk])});
  var dsk=new THREE.Mesh(merge(sk),vmat({roughness:.6}));dsk.castShadow=true;dm.add(dsk);
  var ds=lists();[-1,1].forEach(function(s){box(ds,.06,.92,.07,s*.17,-.36,.3,dark,0,s*.42);box(ds,.06,.92,.07,s*.17,-.36,-.3,dark,0,s*.42);box(ds,.05,.05,.66,s*.3,-.68,0,dark)});ds.ax.forEach(function(L,n){if(!L.length)return;var o=new THREE.Mesh(merge(L),woodSkin(vmat({roughness:.6}),n));o.castShadow=true;dm.add(o)});
  [0,1].forEach(function(n){var b=new THREE.Mesh(new THREE.CylinderGeometry(.014,.016,.4,10),woodSkin(mat(0xb08a5a),1,true));b.position.set(dx-.1+n*.07,dy+.405,dz+.02+n*.05);b.rotation.set(Math.PI/2,0,.5+n*.35);G.add(b)});

  /* the gate the firecrackers hang from */
  [1.08,2.02].forEach(function(x){R.ax[1].push([new THREE.CylinderGeometry(.045,.055,2.4,16),M(x,TOP+1.2,.75,0,0,(1.55-x)*-.05),red]);cyl(Pl,.07,.066,.16,x+(x<1.5?-.03:.03),TOP+.08,.75,blk,16)});
  for(i=0;i<14;i++){var u=(i+.5)/14*2-1;R.ax[0].push([new THREE.BoxGeometry(.104,.075,.12),M(1.55+u*.7,TOP+2.42+.075*u*u,.75,0,0,u*.2),red],[new THREE.BoxGeometry(.106,.03,.15),M(1.55+u*.71,TOP+2.472+.077*u*u,.75,0,0,u*.2),blk])}
  box(R,1.16,.06,.06,1.55,TOP+2.14,.75,red);box(R,.05,.26,.05,1.55,TOP+2.28,.75,red);
  /* straw rope with paper streamers */
  for(i=0;i<26;i++){var w0=i/26*2-1,w1=(i+1)/26*2-1,ry0=function(u){return TOP+2.06-.1*(1-u*u)};for(k=0;k<2;k++){var ph=k*Math.PI,f0=w0*22+ph,f1=w1*22+ph,rd=.014;Pl.push(K.seg(K.vec(1.55+w0*.44,ry0(w0)+Math.cos(f0)*rd,.75+Math.sin(f0)*rd),K.vec(1.55+w1*.44,ry0(w1)+Math.cos(f1)*rd,.75+Math.sin(f1)*rd),.013,.013,straw,6))}}
  [-.34,.34].forEach(function(u){for(k=0;k<4;k++)P.push([new THREE.PlaneGeometry(.06,.075),M(1.55+u+(k%2?.022:-.022),TOP+1.95-k*.062,.755,0,0,k%2?.5:-.5),col(0xa09a90)])});

  /* bamboo mortars in a rack, and a crate of paper shells */
  var bam=col(0x74864a),bd=col(0x55652f);
  [[-2.0,.66],[-1.77,.78],[-1.54,.6],[-1.31,.7]].forEach(function(q,n){var x=q[0],h=q[1];P.push([new THREE.CylinderGeometry(.082,.086,h,22,1,true),M(x,TOP+h/2,1.22),bam],[new THREE.CylinderGeometry(.068,.068,h-.02,18,1,true),M(x,TOP+h/2,1.22),bd],[new THREE.TorusGeometry(.075,.008,6,22),M(x,TOP+h,1.22,Math.PI/2),col(0xa8a870)]);[.3,.68].forEach(function(f){P.push([new THREE.TorusGeometry(.086,.008,6,22),M(x,TOP+h*f,1.22,Math.PI/2),bd])});for(k=0;k<3;k++)P.push([new THREE.TorusGeometry(.09,.008,6,20),M(x,TOP+.4+k*.015,1.22,Math.PI/2+.04),straw])});
  [1.1,1.34].forEach(function(z){box(T,.96,.06,.025,-1.655,TOP+.3,z,dark)});[-2.14,-1.17].forEach(function(x){box(T,.04,.36,.28,x,TOP+.18,1.22,dark)});box(T,1,.03,.28,-1.655,TOP+.015,1.22,dark);
  [[-.62,1.06],[-.62,1.4]].forEach(function(q){box(T,.5,.2,.02,q[0],TOP+.1,q[1],wood)});[-.87,-.37].forEach(function(x){box(T,.02,.2,.36,x,TOP+.1,1.23,wood)});box(T,.5,.015,.36,-.62,TOP+.01,1.23,wood);
  [[-.75,1.15,0],[-.6,1.16,1],[-.48,1.28,2],[-.72,1.31,1],[-.6,1.3,0],[-.66,1.22,2]].forEach(function(q,n){var y=TOP+(n===5?.25:.13);P.push([new THREE.SphereGeometry(.075,20,14),M(q[0],y,q[1]),col([0xa8845a,0x96744c,0xb29068][q[2]])],[new THREE.TorusGeometry(.0755,.006,6,28),M(q[0],y,q[1],Math.PI/2,n),red],[new THREE.TorusGeometry(.0755,.006,6,28),M(q[0],y,q[1],0,n,0),red],[new THREE.CylinderGeometry(.004,.004,.06,5),M(q[0],y+.1,q[1]),straw])});
  /* a pail of water, always kept by */
  for(i=0;i<18;i++){var a3=i/18*6.283;T.ax[1].push([new THREE.BoxGeometry(.046,.26,.016),M(2.0+Math.sin(a3)*.13,TOP+.13,.1+Math.cos(a3)*.13,0,a3),K.rgb(.42+r()*.1,.3+r()*.06,.2)])}[.06,.2].forEach(function(y){Pl.push([new THREE.TorusGeometry(.139,.007,6,30),M(2.0,TOP+y,.1,Math.PI/2),gold])});Pl.push([new THREE.CylinderGeometry(.122,.122,.01,24),M(2.0,TOP+.2,.1),col(0x16263a)]);

  /* tall banners either side of the way in */
  var ft=ctex(160,720,function(g,w,h){g.fillStyle='#efe6d6';g.fillRect(0,0,w,h);var q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#b3261c');q.addColorStop(.2,'#b3261c');q.addColorStop(.21,'rgba(179,38,28,0)');g.fillStyle=q;g.fillRect(0,0,w,h);
    g.strokeStyle='#f4d89a';g.lineCap='round';for(var n=0;n<16;n++){var a=n/16*6.283;g.lineWidth=4;g.beginPath();g.moveTo(w/2+Math.cos(a)*14,74+Math.sin(a)*14);g.lineTo(w/2+Math.cos(a)*44,74+Math.sin(a)*44);g.stroke();g.beginPath();g.arc(w/2+Math.cos(a)*54,74+Math.sin(a)*54,3.4,0,7);g.fillStyle='#f4d89a';g.fill()}
    g.fillStyle='#1f2d4c';g.font='600 104px '+KANJI;g.textAlign='center';'花火大会'.split('').forEach(function(c,n){g.fillText(c,w/2,256+n*112)});
    g.fillStyle='#24406c';g.fillRect(0,h-58,w,58);g.strokeStyle='#e8e0d0';g.lineWidth=3;for(var y=0;y<3;y++)for(var x=0;x<7;x++)for(n=1;n<4;n++){g.beginPath();g.arc(x*30+(y%2)*15,h+4-y*17,n*5,Math.PI,0);g.stroke()}});
  var fm=mat(0xa8a098,{map:ft,side:THREE.DoubleSide,roughness:1});
  [-2.8,2.8].forEach(function(x,n){R.ax[1].push([new THREE.CylinderGeometry(.022,.032,3.9,12),M(x,1.95,-2.35),col(0x7a6a44)]);R.ax[0].push([new THREE.CylinderGeometry(.012,.012,.62,8),M(x-Math.sign(x)*.28,3.78,-2.35,0,0,Math.PI/2),dark]);Pl.push([new THREE.SphereGeometry(.045,14,10),M(x,3.93,-2.35),gold]);St.push([K.blob(.2,2,.2,1.4,n+30),M(x,.06,-2.35,0,0,0,1,.7,1),stone]);
    var g=new THREE.PlaneGeometry(.56,2.5,5,18);g.translate(0,-1.25,0);var o=new THREE.Mesh(g,fm);o.position.set(x-Math.sign(x)*.31,3.76,-2.35);o.rotation.y=Math.PI;o.castShadow=o.receiveShadow=true;G.add(o);flags.push({g:g,s:Math.sign(x),p:n*2})});

  /* fire baskets on tripods */
  var ftex=ctex(128,192,function(g,w,h){for(var n=0;n<3;n++){var k=1-n*.28,q=g.createRadialGradient(w/2,h*.7,2,w/2,h*.6,w*.62*k);q.addColorStop(0,['rgba(255,120,30,.9)','rgba(255,190,70,.9)','rgba(255,244,200,.95)'][n]);q.addColorStop(1,'rgba(255,60,10,0)');g.fillStyle=q;g.beginPath();g.moveTo(w/2,h*(.04+n*.2));g.bezierCurveTo(w*(.5+.2*k),h*.34,w*(.5+.5*k),h*.56,w*(.5+.4*k),h*.8);g.bezierCurveTo(w*(.5+.3*k),h*.98,w*(.5-.3*k),h*.98,w*(.5-.4*k),h*.8);g.bezierCurveTo(w*(.5-.5*k),h*.56,w*(.5-.14*k),h*.4,w/2,h*(.04+n*.2));g.fill()}});
  [-1.5,1.5].forEach(function(x,n){var z=-2.95,y=.98;for(k=0;k<3;k++){var a=k*2.094+.5;Pl.push(K.seg(K.vec(x+Math.cos(a)*.3,0,z+Math.sin(a)*.3),K.vec(x-Math.cos(a)*.08,y,z-Math.sin(a)*.08),.016,.014,iron,6))}
    [0,.11,.24].forEach(function(h,m){Pl.push([new THREE.TorusGeometry(.13+m*.045,.011,6,26),M(x,y+h-.04,z,Math.PI/2),iron])});for(k=0;k<10;k++){a=k*.628;Pl.push(K.seg(K.vec(x+Math.cos(a)*.11,y-.06,z+Math.sin(a)*.11),K.vec(x+Math.cos(a)*.225,y+.22,z+Math.sin(a)*.225),.008,.008,iron,5))}
    for(k=0;k<6;k++)T.ax[0].push([new THREE.CylinderGeometry(.028,.032,.34,7),M(x+(k%3-1)*.05,y+.04+Math.floor(k/3)*.05,z,Math.PI/2*(k%2),k,1.45),col(0x2a1a12)]);
    [[0,0,.5,.78],[-.06,.03,.36,.56],[.07,-.02,.34,.5]].forEach(function(q,m){var s=new THREE.Sprite(new THREE.SpriteMaterial({map:ftex,color:0xd8a088,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8}));s.center.set(.5,.1);s.position.set(x+q[0],y+.03,z+q[1]);s.scale.set(q[2],q[3],1);G.add(s);flames.push({s:s,w:q[2],h:q[3],p:n*3+m*1.9,f:7+m*2.3})});
    halo(0xff8a3a,2.4,.3,x,y+.3,z);flames.push({halo:G.children[G.children.length-1],p:n*4,f:9});
    var gl=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),new THREE.MeshBasicMaterial({map:haloTex,color:0xff7a30,blending:THREE.AdditiveBlending,transparent:true,opacity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));gl.rotation.x=-Math.PI/2;gl.position.set(x,.03,z);G.add(gl)});

  /* stepping stones from the bridge */
  for(i=0;i<9;i++){var b=K.blob(.44,2,.16,1.4,i*2.1+3);b.scale(1,.16,.8);var p=i<7?[19.75+(i%2?.12:-.12),1.1+i*1.25]:[CX-DX*(5.4-(i-6)*1.02),CZ-DZ*(5.4-(i-6)*1.02)],l=local(p[0],p[1]);St.push([b,M(l[0],.04,l[1]),stone])}
  build(T,{roughness:.8});build(R,{roughness:.34},true);solid(merge(St),skin(vmat({roughness:.95}),'float s1=n3(vP*7.),s2=n3(vP*36.);diffuseColor.rgb*=.5+.5*s1+.3*s2;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.7,1.1,.72),smoothstep(.6,.8,n3(vP*2.6))*.6);','s1*.006+s2*.003'));
  solid(merge(P),vmat({roughness:.6,side:THREE.DoubleSide}));solid(merge(Pl),vmat({roughness:.36,metalness:.25}));
})();
function halo(c,s,o,x,y,z){var q=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));q.scale.set(s,s,1);q.position.set(x,y,z);G.add(q);return q}
var beacon=halo(0xffb070,.9,0,1.55,TOP+5,.75); beacon.scale.set(1,12,1);

/* the string of red crackers, fuse at the bottom */
var fz, CN=44, string=new THREE.InstancedMesh(new THREE.CylinderGeometry(.027,.027,.12,12),mat(0xffffff,{roughness:.45,map:ctex(64,64,function(g){g.fillStyle='#b3221a';g.fillRect(0,0,64,64);g.fillStyle='#d8a640';g.fillRect(0,7,64,7);g.fillRect(0,50,64,7);g.fillStyle='#d8a640';g.font='600 26px '+KANJI;g.textAlign='center';g.fillText('福',16,41);g.fillText('福',48,41)})}),CN), at=[], spark=halo(0xffe0a0,.5,0,1.55,TOP+.3,.75);
(function(){for(var i=0;i<CN;i++){var y=TOP+.34+Math.floor(i/2)*.072,s=i%2?1:-1;at.push([1.55+s*.055,y,.75])} string.castShadow=true; G.add(string);var fg=new THREE.CylinderGeometry(.006,.006,1.72,5);fg.translate(0,-.86,0);fz=new THREE.Mesh(fg,mat(0x6a5836));fz.position.set(1.55,TOP+2,.75);G.add(fz)})();
function hang(){for(var i=0;i<CN;i++)string.setMatrixAt(i,M(at[i][0],at[i][1],at[i][2],0,i,(i%2?1:-1)*.75));string.instanceMatrix.needsUpdate=true;fz.scale.y=1}
var GONE=new THREE.Matrix4().makeScale(0,0,0); hang();

/* ---------- sparks ---------- */
var N=LOW?9000:26000, geo=new THREE.BufferGeometry(), A={}, head=0;
[['position',3],['aV',3],['aC',3],['aA',4],['aB',4]].forEach(function(a){A[a[0]]=new THREE.BufferAttribute(new Float32Array(N*a[1]),a[1]);A[a[0]].setUsage(THREE.DynamicDrawUsage);geo.setAttribute(a[0],A[a[0]])});
for(var q=0;q<N;q++)A.aA.setX(q,-1e5);
var mtl=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uS:{value:600}},
  vertexShader:`attribute vec3 aV;attribute vec3 aC;attribute vec4 aA;attribute vec4 aB;uniform float uT;uniform float uS;varying vec4 vC;
    void main(){
      float t=uT-aA.x-aB.y, life=aA.y, k=aA.z;
      if(t<0.||t>life){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=0.;vC=vec4(0.);return;}
      float e=(1.-exp(-k*t))/k; vec3 p=position+aV*e; p.y-=aA.w*(t-e)/k;
      float f=t/life, a=(1.-pow(f,2.2))*(1.-aB.y*2.2);
      if(aB.z>0.&&f>.5)a*=.35+1.3*step(.45,fract(sin(aB.w*91.+floor(t*13.+aB.w*7.))*437.));
      vC=vec4(mix(vec3(1.,.94,.84),aC,smoothstep(0.,.14,f))*(1.15-.4*f),max(a,0.));
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.2,aB.x*(1.-.4*f)*uS/-mv.z);
    }`,
  fragmentShader:`varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),1.35);gl_FragColor=vec4(vC.rgb*vC.a*g,1.);}`});
var sparks=new THREE.Points(geo,mtl); sparks.frustumCulled=false; sparks.visible=false; K.scene.add(sparks);
var now=0;
function emit(x,y,z,vx,vy,vz,c,birth,life,drag,grav,size,tw,lags,gap){
  var sd=Math.random();
  for(var j=0;j<(lags||1);j++){var i=head;head=(head+1)%N;
    A.position.setXYZ(i,x,y,z);A.aV.setXYZ(i,vx,vy,vz);A.aC.setXYZ(i,c[0],c[1],c[2]);A.aA.setXYZW(i,birth,life,drag,grav);A.aB.setXYZW(i,size*(1-j/(lags+1)*.7),j*(gap||0),tw,sd)}
}
function flush(){for(var k in A)A[k].needsUpdate=true}
/* smoke left hanging where a shell has burst */
var smoke=[];(function(){for(var i=0;i<(LOW?5:10);i++){var s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:0x3a4058,transparent:true,opacity:0,depthWrite:false,fog:false}));s.visible=false;K.scene.add(s);smoke.push({s:s,t:99,at:0})}})();
var smokeI=0;
function puff(p,at0,big){var q=smoke[smokeI++%smoke.length];q.at=at0+.25;q.t=0;q.p=p;q.k=big;q.s.material.rotation=Math.random()*6}
function dirs(n){var o=[];for(var i=0;i<n;i++){var y=1-2*(i+.5)/n,w=Math.sqrt(1-y*y),a=i*2.39996;o.push([Math.cos(a)*w,y,Math.sin(a)*w])}return o}
var RX=COS, RZ=-SIN;                                  /* "right" as seen from the deck is -local x */
function spot(side,up,far){far=far||38;return [CX+DX*far-RX*side,up,CZ+DZ*far-RZ*side]}

function shell(type,p,c,at0,sc,c2){
  var n=LOW?.62:1, tr=LOW?5:12, gp=LOW?.045:.022; sc=(sc||1)*1.75;
  if(type==='kiku')dirs(Math.round(120*n)).forEach(function(d){var s=17*sc*(.94+Math.random()*.12);emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c,at0,3,1.6,2.8,.62,1,tr,gp)});
  else if(type==='botan'){dirs(Math.round(130*n)).forEach(function(d){var s=16*sc*(.9+Math.random()*.2);emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c,at0,2.4,1.7,2.6,.95,0,2,.04)});dirs(Math.round(50*n)).forEach(function(d){var s=8*sc;emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c2||WHITE,at0,2.2,1.7,2.4,.85,1,2,.04)})}
  else if(type==='yanagi')dirs(Math.round(84*n)).forEach(function(d){var s=12.5*sc*(.8+Math.random()*.35);emit(p[0],p[1],p[2],d[0]*s,d[1]*s+2,d[2]*s,c,at0,4.8,1.05,3.6,.6,1,LOW?6:14,LOW?.07:.032)});
  else if(type==='ring'){var tilt=Math.random()*.8-.4;for(var i=0;i<60*n;i++){var a=i/(60*n)*6.283,s=15*sc,u=Math.cos(a)*s,v=Math.sin(a)*s*.62;emit(p[0],p[1],p[2],-RX*u+DX*Math.sin(a)*s*.7,v+u*tilt,-RZ*u+DZ*Math.sin(a)*s*.7,c,at0,2.7,1.6,2.2,.85,0,3,.04)}dirs(Math.round(54*n)).forEach(function(d){var s=8.5*sc;emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c2||GOLD,at0,2.4,1.6,2.2,.75,1,2,.04)})}
  else if(type==='heart')for(i=0;i<110*n;i++){a=i/(110*n)*6.283;u=16*Math.pow(Math.sin(a),3)/16;v=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;s=14*sc;emit(p[0],p[1],p[2],-RX*u*s,v*s,-RZ*u*s,c,at0,3.6,1.8,.9,.85,1,3,.045)}
  else if(type==='senrin')dirs(LOW?9:16).forEach(function(d,k){var q=[p[0]+d[0]*7*sc,p[1]+d[1]*7*sc,p[2]+d[2]*7*sc],cc=[PINK,BLUE,GOLD,GREEN,VIOLET][k%5],b=at0+.5+Math.random()*.6;emit(p[0],p[1],p[2],d[0]*12*sc,d[1]*12*sc,d[2]*12*sc,GOLD,at0,.6,.9,1,.25,0,3,.04);dirs(LOW?12:20).forEach(function(e){emit(q[0],q[1],q[2],e[0]*7.5,e[1]*7.5,e[2]*7.5,cc,b,1.7,1.5,2,.6,1,2,.04)})});
  puff(p,at0,sc);
  flashes.push([at0,c,type==='yanagi'||type==='kiku'?1:.7]);
}
var flashes=[];
/* words: each star flies from the middle of the burst to its place in a letter, hangs there, then rains down */
function words(text,at0,up,hold){
  var font='italic 300 150px "IBM Plex Serif",Georgia,"Noto Serif Malayalam",serif', c=document.createElement('canvas'),g=c.getContext('2d');g.font=font;
  var w=Math.ceil(g.measureText(text).width+50);c.width=w;c.height=230;g.font=font;g.textBaseline='middle';g.fillStyle=g.strokeStyle='#fff';g.lineWidth=2;g.fillText(text,25,118);g.strokeText(text,25,118);
  var d=g.getImageData(0,0,w,230).data,px=[],x,y;for(y=0;y<230;y+=3)for(x=0;x<w;x+=3)if(d[(y*w+x)*4+3]>120)px.push([x,y]);
  for(var i=px.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=px[i];px[i]=px[j];px[j]=t}
  /* keep points a little apart so the strokes read as separate stars */
  var cap=LOW?620:1150, gap=Math.sqrt(px.length*9/cap)*.8, keep=[], cell={};
  px.forEach(function(q){if(keep.length>=cap)return;var a=Math.floor(q[0]/gap),b=Math.floor(q[1]/gap),k=a+','+b;if(cell[k])return;cell[k]=1;keep.push(q)});
  var wide=2*38*Math.tan(K.fov()*Math.PI/360)*K.aspect()*.82, size=Math.min(50/w,wide/w,17/230), p=spot(0,up), drag=2.6;
  keep.forEach(function(q){var u=(q[0]-w/2)*size,v=(115-q[1])*size,m=q[0]/w,cc=[.86,.5+.22*(1-m),.3+.42*m];
    emit(p[0],p[1],p[2],(-RX*u)*drag,v*drag,(-RZ*u)*drag,cc,at0+Math.random()*.06,hold+Math.random()*1.1,drag,.36,Math.max(.5,Math.min(.85,size*12)),1,2,.05)});
  dirs(LOW?40:80).forEach(function(e){emit(p[0],p[1],p[2],e[0]*22,e[1]*22,e[2]*22,GOLD,at0,1.5,2,2,.24,0,3,.04)});
  flashes.push([at0,GOLD,1.2]);
}
function rocket(p,at0){                              /* leaves the water's far side and arrives at p after 1.25s */
  var y0=.5,t=1.25,k=.35,e=(1-Math.exp(-k*t))/k,vx=(Math.random()-.5)*1.6;
  emit(p[0]-vx*e,y0,p[2],vx,(p[1]-y0)/e,0,GOLD,at0-t,t,k,0,.36,0,LOW?8:16,.03);
  sound('rise',at0-t-now);
}

/* ---------- sound ---------- */
function sound(kind,delay,far){
  var a=K.audio(); if(!a)return; delay=Math.max(0,delay);
  if(kind==='rise')a.sweep(620,1500,.014,1.1,delay);
  else if(kind==='boom'){a.hit('lowpass',170,.6,.6,1.5,delay+.12);a.hit('bandpass',900,.5,.1,.4,delay+.12);a.thump(70,32,.36,.6,delay+.12)}
  else if(kind==='pop')a.hit('bandpass',1700+Math.random()*1600,.8,.22,.06,delay);
  else if(kind==='crackle')for(var i=0;i<16;i++)a.hit('highpass',3200,.7,.035,.035,delay+Math.random()*1.1);
}

/* ---------- the show ---------- */
var plan=[], popped=0;
function add(t,type,side,up,c,sc,c2){plan.push({t:t,type:type,p:spot(side,up),c:c,sc:sc,c2:c2,up:false})}
function start(name,message){
  S.t=0; popped=0; plan=[]; hang(); sparks.visible=true;
  var t=4.6;
  add(t,'kiku',0,28,GOLD,1.05);add(t+=1.7,'botan',-13,25,PINK,.85,WHITE);add(t+=.7,'botan',13,29,BLUE,.85,GOLD);add(t+=1.7,'ring',-3,29,VIOLET,.95,GOLD);add(t+=1.6,'senrin',8,28,GOLD,1.05);add(t+=1.9,'yanagi',-4,33,GOLD,1.1);add(t+=2.8,'heart',0,28,PINK,1);t+=3.2;
  if(message){plan.push({t:t,words:message,up:false,hold:4.4});t+=5.4;add(t,'kiku',-14,26,GREEN,.8);add(t+.4,'kiku',14,27,VIOLET,.8);t+=2.8}
  if(name)plan.push({t:t,words:name,up:false,hold:6.4});else add(t,'heart',0,29,RED,1.3);
  add(t+2.2,'botan',-19,17,GOLD,.42,WHITE);add(t+2.7,'botan',19,17,PINK,.42,WHITE);add(t+4,'botan',-17,20,BLUE,.42,WHITE);add(t+4.5,'botan',17,20,GREEN,.42,WHITE);t+=7.2;
  /* finale */
  var kinds=['kiku','botan','senrin','kiku','ring','botan','kiku'],cs=[GOLD,PINK,GOLD,BLUE,GREEN,RED,VIOLET];
  for(var i=0;i<(LOW?9:13);i++){add(t,kinds[i%7],(i%2?1:-1)*(2+(i*5.3)%17),22+(i*3.7)%13,cs[i%7],.8,WHITE);t+=.42}
  t+=.9;add(t,'yanagi',-15,31,GOLD,1.05);add(t+.15,'yanagi',15,31,GOLD,1.05);add(t+.3,'yanagi',0,36,GOLD,1.35);
  S.end=t+5;
}
var P0=new THREE.Vector3(), popLight=0;
function update(dt,T,still,hint){
  now=T; mtl.uniforms.uT.value=T; beacon.material.opacity=hint?.28+.1*Math.sin(T*2):0;
  S.flash=Math.max(0,S.flash-dt*(S.flash*1.6+.35));
  smoke.forEach(function(q){if(q.t>8||now<q.at){if(q.t>8)q.s.visible=false;return}q.t+=dt;var f=q.t/8;q.s.visible=f<1;q.s.position.set(q.p[0]+q.t*.5,q.p[1]-q.t*.16,q.p[2]+q.t*.25);q.s.scale.setScalar((7+12*Math.sqrt(f))*Math.min(1.3,q.k/1.5));q.s.material.opacity=(.1+.16*S.flash)*Math.min(1,q.t*2)*(1-f);q.s.material.color.setRGB(.2+.5*S.flash*S.tint[0],.22+.5*S.flash*S.tint[1],.3+.5*S.flash*S.tint[2])});
  if(S.on&&!still){
    flames.forEach(function(q){var n=Math.sin(T*q.f+q.p)*.5+Math.sin(T*q.f*1.7+q.p*2.3)*.5;if(q.halo)q.halo.material.opacity=.3+.07*n;else{q.s.scale.set(q.w*(1-.1*n),q.h*(1+.18*n),1);q.s.material.rotation=.07*Math.sin(T*q.f*.6+q.p)}});
    flags.forEach(function(q){var a=q.g.attributes.position;for(var i=0;i<a.count;i++){var y=-a.getY(i),x=a.getX(i);a.setZ(i,Math.sin(y*2.2-T*2.1+q.p+x*2)*.05*y*.5)}a.needsUpdate=true});
    if(!LOW&&Math.random()<dt*5){var e=Math.random()<.5?-1.5:1.5;P0.set(e+(Math.random()-.5)*.2,1.2,-2.95);G.localToWorld(P0);sparks.visible=true;emit(P0.x,P0.y,P0.z,(Math.random()-.5)*.5,.8+Math.random()*.7,(Math.random()-.5)*.5,GOLD,T,1+Math.random(),.6,-.5,.035,0,1,0);flush()}
  }
  popLight=Math.max(0,popLight-dt*9);
  if(S.t<0)return null; S.t+=dt; var dirty=false;
  /* the crackers go off from the bottom up */
  var fuse=Math.min(1,S.t/.9), want=S.t<.9?0:Math.min(CN,Math.floor((S.t-.9)/2.5*CN));
  spark.material.opacity=S.t<3.5?.9:0; spark.position.y=TOP+.2+.2*fuse+(want/CN)*1.75; spark.scale.setScalar(.35+Math.random()*.3);
  while(popped<want){var a=at[popped];string.setMatrixAt(popped,GONE);string.instanceMatrix.needsUpdate=true;P0.set(a[0],a[1],a[2]);G.localToWorld(P0);
    for(var i=0;i<(LOW?6:11);i++){var an=Math.random()*6.283,s=1+Math.random()*2.6;emit(P0.x,P0.y,P0.z,Math.cos(an)*s,(Math.random()-.2)*2.6,Math.sin(an)*s,i%3?GOLD:WHITE,T,.35+Math.random()*.3,3,5,.07,0,2,.025)}
    for(i=0;i<3;i++){an=Math.random()*6.283;emit(P0.x,P0.y,P0.z,Math.cos(an)*1.6,1+Math.random()*1.6,Math.sin(an)*1.6,RED,T,1.5,2.4,4.5,.035,0,1,0)}
    sound('pop',Math.random()*.04);popLight=1;popped++;fz.scale.y=Math.max(.02,1-popped/CN);dirty=true}
  plan.forEach(function(q){
    if(!q.up&&S.t>q.t-1.35){q.up=true;var b=T+(q.t-S.t);if(b<T)b=T;
      if(q.words){rocket(spot(0,28),b);words(q.words,b,28,q.hold);sound('boom',b-T);sound('crackle',b-T+.5)}
      else{rocket(q.p,b);shell(q.type,q.p,q.c,b,q.sc,q.c2);sound('boom',b-T);if(q.type!=='botan')sound('crackle',b-T+(q.type==='yanagi'?1.8:1))}
      dirty=true}});
  flashes=flashes.filter(function(f){if(T<f[0])return true;if(!still){S.flash=Math.min(1,S.flash+f[2]*.75);S.tint=f[1]}return false});
  if(dirty)flush();
  if(S.t>S.end){S.t=-1;S.seen=true;spark.material.opacity=0;hang();return 'end'}
  return null;
}
return {
  state:S, start:start, update:update,
  set:function(on){S.on=on;S.t=-1;S.seen=false;S.flash=0;flashes=[];plan=[];G.visible=on;sparks.visible=false;smoke.forEach(function(q){q.t=99;q.s.visible=false});for(var i=0;i<N;i++)A.aA.setX(i,-1e5);flush();hang();spark.material.opacity=0},
  stop:function(){S.t=-1},
  /* lamplight for the deck, lent by the garden's lanterns: one overhead, one that flashes with the crackers */
  lights:[[0,TOP+2.5,-.5,9],[1.2,TOP+1.2,.3,7]].map(function(l){var v=G.localToWorld(new THREE.Vector3(l[0],l[1],l[2]));return {x:v.x,y:v.y,z:v.z,d:l[3]}}),
  glow:function(i){return i?.12+.75*popLight:.5},
  resize:function(h,fov){mtl.uniforms.uS.value=h/(2*Math.tan(fov*Math.PI/360))},
  floor:function(x,z){if(!S.on)return null;var l=local(x,z),a=Math.abs(l[0]);if(a<W+.05&&l[1]>BACK-.05&&l[1]<FRONT+.1)return TOP;if(a<1&&l[1]>BACK-.55&&l[1]<=BACK-.05)return TOP*(l[1]-BACK+.55)/.5;return null},
  blocked:function(x,z){
    if(!S.on)return false; var l=local(x,z),u=l[0],v=l[1],a=Math.abs(u);
    if(Math.hypot(a-1.5,v+2.95)<.42||Math.hypot(a-2.8,v+2.35)<.28)return true;           /* fire baskets, banners */
    if(a>W+.35||v>FRONT+.4||v<BACK-.3)return false;
    if(v<BACK+.15)return a>1;
    return a>W-.25||v>FRONT-.3||(u>.85&&v>.4&&v<1.1)||(u<-.25&&v>.78)||(u<-.4&&v<-.15)||(u>1.15&&v<-.45)||(u>1.75&&v>-.15&&v<.4); /* rail, gate, rack, bench, drum, pail */
  },
  near:function(x,z){var l=local(x,z);return S.on&&Math.abs(l[0])<W&&l[1]>BACK-.3&&l[1]<FRONT},
  fuse:function(v){v.set(1.55,TOP+1.2,.75);return G.localToWorld(v)}
};
}
