/*
 * The surprise house: a small lantern-lit home beside the garden path.
 * createHouse(kit) draws the building once; setRoom(config) furnishes it for one person.
 * Local axes: +z is the front door, x runs along the veranda. The group is turned to face the path.
 */
import * as THREE from 'three';
import { drawArt } from './art';

export const HX=-42.2;                       /* where the house stands (world x; world z is 0) */
const FY=.45, WH=2.95, W2=4, D2=3.2, REST=2.4;
export const REST_X=HX+REST;                 /* where the guide stops inside the room */

const STYLES={
  birthday:{rug:'#551a2c',edge:'#d9a860',flags:['#e8809c','#f0c870','#86b8dc','#a0cca0'],cushions:[0xc98a3a,0x8a3a58,0x3f6a8a],decor:'balloons',fly:[0xd86a88,0xe8b860,0x6fa8d0,0x88c0a0]},
  love:{rug:'#6b1733',edge:'#e8b0a0',flags:['#e8809c','#f3c3cf','#c8506e'],cushions:[0xc06078,0x8a2a48,0xd8a0a8],decor:'hearts',fly:[0xc8385c,0xe08098,0xd8506c]},
  friend:{rug:'#16464d',edge:'#f0b860',flags:['#f0a050','#5cb8b0','#f0d070','#e07a6a'],cushions:[0xd08a3a,0x2f8a86,0xc05a4a],decor:'balloons',fly:[0xe89048,0x50b0a8,0xe8c860,0xd86a5a]},
  family:{rug:'#54361c',edge:'#e0c088',flags:['#d8b070','#a8bc88','#e0a080','#c8a8c8'],cushions:[0xb88a4a,0x7a8a58,0xa86a48],decor:'branches',fly:[]}
};
/* picture frames: x, y, z, turn, width, height. Filled in an order that looks balanced with only a few */
const SLOTS=[[-2.05,1.85,-3.15,0,.8,.62],[-3.1,1.6,-3.15,0,.6,.8],[-2.05,1.05,-3.15,0,.7,.52],[2.05,1.85,-3.15,0,.8,.62],[3.1,1.6,-3.15,0,.6,.8],[2.05,1.05,-3.15,0,.7,.52],[3.95,1.65,-1.5,-Math.PI/2,1,.75],[3.95,1.65,1,-Math.PI/2,1,.75]];
const FILL=[0,3,6,7,1,4,2,5];
const GIFTS=[[1.95,-.1,.62,.5,0x35589a,0xe0b860,.35],[2.7,-.75,.5,.62,0xb03a5c,0xf0d8d0,-.3],[2.05,-1.15,.42,.36,0x3c8a78,0xf0d8a0,.7]];

export function createHouse(K){
var M=K.M,merge=K.merge,vmat=K.vmat,mat=K.mat,glow=K.glow,col=K.col,rgb=K.rgb,vec=K.vec,blob=K.blob,haloTex=K.haloTex,ss=K.ss,rng=K.rng;
var H=new THREE.Group(); H.position.set(HX,0,0); H.rotation.y=Math.PI/2; K.scene.add(H);
var room=null, owned=[], lit=[], r=rng(5);
var red=col(0x8a2a1d), dark=col(0x3a2620), wood=col(0x7a5236), gold=col(0xb08a42), stone=col(0x565869);
var S={on:false,open:0,opening:false,entered:false,light:0,items:[],circles:[],flames:[],centre:null,candles:true,record:null,spin:false,jarLeft:[],confettiT:-1};

/* ---------- surfaces: grain, plaster, tiles and stone drawn in the shader, in house coordinates ---------- */
var LOW=K.LOW;
/* code changes diffuseColor; h is a height in metres used for fine relief. Every surface also darkens into corners,
   and loses most of the cold night light indoors, so the lamps do the lighting */
function skin(m,code,h){
  m.userData.skin=true;
  m.onBeforeCompile=function(sh){
    sh.vertexShader='varying vec3 vP;varying vec3 vPN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq=modelMatrix*vec4(transformed,1.);vP=vec3(-wq.z,wq.y,wq.x-('+HX.toFixed(2)+'));vec3 wn=mat3(modelMatrix)*normal;vPN=vec3(-wn.z,wn.y,wn.x);');
    var f='varying vec3 vP;varying vec3 vPN;\n'+K.N3+
      'float roomy(vec3 p){return step(abs(p.x),4.06)*step(abs(p.z),3.26)*step(.4,p.y)*step(p.y,3.52);}\n'+
      'float corner(vec3 p,vec3 n){n=abs(normalize(n));vec3 d=vec3(4.-abs(p.x),min(p.y-.45,3.4-p.y),3.2-abs(p.z));vec3 a=mix(vec3(1.),.5+.5*smoothstep(vec3(0.),vec3(.75,.6,.75),d),1.-n);return a.x*a.y*a.z;}\n'+sh.fragmentShader;
    f=f.replace('#include <color_fragment>','#include <color_fragment>\nfloat inr=roomy(vP);'+(code||'')+'\ndiffuseColor.rgb*=mix(1.,corner(vP,vPN),inr);');
    f=f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.62,.5,.42),inr);');
    if(h&&!LOW)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float hh='+h+';vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(dt)*normal-gr);}');
    sh.fragmentShader=f;
  };
  m.customProgramCacheKey=function(){return 'house'+(code||'')+(h||'')};
  return m;
}
var AX=['vec3(vP.x,vP.y,vP.z)','vec3(vP.y,vP.x,vP.z)','vec3(vP.z,vP.x,vP.y)'];
function woodSkin(m,axis,soft){
  return skin(m,'vec3 wv='+AX[axis]+';float wo=n3(vec3(wv.x*1.2,wv.yz*4.));float gr=n3(vec3(wv.x*.8,wv.yz*36.+wo*4.5));'+
    (LOW?'float fi=gr;':'float fi=n3(vec3(wv.x*5.,wv.yz*110.));')+
    'diffuseColor.rgb*='+(soft?'.82+.2*gr+.12*fi;':'.55+.62*gr+.24*fi;diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.95,.82),wo);'),soft?'gr*.0008':'gr*.003+fi*.0012');
}
/* a list that sorts its pieces by the direction of their grain */
function timber(){return {ax:[[],[],[]],push:function(q){this.ax[1].push(q)}}}
function build(t,opts,p,soft){t.ax.forEach(function(L,k){if(L.length)put(merge(L),woodSkin(vmat(opts),k,soft),0,0,0,p)})}
function plasterSkin(m){return skin(m,'float p1=n3(vP*2.2),p2=n3(vP*34.),p3=n3(vP*90.);diffuseColor.rgb*=.86+.16*p1+.06*p2;diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.98,.9),p1);','p2*.0016+p3*.0007')}
function stoneSkin(m){return skin(m,'vec3 sq=vP*vec3(1.55,3.2,1.55);sq.x+=floor(sq.y)*.5;vec3 sf=fract(sq);float jn=smoothstep(0.,.05,min(min(sf.x,1.-sf.x),min(sf.z,1.-sf.z)));float s1=n3(vP*7.),s2=n3(vP*38.);diffuseColor.rgb*=(.6+.5*s1+.24*s2)*(.82+.3*h3(floor(sq)))*mix(.45,1.,jn);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.7,1.15,.75),smoothstep(.62,.8,n3(vP*2.4+5.))*.6);','s1*.006+s2*.003+jn*.006')}
/* soft dark patch where something stands on a surface */
function ground(x,y,z,w,d,o,p){var q=put(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:haloTex,color:0x000000,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z,p);q.rotation.x=-Math.PI/2;return q}

function put(geo,m,x,y,z,p){var o=new THREE.Mesh(geo,m);o.position.set(x,y,z);(p||H).add(o);return o}
function ctex(w,h,f){var c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);var t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
function box(L,w,h,d,x,y,z,c,ry,rz){(L.ax?L.ax[w>=h&&w>=d?0:h>=d?1:2]:L).push([new THREE.BoxGeometry(w,h,d),M(x,y,z,0,ry||0,rz||0),c])}
/* unlit things follow the room light, so the house is dark until the surprise */
function follow(m,low,list){(list||lit).push({m:m,c:m.color.clone(),o:m.opacity,low:low,sprite:m.isSpriteMaterial||m.isPointsMaterial});return m}
function hal(c,s,o,x,y,z,p,low){var q=new THREE.Sprite(follow(new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}),low==null?1:low,p===room&&room?owned:lit));q.scale.set(s,s,1);q.position.set(x,y,z);(p||H).add(q);return q}

/* ---------- the building ---------- */
(function(){
  var F=timber(),R=timber(),B=[],i;
  box(B,9.4,.34,8.9,0,.12,.75,stone); box(B,2.8,.2,.6,0,.1,5.45,stone); box(B,2.6,.16,.5,0,0,5.95,stone);
  for(i=0;i<34;i++){var v=.8+r()*.35;box(F,.26,.08,8.4,-4.3+i*.262,FY-.04,.75,rgb(wood.r*v,wood.g*v,wood.b*v))}
  [-W2,-1.35,1.35,W2].forEach(function(x){box(F,.17,WH,.17,x,FY+WH/2,D2,dark);box(F,.17,WH,.17,x,FY+WH/2,-D2,dark)});
  [-W2,W2].forEach(function(x){box(F,.17,WH,.17,x,FY+WH/2,0,dark);box(F,.15,.18,6.5,x,FY+WH-.08,0,dark);box(F,.14,.12,6.5,x,FY+.06,0,dark)});
  box(F,8.2,.2,.18,0,FY+WH-.08,D2,dark);box(F,8.2,.2,.18,0,FY+WH-.08,-D2,dark);box(F,8.2,.12,.14,0,FY+.06,-D2,dark);box(F,8.2,.1,.16,0,FY+2.25,D2,dark);
  for(i=-3;i<=3;i+=2)box(F,.13,.17,6.4,i,FY+WH+.02,0,dark);
  [-4.35,-1.5,1.5,4.35].forEach(function(x){R.push([new THREE.CylinderGeometry(.09,.1,WH,18),M(x,FY+WH/2,4.75),red]);box(R,.5,.12,.14,x,FY+WH-.1,4.75,red);box(R,.3,.1,.5,x,FY+WH-.22,4.75,red)});
  box(R,9,.16,.16,0,FY+WH+.02,4.75,red);
  [-1,1].forEach(function(s){[.28,.75].forEach(function(y){box(R,2.8,.07,.07,s*2.93,FY+y,4.75,red);box(R,.07,.07,1.5,s*4.35,FY+y,4,red)});for(i=0;i<7;i++)box(R,.035,.75,.035,s*(1.75+i*.4),FY+.38,4.75,red)});
  /* round stones under the posts */
  [-4.35,-1.5,1.5,4.35].forEach(function(x,k){B.push([blob(.2,2,.16,1.4,k),M(x,FY+.02,4.75,0,0,0,1,.4,1),stone])});
  /* panelling round the bottom of the room, and boards outside */
  var pan=col(0x5a3c2a), out=col(0x4c3628);
  function panel(x,z,w,turn){var n=Math.round(w/.2);for(var k=0;k<n;k++){var o=(k-(n-1)/2)*w/n,v=.82+r()*.3,c=rgb(pan.r*v,pan.g*v,pan.b*v);if(turn)box(F,.02,.72,w/n-.008,x,FY+.42,z+o,c);else box(F,w/n-.008,.72,.02,x+o,FY+.42,z,c)}if(turn)box(F,.05,.05,w,x,FY+.79,z,dark);else box(F,w,.05,.05,x,FY+.79,z,dark)}
  panel(-2.68,-3.17,2.5);panel(2.68,-3.17,2.5);panel(-3.97,-1.6,3,1);panel(-3.97,1.6,3,1);panel(3.97,-1.6,3,1);panel(3.97,1.6,3,1);
  [-1,1].forEach(function(s){for(var k=0;k<30;k++){v=.75+r()*.45;box(F,.03,1.25,.2,s*4.05,FY+.66,-3.08+k*.2125,rgb(out.r*v,out.g*v,out.b*v))}box(F,.07,.07,6.4,s*4.07,FY+1.3,0,dark)});
  /* ceiling boards */
  for(i=0;i<20;i++){v=.75+r()*.4;box(F,.405,.04,6.5,-3.9+i*.41,FY+WH+.09,0,rgb(.36*v,.23*v,.15*v))}
  build(F,{roughness:.82}); build(R,{roughness:.3},H,true); put(merge(B),stoneSkin(vmat({roughness:.95})),0,0,0);
  /* tatami: woven mats with dark cloth edges */
  var tat=ctex(LOW?900:1560,LOW?720:1248,function(g,w,h){var u=w/7.8,q=rng(9);[[0,0,2,1],[2,0,2,1],[4,0,2,1],[6,0,1,2],[0,1,1,2],[1,1,2,1],[3,1,2,1],[5,1,1,2],[1,2,2,1],[3,2,2,1],[6,2,1,2],[0,3,2,1],[2,3,2,1],[4,3,2,1],[0,4,2,1],[2,4,2,1],[4,4,2,1],[6,4,2,1],[0,5,2,1],[2,5,2,1],[4,5,2,1],[6,5,2,1]].forEach(function(m){var x=m[0]*1.04*u,y=m[1]*1.04*u,mw=m[2]*1.04*u,mh=m[3]*1.04*u,v=.9+q()*.18,wide=m[2]>m[3];
      g.fillStyle='rgb('+[158*v,146*v,98*v].map(Math.round)+')';g.fillRect(x,y,mw,mh);
      for(var k=0;k<(wide?mh:mw);k+=2){g.fillStyle='rgba('+(q()<.5?'70,58,24':'225,214,160')+','+(.08+q()*.16)+')';if(wide)g.fillRect(x,y+k,mw,1);else g.fillRect(x+k,y,1,mh)}
      for(k=0;k<(wide?mw:mh);k+=5){g.fillStyle='rgba(60,48,20,.1)';if(wide)g.fillRect(x+k,y,1,mh);else g.fillRect(x,y+k,mw,1)}
      g.fillStyle='#26332c';var e=u*.035;if(wide){g.fillRect(x,y,mw,e);g.fillRect(x,y+mh-e,mw,e)}else{g.fillRect(x,y,e,mh);g.fillRect(x+mw-e,y,e,mh)}g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x,y,mw,1.5);g.fillRect(x,y,1.5,mh)})});
  put(new THREE.PlaneGeometry(7.8,6.24),skin(mat(0xb5aa98,{map:tat,roughness:.82}),''),0,FY+.006,0).rotation.x=-Math.PI/2;
  /* walls, with a round moon window at the back */
  var pm=plasterSkin(mat(0xcdb396,{side:THREE.DoubleSide,roughness:.95})), sh=new THREE.Shape();sh.moveTo(-W2,0);sh.lineTo(W2,0);sh.lineTo(W2,WH);sh.lineTo(-W2,WH);sh.closePath();
  var ho=new THREE.Path();ho.absarc(0,1.42,.95,0,Math.PI*2,true);sh.holes.push(ho); put(new THREE.ShapeGeometry(sh,48),pm,0,FY,-D2);
  var trim=woodSkin(mat(0x5a3626,{roughness:.5}),1); put(new THREE.TorusGeometry(.97,.065,14,72),trim,0,FY+1.42,-D2); put(new THREE.TorusGeometry(1.05,.02,8,72),trim,0,FY+1.42,-D2+.02);
  var W=timber();[-.5,0,.5].forEach(function(x){box(W,.026,2*Math.sqrt(.93*.93-x*x),.026,x,FY+1.42,-D2,col(0x3f281c))});[-.42,.42].forEach(function(y){box(W,2*Math.sqrt(.93*.93-y*y),.022,.022,0,FY+1.42+y,-D2+.012,col(0x3f281c))});build(W,{roughness:.6});
  [-1,1].forEach(function(s){put(new THREE.PlaneGeometry(6.4,WH),pm,s*W2,FY+WH/2,0).rotation.y=-s*Math.PI/2});
  /* paper screens */
  var paperTex=ctex(256,400,function(g,w,h){var q=g.createRadialGradient(w/2,h*.4,20,w/2,h*.5,h*.72);q.addColorStop(0,'#ffe0b0');q.addColorStop(.55,'#f3bd7c');q.addColorStop(1,'#c9823f');g.fillStyle=q;g.fillRect(0,0,w,h);var k=rng(12);for(var i=0;i<900;i++){g.strokeStyle='rgba('+(k()<.5?'255,246,225':'150,92,44')+','+(.04+k()*.09)+')';g.beginPath();var x=k()*w,y=k()*h,a=k()*6.28;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(4+k()*16),y+Math.sin(a)*(4+k()*16));g.stroke()}});
  var sm=follow(new THREE.MeshBasicMaterial({map:paperTex,color:0x988874,side:THREE.DoubleSide}),.26), lat=col(0x4a2e1e);
  /* paper between slender bars, with a wooden panel at the foot */
  function bars(L,cx,cz,w,h,y,cols,rows,foot){
    [-1,1].forEach(function(s){box(L,.045,h,.04,cx+s*(w/2-.022),y,cz,lat);box(L,w,.05,.04,cx,y+s*(h/2-.025),cz,lat)});
    var y0=y-h/2+foot, ph=h-foot; for(var k=1;k<cols;k++)box(L,.014,ph,.022,cx-w/2+w*k/cols,y0+ph/2,cz,lat);
    for(k=1;k<rows;k++)box(L,w,.014,.026,cx,y0+ph*k/rows,cz,lat); if(foot){box(L,w,foot,.026,cx,y-h/2+foot/2,cz,col(0x60402b));box(L,w,.04,.04,cx,y0,cz,lat)}
  }
  var SC=timber();
  [-3.33,-2.02,2.02,3.33].forEach(function(x){put(new THREE.PlaneGeometry(1.28,2.2),sm,x,FY+1.1,D2-.02);bars(SC,x,D2-.02,1.28,2.2,FY+1.1,4,7,.36)});
  [[-2.67,2.5,12],[2.67,2.5,12],[0,2.6,12]].forEach(function(q){put(new THREE.PlaneGeometry(q[1],.56),sm,q[0],FY+2.57,D2);for(var k=0;k<=q[2];k++)box(SC,.016,.56,.03,q[0]-q[1]/2+q[1]*k/q[2],FY+2.57,D2,lat);box(SC,q[1],.016,.03,q[0],FY+2.57,D2,lat)});
  build(SC,{roughness:.6});
  S.doors=[-1,1].map(function(s){var g=new THREE.Group(),L=timber();g.position.set(s*.66,FY+1.1,D2+.1);H.add(g);put(new THREE.PlaneGeometry(1.34,2.2),sm,0,0,0,g);bars(L,0,0,1.34,2.2,0,4,7,.36);build(L,{roughness:.6},g);
    put(new THREE.CylinderGeometry(.035,.035,.012,16),mat(0x2a1a12,{roughness:.4,metalness:.4}),-s*.56,-.08,.022,g).rotation.x=Math.PI/2;return g});
  /* swept roof with ribbed tiles and lifted corners */
  var N=K.LOW?220:360,Q=16,p=[],c=[],ix=[],ey=FY+WH+.05,eave=[];
  for(var k=0;k<=Q;k++){var t=k/Q,a=5.6+(2.3-5.6)*t,b=4.9+(.06-4.9)*t;
    for(var n=0;n<=N;n++){var u=(n%N)/N*4,e=Math.floor(u),f=(u-e)*2-1,x,z;if(e===0){x=f*a;z=b}else if(e===1){x=a;z=-f*b}else if(e===2){x=-f*a;z=-b}else{x=-a;z=f*b}
      var wv=Math.abs(Math.sin((e%2?z:x)*8.5)), rib=.045*wv, y=ey+2.3*Math.pow(t,1.35)+.6*Math.pow(Math.abs(f),5)*Math.pow(1-t,2)+rib, q=.75+.5*wv-.12*(k%2);
      p.push(x,y,z+.75);c.push(.17*q,.2*q,.3*q);if(k===0&&n<N&&n%3===0)eave.push(vec(x,y-rib-.06,z+.75));
      if(k<Q&&n<N){var m=k*(N+1)+n;ix.push(m,m+1,m+N+1,m+1,m+N+2,m+N+1)}}}
  var rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));rg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));rg.setIndex(ix);rg.computeVertexNormals();
  put(rg,skin(vmat({side:THREE.DoubleSide,roughness:.74}),
    'vec3 cl=vec3(-cameraPosition.z,cameraPosition.y,cameraPosition.x-('+HX.toFixed(2)+'));vec3 gn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(gn,cl-vP)<0.)gn=-gn;'+
    'float tx=(5.6-abs(vP.x))/3.3,tz=(4.9-abs(vP.z-.75))/4.84,tt=min(tx,tz);float al=tx<tz?vP.z:vP.x;float rw=tt*19.,fr=fract(rw);float ti=h3(vec3(floor(rw),floor(al*2.706),3.));'+
    'if(gn.y>0.){float ms=smoothstep(.5,.75,n3(vP*1.6))*smoothstep(.5,.1,tt);diffuseColor.rgb*=(.78+.5*ti)*mix(.35,1.,smoothstep(0.,.12,fr))*(.85+.3*n3(vP*22.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.12,.06),ms*.6);}'+
    'else{float ra=smoothstep(.3,.42,abs(fract(al*1.35)-.5));diffuseColor.rgb=mix(vec3(.2,.125,.08),vec3(.1,.06,.04),1.-ra)*(.7+.5*n3(vP*vec3(9.,3.,9.)));}','(gn.y>0.?smoothstep(0.,.3,fr)*.02:0.)'),0,0,0);
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eave,true,'catmullrom',.1),300,.075,8,true),mat(0x8a2a1d,{roughness:.35}),0,0,0);
  var T=[[new THREE.CylinderGeometry(.15,.15,4.8,10),M(0,ey+2.38,.75,0,0,Math.PI/2),col(0x2c3350)]];[-1,1].forEach(function(s){T.push([new THREE.ConeGeometry(.16,.6,10),M(s*2.45,ey+2.65,.75,0,0,-s*.35),gold])});put(merge(T),vmat(),0,0,0);
  put(new THREE.BoxGeometry(8.4,.03,6.6),mat(0x2a1a12),0,FY+WH+.14,0);
  /* hanging paper lanterns */
  var lan=ctex(64,64,function(g){var q=g.createLinearGradient(0,0,0,64);q.addColorStop(0,'#c8442a');q.addColorStop(.5,'#ffb060');q.addColorStop(1,'#c8442a');g.fillStyle=q;g.fillRect(0,0,64,64);g.fillStyle='rgba(90,20,10,.5)';for(var y=0;y<64;y+=8)g.fillRect(0,y,64,1.5)});
  var lg=new THREE.SphereGeometry(.24,18,14), lc=merge([[new THREE.CylinderGeometry(.11,.11,.06,12),M(0,.29,0),dark],[new THREE.CylinderGeometry(.11,.11,.06,12),M(0,-.29,0),dark],[new THREE.CylinderGeometry(.006,.006,.4,4),M(0,.48,0),dark],[new THREE.CylinderGeometry(.02,.03,.22,6),M(0,-.43,0),red]]), lcm=vmat();
  var lm=[.6,.12].map(function(low){return follow(new THREE.MeshBasicMaterial({map:lan,color:0xd8d0c8}),low)});
  [[-4.35,2.3,4.95,0],[-2.9,2.3,4.95,0],[2.9,2.3,4.95,0],[4.35,2.3,4.95,0],[-2.3,2.3,.7,1],[2.3,2.3,.7,1]].forEach(function(l){put(lg,lm[l[3]],l[0],FY+l[1],l[2]).scale.y=1.2;put(lc,lcm,l[0],FY+l[1],l[2]);hal(0xff9a50,1.5,.22,l[0],FY+l[1],l[2],H,l[3]?0:.6)});
  /* low table, cabinet, cushions' corner lights */
  var I=timber(), tw=col(0x76523a), cw=col(0x644532), cd=col(0x745038), BR=[], brass=mat(0xa8823c,{roughness:.28,metalness:.75});
  function V(a){return a.map(function(q){return new THREE.Vector2(q[0],q[1])})}
  I.ax[0].push([new THREE.LatheGeometry(V([[0,-.035],[.88,-.035],[.93,-.028],[.955,-.005],[.955,.012],[.945,.028],[.925,.035],[0,.035]]),56),M(0,FY+.5,-.7),tw],[new THREE.CylinderGeometry(.72,.7,.07,40,1,true),M(0,FY+.44,-.7),cw]);
  [0,1,2,3].forEach(function(k){var a=k*1.57+.78;I.push([new THREE.LatheGeometry(V([[0,0],[.028,0],[.034,.03],[.036,.2],[.05,.36],[.062,.45],[0,.45]]),14),M(Math.cos(a)*.64,FY,-.7+Math.sin(a)*.64),cw])});
  /* cabinet: top with an overhang, two pairs of drawers, small feet */
  box(I,.66,.035,1.98,-3.59,FY+.76,-.6,cd);box(I,.58,.62,1.88,-3.61,FY+.42,-.6,cw);[-1.42,.22].forEach(function(z){box(I,.5,.1,.06,-3.6,FY+.05,z,dark)});
  [-1.07,-.13].forEach(function(z){[.58,.27].forEach(function(y){box(I,.02,.27,.88,-3.312,FY+y,z,cd);BR.push([new THREE.TorusGeometry(.032,.007,8,18,Math.PI),M(-3.295,FY+y+.01,z,0,Math.PI/2,Math.PI)]);[-1,1].forEach(function(e){BR.push([new THREE.SphereGeometry(.009,8,6),M(-3.3,FY+y+.01,z+e*.032)])})})});
  put(merge(BR),brass,0,0,0);
  build(I,{roughness:.5});
  /* tea for two */
  var cer=[], glaze=col(0x3f5a5c), cup=col(0x8d8474);
  cer.push([new THREE.LatheGeometry(V([[0,0],[.05,0],[.085,.03],[.095,.07],[.08,.11],[.045,.13],[0,.13]]),24),M(-.62,FY+.535,-.42),glaze],[new THREE.LatheGeometry(V([[0,.125],[.045,.128],[.03,.145],[.012,.15],[.014,.165],[0,.17]]),16),M(-.62,FY+.535,-.42),glaze],[new THREE.CylinderGeometry(.011,.017,.09,10),M(-.52,FY+.61,-.39,0,-.3,-.9),glaze],[new THREE.TorusGeometry(.075,.008,8,24,Math.PI),M(-.62,FY+.64,-.42,0,.3,0),dark]);
  [[-.42,-.12],[-.75,-.78]].forEach(function(q){cer.push([new THREE.LatheGeometry(V([[0,.006],[.024,.006],[.026,0],[.03,.004],[.04,.03],[.042,.062],[.038,.062],[.035,.03],[0,.016]]),20),M(q[0],FY+.535,q[1]),cup],[new THREE.CylinderGeometry(.036,.036,.002,18),M(q[0],FY+.583,q[1]),col(0x4a5a22)])});
  put(merge(cer),vmat({roughness:.22,side:THREE.DoubleSide}),0,0,0);
  /* paper floor lamp in one corner, a leafy plant in the other */
  var A=timber();[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){box(A,.025,.95,.025,3.35+q[0]*.16,FY+.475,2.45+q[1]*.16,dark)});[.14,.9].forEach(function(y){box(A,.36,.02,.03,3.35,FY+y,2.29,dark);box(A,.36,.02,.03,3.35,FY+y,2.61,dark);box(A,.03,.02,.36,3.19,FY+y,2.45,dark);box(A,.03,.02,.36,3.51,FY+y,2.45,dark)});build(A,{roughness:.5});
  put(new THREE.BoxGeometry(.3,.72,.3),follow(new THREE.MeshBasicMaterial({map:paperTex,color:0xb8a894}),.1),3.35,FY+.52,2.45);hal(0xffb060,1.5,.26,3.35,FY+.55,2.45,H,0);
  var PL=[[new THREE.LatheGeometry(V([[0,0],[.15,0],[.2,.06],[.225,.22],[.2,.34],[.215,.37],[.19,.37],[.18,.33],[0,.33]]),28),M(-3.35,FY,2.45),col(0x3c5560)]], pr=rng(31);
  for(i=0;i<46;i++){var an=pr()*6.283,up=.35+pr()*.95,out2=.15+pr()*.4,e1=vec(-3.35+Math.cos(an)*out2,FY+.35+up,2.45+Math.sin(an)*out2),gc=.7+pr()*.6;if(e1.x<-3.85)e1.x=-3.85;PL.push(K.seg(vec(-3.35,FY+.33,2.45),e1,.008,.004,col(0x3c4a28),4),[K.petal(.3+pr()*.16,.13,.02),M(e1.x,e1.y,e1.z,(pr()-.5)*.8,-an+(pr()-.5),-.35-pr()*.5),rgb(.09*gc,.24*gc,.11*gc)])}
  put(merge(PL),vmat({roughness:.45,side:THREE.DoubleSide}),0,0,0);
  /* hanging scroll on the wall by the door */
  var scr=ctex(220,560,function(g,w,h){g.fillStyle='#4a3a30';g.fillRect(0,0,w,h);g.fillStyle='#e9dcc3';g.fillRect(20,60,w-40,h-120);var q=rng(17);g.strokeStyle='#3a2a24';g.lineCap='round';function br(x,y,a,l,t){if(l<14)return;var x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+x2)/2+(q()-.5)*14,(y+y2)/2,x2,y2);g.stroke();for(var k=0;k<3;k++){g.fillStyle=q()<.6?'rgba(196,74,104,.85)':'rgba(232,150,170,.85)';g.beginPath();g.arc(x2+(q()-.5)*26,y2+(q()-.5)*26,3+q()*4,0,7);g.fill()}br(x2,y2,a-.5+q()*.3,l*.74,t*.66);br(x2,y2,a+.35+q()*.4,l*.66,t*.6)}br(52,h-82,-1.25,104,9);g.fillStyle='#a83226';g.fillRect(w-58,h-108,18,18)});
  var sg=new THREE.Group();sg.position.set(-3.955,FY+1.75,1.35);sg.rotation.y=Math.PI/2;H.add(sg);put(new THREE.PlaneGeometry(.52,1.32),mat(0xffffff,{map:scr,roughness:.95}),0,0,.012,sg);[.66,-.66].forEach(function(y){var o=put(new THREE.CylinderGeometry(.017,.017,.62,10),mat(0x3a241a,{roughness:.4}),0,y,.02,sg);o.rotation.z=Math.PI/2});
  /* ceiling lamp: a shallow paper drum, the light that casts the shadows */
  put(new THREE.CylinderGeometry(.44,.44,.13,40),follow(new THREE.MeshBasicMaterial({color:0xb88c54}),.1),0,FY+WH-.13,-.3);put(new THREE.TorusGeometry(.445,.018,8,48),trim,0,FY+WH-.19,-.3).rotation.x=Math.PI/2;put(new THREE.TorusGeometry(.445,.018,8,48),trim,0,FY+WH-.07,-.3).rotation.x=Math.PI/2;hal(0xffb870,2,.2,0,FY+WH-.2,-.3,H,0);
  ground(0,FY+.016,-.7,2.3,2.3,.5);ground(-3.55,FY+.011,-.6,1.15,2.6,.55);ground(3.35,FY+.011,2.45,.75,.75,.5);ground(-3.35,FY+.011,2.45,.8,.8,.55);

  /* ---- on the veranda ---- */
  /* short split curtain over the door */
  var nor=ctex(512,200,function(g,w,h){g.fillStyle='#22304f';g.fillRect(0,0,w,h);var k=rng(3);for(var i=0;i<1400;i++){g.fillStyle='rgba('+(k()<.5?'255,255,255':'0,0,0')+',.05)';g.fillRect(k()*w,k()*h,1+k()*5,1)}g.fillStyle='#d8cdb8';[w/6,w/2,w*5/6].forEach(function(x){for(var n=0;n<5;n++){var a=n*1.257-1.57;g.beginPath();g.ellipse(x+Math.cos(a)*19,h*.52+Math.sin(a)*19,16,12,a,0,7);g.fill()}g.fillStyle='#22304f';g.beginPath();g.arc(x,h*.52,7,0,7);g.fill();g.fillStyle='#d8cdb8'})});
  [-1,0,1].forEach(function(k){var ng=new THREE.PlaneGeometry(.84,.5,12,4),np=ng.attributes.position,nu=ng.attributes.uv;for(var i=0;i<np.count;i++){np.setZ(i,Math.sin(np.getX(i)*13+k)*.022*(.6-np.getY(i)));nu.setX(i,(k+1+nu.getX(i))/3)}ng.computeVertexNormals();put(ng,mat(0xffffff,{map:nor,side:THREE.DoubleSide,roughness:.95}),k*.87,FY+1.99,D2+.2)});
  var VR=timber();box(VR,2.8,.028,.028,0,FY+2.25,D2+.2,dark);
  /* firewood against the wall */
  for(i=0;i<19;i++){var rowN=i<7?0:i<13?1:i<17?2:3,ri=i-[0,7,13,17][rowN],lr=.062+r()*.014;VR.ax[2].push([new THREE.CylinderGeometry(lr,lr,.42,9),M(-3.75+ri*.145+rowN*.072,FY+.07+rowN*.125,3.5,Math.PI/2,0,r()*3),rgb(.3+r()*.1,.19+r()*.05,.12)],[new THREE.CylinderGeometry(lr*.86,lr*.86,.425,9),M(-3.75+ri*.145+rowN*.072,FY+.07+rowN*.125,3.5,Math.PI/2),rgb(.62,.46,.3)])}
  /* a pair of sandals on the step */
  [.72,.9].forEach(function(x,k){box(VR,.09,.02,.23,x,.245,5.42+k*.02,col(0x8a6038),k*.1);[-.05,.05].forEach(function(z){box(VR,.085,.03,.022,x,.22,5.42+z+k*.02,col(0x6a4628),k*.1)})});
  build(VR,{roughness:.7});
  [.72,.9].forEach(function(x,k){[-1,1].forEach(function(e){put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec(x,.257,5.35),vec(x+e*.025,.285,5.4),vec(x+e*.038,.257,5.46)]),10,.007,6),mat(0x8a2a2a),0,0,k*.02)})});
  /* potted pines by the steps */
  [-2.15,2.15].forEach(function(x,k){put(new THREE.LatheGeometry(V([[0,0],[.2,0],[.27,.08],[.31,.28],[.29,.42],[.33,.46],[.28,.46],[.25,.4],[0,.4]]),30),skin(mat(0x3a5266,{roughness:.2,side:THREE.DoubleSide}),'diffuseColor.rgb*=.75+.5*n3(vP*9.);'),x,0,5.75);ground(x,.02,5.75,1,1,.5);
    var T=[K.seg(vec(x,.38,5.75),vec(x+.1,.75,5.72),.04,.03,dark,7),K.seg(vec(x+.1,.75,5.72),vec(x-.06,1.12,5.78),.03,.02,dark,7)],C=[];[[.14,.78,.22],[-.12,.98,.2],[0,1.2,.23],[.2,1.02,.15]].forEach(function(q,n){C.push([K.foliage(q[2],LOW?2:3,k*5+n),M(x+q[0],q[1],5.75+(n%2?.06:-.05),0,n,0,1,.55,1),rgb(.12,.25,.15)])});put(merge(T),vmat(),0,0,0);put(merge(C),vmat({roughness:.9}),0,0,0)});
  /* glass wind chime */
  put(new THREE.SphereGeometry(.07,18,12,0,6.283,0,2.1),mat(0xa8d0e0,{transparent:true,opacity:.45,roughness:.05,side:THREE.DoubleSide}),2.2,FY+2.35,4.6);S.chime=put(new THREE.PlaneGeometry(.06,.2),mat(0xd8604a,{side:THREE.DoubleSide}),2.2,FY+2.02,4.6);put(new THREE.CylinderGeometry(.002,.002,.5,3),mat(0xc8c0b0),2.2,FY+2.36,4.6);
  /* lamplight through the paper, on the boards outside */
  [[-2.67,2.9],[2.67,2.9],[0,2.4]].forEach(function(q){var o=put(new THREE.PlaneGeometry(q[1],1.9),follow(new THREE.MeshBasicMaterial({map:haloTex,color:0xffa050,blending:THREE.AdditiveBlending,transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),.3),q[0],FY+.012,3.85);o.rotation.x=-Math.PI/2});
  lit.forEach(function(k){if(k.m.blending===THREE.AdditiveBlending)k.sprite=true});
  /* fairy lights */
  var fl=[];function string(a,b,sag,n){for(var k=0;k<=n;k++){var t=k/n;fl.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(Math.PI*t)*sag,a[2]+(b[2]-a[2])*t])}}
  string([-3.9,FY+2.8,-3],[0,FY+2.85,-3],.22,18);string([0,FY+2.85,-3],[3.9,FY+2.8,-3],.22,18);string([-3.9,FY+2.8,-3],[-3.9,FY+2.8,3],.35,22);string([3.9,FY+2.8,-3],[3.9,FY+2.8,3],.35,22);string([-3.9,FY+2.75,3],[3.9,FY+2.75,-3],.35,30);string([3.9,FY+2.75,3],[-3.9,FY+2.75,-3],.35,30);
  var fm=new THREE.InstancedMesh(new THREE.SphereGeometry(.025,6,5),follow(glow(0xffd898),.08),fl.length),fp=new Float32Array(fl.length*3);fl.forEach(function(q,k){fm.setMatrixAt(k,M(q[0],q[1],q[2]));fp.set(q,k*3)});H.add(fm);
  var fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fp,3));H.add(new THREE.Points(fg,follow(new THREE.PointsMaterial({map:haloTex,color:0xffb860,size:.26,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),0)));
  /* stepping stones from the path */
  for(i=0;i<5;i++){var g5=blob(.5,2,.16,1.4,i*2.3);g5.scale(1,.16,.75);put(g5,skin(mat(0x4a4a58),'diffuseColor.rgb*=.6+.5*n3(vP*6.)+.3*n3(vP*30.);','n3(vP*14.)*.008'),(r()-.5)*.35,.03,6.7+i*.85)}
})();
/* confetti waits out of sight */
var CN=K.LOW?110:190, conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.07,.045),glow(0xffffff,{side:THREE.DoubleSide}),CN), cv=[]; conf.frustumCulled=false; conf.visible=false; H.add(conf);
var DM=new THREE.Object3D(), CC=new THREE.Color();

/* ---------- furnishing ---------- */
function drawFrame(t,cfg){
  var c=t.image,g=c.getContext('2d'),a=c.width,b=c.height;g.fillStyle='#e8d8c4';g.fillRect(0,0,a,b);
  if(cfg.img){var w=a-36,h=b-36,k=Math.max(w/cfg.img.width,h/cfg.img.height),sw=w/k,sh=h/k;g.drawImage(cfg.img,(cfg.img.width-sw)/2,(cfg.img.height-sh)/2,sw,sh,18,18,w,h)}
  else drawArt(g,cfg.art||0,18,18,a-36,b-36);
  t.needsUpdate=true;
}
function emptyRoom(){
  if(!room)return; H.remove(room);
  room.traverse(function(o){if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.material){if(o.material.map&&o.material.map!==haloTex)o.material.map.dispose();o.material.dispose()}});
  room=null; owned=[];
}
function setRoom(cfg){
  emptyRoom(); room=new THREE.Group(); H.add(room);
  var st=STYLES[cfg.style]||STYLES.birthday, I=[], i, a;
  S.items=[]; S.circles=[[0,-.7,1],[3.35,2.45,.3],[-3.35,2.45,.34]]; S.flames=[]; S.candles=true; S.gifts=[]; S.record=null; S.spin=false; S.frames=[]; S.centreKind=cfg.centre; S.jarLeft=[]; S.wishes=cfg.wishes|0;
  function item(type,i,x,y,z,sx,sz,reach,mark){S.items.push({type:type,i:i,x:x,y:FY+y,z:z,sx:sx,sz:sz,reach:reach,used:false,mark:mark?hal(0xffd9a0,.5,.5,x,FY+mark,z,room,0):null})}
  var rug=ctex(512,384,function(g,w,h){g.fillStyle=st.rug;g.fillRect(0,0,w,h);g.strokeStyle=st.edge;g.lineWidth=8;g.strokeRect(22,22,w-44,h-44);g.lineWidth=2;g.strokeRect(38,38,w-76,h-76);g.fillStyle='rgba(255,205,210,.28)';var q=rng(3);for(var k=0;k<40;k++){var x=60+q()*(w-120),y=60+q()*(h-120);for(var n=0;n<5;n++){g.beginPath();g.ellipse(x+Math.cos(n*1.257)*7,y+Math.sin(n*1.257)*7,6,4,n*1.257,0,7);g.fill()}}});
  put(new THREE.PlaneGeometry(4.4,3.2),mat(0xffffff,{map:rug,roughness:1}),0,FY+.014,-.5,room).rotation.x=-Math.PI/2;
  var fringe=[],fc=col(st.edge).multiplyScalar(.7);for(i=0;i<104;i++)fringe.push([new THREE.BoxGeometry(.075,.004,.012),M((i%2?1:-1)*2.232,FY+.014,-2.08+Math.floor(i/2)*.0615,0,(i*37%10-5)*.03),fc]);put(merge(fringe),vmat({roughness:1}),0,0,0,room);
  /* plump square cushions with piping and a button */
  [[-1.5,-.7,.1],[1.0,.8,-.5],[-.95,.75,.55]].forEach(function(q,k){var g=new THREE.SphereGeometry(1,LOW?24:36,LOW?14:22),gp=g.attributes.position;for(var n=0;n<gp.count;n++){var x=gp.getX(n),y=gp.getY(n),z=gp.getZ(n),e=function(v){return (v<0?-1:1)*Math.pow(Math.abs(v),.5)},rr=Math.hypot(x,z)||1,f=Math.min(1.32,1/Math.max(Math.abs(x/rr),Math.abs(z/rr))),px=x*f*.29,pz=z*f*.29,d=Math.hypot(px,pz);gp.setXYZ(n,px,e(y)*.075*(1-.55*Math.exp(-d*d*90)),pz)}g.computeVertexNormals();
    var c=col(st.cushions[k]).multiplyScalar(.62),P=[];I.push([g,M(q[0],FY+.085,q[1],0,q[2],0),c],[new THREE.SphereGeometry(.018,10,8),M(q[0],FY+.128,q[1],0,0,0,1,.6,1),col(st.edge)]);
    for(n=0;n<=32;n++){var a2=n/32*6.283,cx2=Math.cos(a2),sz2=Math.sin(a2),f2=Math.min(1.32,1/Math.max(Math.abs(cx2),Math.abs(sz2)))*.292;P.push(vec(cx2*f2,0,sz2*f2))}I.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.slice(0,32),true),64,.008,6,true),M(q[0],FY+.085,q[1],0,q[2],0),col(st.edge).multiplyScalar(.7)]);ground(q[0],FY+.018,q[1],.95,.95,.45,room)});

  /* on the table */
  var cy=FY+.535, cream=col(0x9c8a7c), pink=col(st.cushions[1]).lerp(col(0xd98aa0),.6);
  function flame(x,y,z,s){var f=put(new THREE.SphereGeometry(.02*s,8,8),follow(glow(0xffd080),.0,owned),x,y,z,room);f.scale.y=1.8;S.flames.push(f,hal(0xffb050,.3*s,.5,x,y,z,room,0))}
  if(cfg.centre==='cake'){
    I.push([new THREE.CylinderGeometry(.42,.42,.02,32),M(0,cy+.01,-.7),col(0x7c7470)],[new THREE.CylinderGeometry(.34,.34,.2,32),M(0,cy+.12,-.7),pink],[new THREE.CylinderGeometry(.345,.345,.04,32),M(0,cy+.22,-.7),cream],[new THREE.CylinderGeometry(.22,.22,.17,32),M(0,cy+.32,-.7),cream]);
    for(i=0;i<14;i++){a=i/14*6.283;I.push([new THREE.SphereGeometry(.035,8,6),M(Math.cos(a)*.31,cy+.245,-.7+Math.sin(a)*.31),cream],[new THREE.SphereGeometry(.028,8,6),M(Math.cos(a)*.2,cy+.41,-.7+Math.sin(a)*.2),pink])}
    for(i=0;i<5;i++){a=i/5*6.283;I.push([new THREE.CylinderGeometry(.011,.011,.14,6),M(Math.cos(a)*.12,cy+.47,-.7+Math.sin(a)*.12),col(0x8fb6d8)]);flame(Math.cos(a)*.12,cy+.57,-.7+Math.sin(a)*.12,1)}
    /* a glass stand, piped cream and strawberries */
    I.push([new THREE.TorusGeometry(.345,.018,8,48),M(0,cy+.035,-.7,Math.PI/2),cream],[new THREE.TorusGeometry(.222,.014,8,40),M(0,cy+.245,-.7,Math.PI/2),cream]);
    for(i=0;i<18;i++){a=i/18*6.283;var dl=.05+.05*Math.abs(Math.sin(i*2.3));I.push([new THREE.CapsuleGeometry(.017,dl,3,8),M(Math.cos(a)*.343,cy+.205-dl/2,-.7+Math.sin(a)*.343),cream])}
    for(i=0;i<7;i++){a=i/7*6.283+.2;I.push([new THREE.ConeGeometry(.03,.055,10),M(Math.cos(a)*.275,cy+.275,-.7+Math.sin(a)*.275,0,0,0),col(0xa82434)],[new THREE.ConeGeometry(.022,.012,6),M(Math.cos(a)*.275,cy+.25,-.7+Math.sin(a)*.275),col(0x3c6a2c)])}
    ground(0,FY+.5365,-.7,1.15,1.15,.5,room);
    item('cake',0,0,.95,-.7,0,.95,2.3,1.35);
  }else if(cfg.centre==='candles'){
    [[0,0,.42],[.2,.12,.28],[-.2,.1,.34],[.1,-.2,.22],[-.12,-.18,.26]].forEach(function(q){I.push([new THREE.CylinderGeometry(.065,.07,q[2],16),M(q[0],cy+q[2]/2,-.7+q[1]),cream]);flame(q[0],cy+q[2]+.05,-.7+q[1],1.4)});
    item('candles',0,0,.85,-.7,0,.95,2.3,1.25);
  }else if(cfg.centre==='flowers'){
    I.push([new THREE.LatheGeometry([[0,0],[.12,0],[.17,.12],[.1,.3],[.13,.36]].map(function(q){return new THREE.Vector2(q[0],q[1])}),20),M(0,cy,-.7),col(0x4a6a9a)]);
    var fr=rng(8);for(i=0;i<26;i++){a=fr()*6.283;var fd=fr()*.26,fy=cy+.5+fr()*.28-fd*.4,fx=Math.cos(a)*fd,fz=-.7+Math.sin(a)*fd;I.push(K.seg(vec(0,cy+.3,-.7),vec(fx,fy,fz),.006,.005,col(0x3c6a48),4));
      var pc=col([0xd86a90,0xe8c0cc,0xd8a050,0xb088d0][i%4]);for(var n=0;n<5;n++)I.push([new THREE.SphereGeometry(.035,6,5),M(fx+Math.cos(n*1.257)*.035,fy,fz+Math.sin(n*1.257)*.035,0,0,0,1,.5,1),pc]);I.push([new THREE.SphereGeometry(.018,6,5),M(fx,fy+.012,fz),col(0xd8b050)])}
    item('flowers',0,0,.95,-.7,0,.95,2.3,1.6);
  }

  /* gift boxes with lids that lift */
  for(i=0;i<Math.min(3,cfg.gifts|0);i++){var q=GIFTS[i],w=q[2],h=q[3],c1=col(q[4]),c2=col(q[5]),B=[],Ld=[];
    B.push([new THREE.BoxGeometry(w,h*.86,w),M(0,h*.43,0),c1],[new THREE.BoxGeometry(w*1.02,h*.86,w*.16),M(0,h*.43,0),c2],[new THREE.BoxGeometry(w*.16,h*.86,w*1.02),M(0,h*.43,0),c2]);
    Ld.push([new THREE.BoxGeometry(w*1.08,h*.2,w*1.08),M(0,0,0),c1],[new THREE.BoxGeometry(w*1.1,h*.21,w*.17),M(0,0,0),c2],[new THREE.BoxGeometry(w*.17,h*.21,w*1.1),M(0,0,0),c2]);
    [-1,1].forEach(function(s){Ld.push([new THREE.TorusGeometry(w*.16,w*.045,8,16),M(s*w*.15,h*.24,0,0,0,s*.5),c2])});
    var G=new THREE.Group();G.position.set(q[0],FY,q[1]);G.rotation.y=q[6];room.add(G);put(merge(B),vmat({roughness:.34}),0,0,0,G);var lid=put(merge(Ld),vmat({roughness:.34}),0,h*.92,0,G);ground(0,.016,0,w*2,w*2,.5,G);
    S.gifts.push({lid:lid,y:h*.92,t:-1,light:hal(0xffe0a0,1.6,0,q[0],FY+h+.15,q[1],room,0)});
    S.circles.push([q[0],q[1],w*.62]); item('gift',i,q[0],h*.7,q[1],[1.55,2.35,1.4][i],[1.05,.6,.85][i],2.3,h+.35)}

  /* cabinet: jar of wishes and record player */
  if(S.wishes){
    put(new THREE.CylinderGeometry(.15,.13,.36,20),mat(0xbfd8e8,{transparent:true,opacity:.32,roughness:.1}),-3.6,FY+.94,-1.2,room);var jr=rng(4);
    for(i=0;i<16;i++)I.push([new THREE.BoxGeometry(.07,.05,.015),M(-3.6+(jr()-.5)*.17,FY+.8+jr()*.24,-1.2+(jr()-.5)*.17,jr()*3,jr()*3,0),col([0xd8a8b8,0xd8c898,0xa0c0d8][i%3])]);
    hal(0xffc0d8,.8,.24,-3.6,FY+.94,-1.2,room,0); item('jar',0,-3.6,.95,-1.2,-2.55,-1.15,2.1,1.35)}
  if(cfg.tune){
    box(I,.5,.1,.6,-3.6,FY+.8,-.15,col(0x7a2a20));I.push([new THREE.CylinderGeometry(.03,.05,.3,10),M(-3.68,FY+.98,-.5),gold],[new THREE.CylinderGeometry(.3,.04,.42,24,1,true),M(-3.5,FY+1.28,-.42,.3,0,-.7),gold]);
    S.record=put(merge([[new THREE.CylinderGeometry(.22,.22,.015,32),M(0,0,0),col(0x141214)],[new THREE.CylinderGeometry(.07,.07,.018,20),M(0,.002,0),col(0xd9a050)],[new THREE.BoxGeometry(.03,.019,.05),M(.1,.002,0),col(0x3a3038)]]),vmat({roughness:.4}),-3.6,FY+.86,-.15,room);
    item('record',0,-3.6,.95,-.15,-2.55,-.1,2.1,1.2)}

  /* pictures on the walls */
  (cfg.frames||[]).slice(0,8).forEach(function(f,k){var s=SLOTS[FILL[k]],t=ctex(512,Math.round(512*s[5]/s[4]),function(){});drawFrame(t,f);
    var g=new THREE.Group();g.position.set(s[0],FY+s[1],s[2]);g.rotation.y=s[3];room.add(g);var fw=s[4],fh=s[5],FR=[],fcx=col(0x6e452a);[-1,1].forEach(function(e){FR.push([new THREE.BoxGeometry(fw+.12,.05,.055),M(0,e*(fh/2+.032),.012),fcx],[new THREE.BoxGeometry(.05,fh+.02,.055),M(e*(fw/2+.032),0,.012),fcx],[new THREE.BoxGeometry(fw+.02,.014,.066),M(0,e*(fh/2+.008),.012),gold],[new THREE.BoxGeometry(.014,fh+.02,.066),M(e*(fw/2+.008),0,.012),gold])});put(merge(FR),woodSkin(vmat({roughness:.38}),0,true),0,0,0,g);
    var sd=put(new THREE.PlaneGeometry(fw+.5,fh+.5),new THREE.MeshBasicMaterial({map:haloTex,color:0x000000,transparent:true,opacity:.5,depthWrite:false}),.02,-.06,-.03,g);put(new THREE.PlaneGeometry(s[4],s[5]),follow(new THREE.MeshBasicMaterial({map:t,color:0xa8a098}),.1,owned),0,0,.012,g);
    S.frames.push({t:t,cfg:f}); var side=s[3]!==0; item('frame',k,s[0],s[1],s[2],side?2.5:s[0]*.95,side?s[2]+.6:-2,2.7,0)});

  /* bunting that spells the message, one flag per written letter */
  var msg=cfg.banner||'', ch=typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter().segment(msg),function(x){return x.segment}):Array.from(msg), gap=Math.min(.44,7/Math.max(1,ch.length));
  ch.forEach(function(c,k){if(c===' ')return;var u=(k-(ch.length-1)/2)/Math.max(4,ch.length/2),x=(k-(ch.length-1)/2)*gap,z=gap/.44,
    t=ctex(96,120,function(g){g.fillStyle=st.flags[k%st.flags.length];g.beginPath();g.moveTo(0,0);g.lineTo(96,0);g.lineTo(96,92);g.lineTo(48,120);g.lineTo(0,92);g.fill();g.fillStyle='#3b2030';g.font='600 62px Georgia,"Noto Serif Malayalam",serif';g.textAlign='center';g.fillText(c,48,72,88)});
    put(new THREE.PlaneGeometry(.36*z,.45*z),follow(new THREE.MeshBasicMaterial({map:t,transparent:true,color:0xb0a49c,side:THREE.DoubleSide}),.1,owned),x,FY+2.58+u*u*.16,-2.95,room).rotation.z=u*.1});

  /* decorations */
  S.fly=[];
  if(st.decor==='branches')[-3.3,3.3].forEach(function(x,s){var br=rng(20+s);I.push([new THREE.LatheGeometry([[0,0],[.16,0],[.22,.25],[.12,.55],[.15,.62]].map(function(q){return new THREE.Vector2(q[0],q[1])}),20),M(x,FY,-2.55),col(0x5a7a8a)]);
    for(var k=0;k<6;k++){var e=vec(x+(br()-.5)*1,FY+1.4+br()*.7,-2.55+(br()-.5)*.7),b0=vec(x,FY+.55,-2.55);I.push(K.seg(b0,e,.018,.006,dark,5));for(var n=0;n<9;n++){var t=.35+br()*.65;I.push([new THREE.SphereGeometry(.03+br()*.02,6,5),M(b0.x+(e.x-b0.x)*t+(br()-.5)*.1,b0.y+(e.y-b0.y)*t+(br()-.5)*.1,b0.z+(e.z-b0.z)*t+(br()-.5)*.1),col([0xd88aa8,0xe0b0c0][n%2])])}}});
  else{var hg=null;if(st.decor==='hearts'){var s=new THREE.Shape();s.moveTo(0,-.24);s.bezierCurveTo(-.36,.02,-.2,.28,0,.1);s.bezierCurveTo(.2,.28,.36,.02,0,-.24);hg=new THREE.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSize:.035,bevelThickness:.05,bevelSegments:5,curveSegments:16});hg.translate(0,0,-.03)}
    [[-2.75,2.0,-2.4],[-3.15,2.35,-2.0],[-2.45,2.45,-2.0],[3.05,2.15,-2.3],[3.4,2.4,-1.9],[2.75,2.5,-2.0]].forEach(function(b,k){var g=new THREE.Group();g.position.set(b[0],FY+b[1]-.1,b[2]);room.add(g);var o=put(hg?hg.clone():new THREE.SphereGeometry(.23,24,18),mat(st.fly[k%st.fly.length],{roughness:.14}),0,0,0,g);if(!hg){o.scale.y=1.18;put(new THREE.ConeGeometry(.03,.045,10),o.material,0,-.285,0,g)}put(new THREE.CylinderGeometry(.003,.003,1.5,3),mat(0xd8c8b8),0,-1,0,g);S.fly.push(g)});
    if(hg)hg.dispose()}
  put(merge(I),vmat({roughness:.7,side:THREE.DoubleSide}),0,0,0,room);
  for(i=0;i<CN;i++)conf.setColorAt(i,CC.set(st.flags[i%st.flags.length]).multiplyScalar(.75));conf.instanceColor.needsUpdate=true;
  H.traverse(shade); sortIndoors(); S.entered=false; S.open=0; S.opening=false; S.light=0; S.confettiT=-1; conf.visible=false; S.on=cfg.on!==false; H.visible=S.on; relight();
}
/* a small warm picture of the room for polished things to reflect */
var pm0=new THREE.PMREMGenerator(K.renderer), envT=(function(){var e=new THREE.Scene(),b=function(w,h,d,x,y,z,c){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c,side:THREE.BackSide}));m.position.set(x,y,z);e.add(m);return m};
  b(8,5,8,0,1,0,new THREE.Color(.16,.1,.07));[[2.4,.1,2.4,0,3.3,0,[3.4,2.2,1.2]],[.1,1.6,4,-3.8,1,0,[.9,.55,.3]],[4,1.8,.1,0,1,3.8,[1.5,.9,.45]],[1,.6,.1,2,2,-3.8,[.5,.4,.5]]].forEach(function(q){b(q[0],q[1],q[2],q[3],q[4],q[5],new THREE.Color(q[6][0],q[6][1],q[6][2])).material.side=THREE.FrontSide});
  var t=pm0.fromScene(e,.03);e.traverse(function(o){if(o.geometry){o.geometry.dispose();o.material.dispose()}});pm0.dispose();return t})();
/* things wholly indoors only need to cast a shadow while the lamp's shadows are drawn; moonlight never reaches them */
var indoors=[], bx=new THREE.Box3();
function sortIndoors(){H.updateMatrixWorld(true);indoors=[];H.traverse(function(o){if(!o.isMesh||!o.castShadow||o.isInstancedMesh)return;bx.setFromObject(o);if(bx.min.x>HX-3.3&&bx.max.x<HX+3.3&&bx.min.z>-4.02&&bx.max.z<4.02&&bx.max.y<FY+2.9)indoors.push(o)})}
function shade(o){if(!o.isMesh||!o.material||!o.material.isMeshStandardMaterial)return;var m=o.material;if(!m.transparent){o.castShadow=true;o.receiveShadow=true}if(!m.userData.skin)skin(m,'');m.envMap=envT.texture}
H.traverse(shade);

/* ---------- where feet can go ---------- */
/* returns the floor height at a world point, or null outside the house */
function floor(x,z){
  if(!S.on)return null; var lz=x-HX, lx=-z;
  if(Math.abs(lx)<4.5&&lz>-3.5&&lz<5.05)return FY;
  if(Math.abs(lx)<1.4&&lz>=5.05&&lz<6.2)return FY*(1-(lz-5.05)/1.15);
  return null;
}
function blocked(x,z){
  if(!S.on)return false; var lz=x-HX, lx=-z, ax=Math.abs(lx);
  if(ax>5||lz<-3.8||lz>5.35)return false;
  if(lz>4.55)return ax>1.3;                                   /* veranda rail, open at the steps */
  if(lz>3.45)return ax>4.1;                                   /* veranda */
  if(lz>2.9)return !(ax<1.05&&S.open>.55);                    /* front wall and the sliding doors */
  return ax>3.65||lz<-2.85||(lx<-2.95&&lz>-1.85&&lz<.65);     /* room, cabinet */
}
function inside(P){var lz=P.x-HX;return S.on&&Math.abs(P.z)<4&&lz<2.75&&lz>-3.3}

/* ---------- each frame ---------- */
var V=new THREE.Vector3();
function relight(){
  var f=function(k){var v=k.low+(1-k.low)*S.light;if(k.sprite)k.m.opacity=k.o*v;else k.m.color.copy(k.c).multiplyScalar(v)};
  lit.forEach(f); owned.forEach(f);
  var e=.05+.85*S.light;H.traverse(function(o){if(o.isMesh&&o.material&&o.material.envMap)o.material.envMapIntensity=e});
}
function confetti(){S.confettiT=0;conf.visible=true;cv=[];for(var i=0;i<CN;i++){var a=Math.random()*6.283,s=.6+Math.random()*2.6;cv.push({x:(Math.random()-.5)*.6,y:FY+1.6,z:-.4+(Math.random()-.5)*.6,vx:Math.cos(a)*s,vy:1.6+Math.random()*2.2,vz:Math.sin(a)*s,a:Math.random()*6,b:Math.random()*6,w:2+Math.random()*6})}}
/* returns 'open' when the doors start to slide and 'surprise' when the lights come on */
function update(dt,T,P,still){
  if(!S.on)return null; var ev=null, d=Math.hypot(P.x-(HX+D2),P.z), i;
  if(d<5&&!S.opening){S.opening=true;ev='open'}
  if(S.opening&&S.open<1){S.open=Math.min(1,S.open+dt/1.1);var k=ss(0,1,S.open);S.doors[0].position.x=-.66-1.32*k;S.doors[1].position.x=.66+1.32*k}
  else if(!S.opening){S.doors[0].position.x=-.66;S.doors[1].position.x=.66}
  if(!S.entered&&inside(P)){S.entered=true;ev='surprise';confetti()}
  if(S.entered&&S.light<1){S.light=Math.min(1,S.light+dt/1.2);relight()}
  if(!still&&S.chime)S.chime.rotation.y=Math.sin(T*1.4)*.7;
  if(S.entered){
    S.items.forEach(function(it,n){if(it.mark){it.mark.material.opacity=it.used?0:S.light*(.42+(still?0:.2*Math.sin(T*2.4+n)));}});
    S.flames.forEach(function(f,n){if(n%2===0)f.scale.y=still?1.8:1.8+.3*Math.sin(T*11+n*2);f.visible=S.candles});
    S.gifts.forEach(function(g){if(g.t<0)return;g.t+=dt;var k=ss(0,1,g.t/.7),b=Math.sin(Math.PI*Math.min(1,g.t/.7));g.lid.position.set(-.42*k,g.y+.28*b+.02*k,.1*k);g.lid.rotation.z=.75*k;g.light.material.opacity=.75*Math.max(0,1-Math.abs(g.t-.5)/1.6)+.12*k});
    if(S.record&&S.spin)S.record.rotation.y-=dt*3.4;
    if(!still)S.fly.forEach(function(g,n){g.rotation.z=Math.sin(T*.8+n)*.05;g.rotation.y=Math.sin(T*.5+n*2)*.4});
  }
  if(S.confettiT>=0&&S.confettiT<9){S.confettiT+=dt;
    for(i=0;i<CN;i++){var c=cv[i];if(c.y>FY+.03){c.vx*=1-1.1*dt;c.vz*=1-1.1*dt;c.vy=Math.max(-.75,c.vy-3.4*dt);c.x=Math.max(-3.8,Math.min(3.8,c.x+c.vx*dt));c.z=Math.max(-3,Math.min(3,c.z+c.vz*dt));c.y=Math.min(FY+2.8,Math.max(FY+.025,c.y+c.vy*dt));c.a+=c.w*dt;c.b+=c.w*.7*dt}else{c.a=-Math.PI/2}
      DM.position.set(c.x,c.y,c.z);DM.rotation.set(c.a,c.b,0);DM.updateMatrix();conf.setMatrixAt(i,DM.matrix)}conf.instanceMatrix.needsUpdate=true}
  return ev;
}
function world(it,v){return (v||V).set(HX+it.z,it.y,-it.x)}

return {
  env:envT.texture,
  state:S, setRoom:setRoom, update:update, floor:floor, blocked:blocked, inside:inside, world:world,
  stand:function(it){return {x:HX+it.sz,z:-it.sx}},
  /* round obstacles in world space: [x, z, radius] */
  circles:function(){return S.circles.map(function(c){return [HX+c[1],-c[0],c[2]]})},
  setPhoto:function(i,img){var f=S.frames[i];if(f){f.cfg.img=img;drawFrame(f.t,f.cfg)}},
  /* three warm lights, lent by the garden's lanterns: local position, reach, strength before and after the surprise */
  lights:[[0,FY+1.55,1.5,12,0,1.05],[0,FY+1.9,4.6,9,.4,.8]].map(function(l){return {x:HX+l[2],y:l[1],z:-l[0],d:l[3],from:l[4],to:l[5]}}),
  /* the ceiling lamp, as a spot with real shadows: position, and brightness when lit */
  lamp:{x:HX-.3,y:FY+WH-.24,z:0,power:.95},
  indoorShadows:function(on){indoors.forEach(function(o){o.castShadow=on})},
  openGift:function(i){var g=S.gifts[i];if(g&&g.t<0)g.t=0},
  /* a small second burst, for candles and flowers */
  puff:function(){confetti()},
  nextWish:function(){if(!S.jarLeft.length){for(var i=0;i<S.wishes;i++)S.jarLeft.push(i);S.jarLeft.sort(function(){return Math.random()-.5})}return S.jarLeft.pop()},
  dispose:function(){emptyRoom();envT.dispose();H.traverse(function(o){if(o.material&&o.material.map)o.material.map.dispose()})}
};
}
