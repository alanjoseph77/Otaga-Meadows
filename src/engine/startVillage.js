/*
 * Moon garden engine. startGarden(host, options) draws the 3D garden inside `host` and returns
 * the controls the React component uses. All text, buttons and cards live in Garden.jsx;
 * this file only knows about the scene, walking, sound, the notes along the path and the stars.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { createHouse, HX, REST_X } from './house';
import { createDeck, nearDeck, WALK, FACING, CX, CZ } from './fireworks';
import { treeKit } from './trees';
import { createScreen } from './screen';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * options:
 *   name, noteCount     who the walk is for, and how many notes hang along the path
 *   house               what stands in the surprise house: {on, style, banner, gifts, centre, wishes, tune, frames:[{art,img}]}
 *   show                the fireworks: {on, words}; the name is added by itself
 *   on                  callbacks: onNote(i,found), onNoteClose(), onLetter(), onStroll(bool), onMuted(bool), onTouch(),
 *                       onHouse('near'|'surprise'|'leave'), onFocus(item|null), onItem(item), onItemClose(), onLeft(number still unopened),
 *                       onTour({index,place,total}|null), onShow('near'|'leave'|'start'|'end')
 *   adaptive            lower the resolution on slow devices (default true)
 * Returns null when the browser cannot start 3D graphics.
 */
export function startGarden(host, options) {
var opt=Object.assign({name:'',noteCount:0,adaptive:true,house:{on:false},show:{on:false},screen:{on:false},on:{}},options);
function call(name){var cb=opt.on&&opt.on[name];if(typeof cb==='function')cb.apply(null,[].slice.call(arguments,1))}

var cv=document.createElement('canvas');
cv.className='gd-world';
cv.setAttribute('aria-label','A moonlit garden with a gravel path, paper lamps and a lotus pond, seen from eye height');
var renderer=null;
try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true})}catch(err){return null}
host.appendChild(cv);

/* every listener is remembered, so dispose() can take them all away again */
var offs=[], disposed=false, rafId=0;
function listen(el,type,fn,o){el.addEventListener(type,fn,o);offs.push(function(){el.removeEventListener(type,fn,o)})}

var LOW=matchMedia('(pointer:coarse)').matches;
var DPR=Math.min(window.devicePixelRatio||1,2);
renderer.setPixelRatio(DPR);
/* phones held upright see more of the garden with a wider lens */
function baseFov(){return innerWidth<innerHeight*.8?78:66}
// ===== BUILDING BLOCKS, SHARED WITH THE HOUSE AND THE FIREWORKS DECK =====
function ss(e0,e1,v){var k=(v-e0)/(e1-e0);k=k<0?0:k>1?1:k;return k*k*(3-2*k)}
/* xorshift, warmed up so nearby seeds do not start alike */
function rng(seed){var s=(Math.imul(seed|0,2654435761)>>>0)||7;function n(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}n();n();n();return n}
var R=rng(2026);
function opts(base,extra){if(extra)for(var k in extra)base[k]=extra[k];return base}
function solidMat(c,extra){return new THREE.MeshStandardMaterial(opts({color:c,roughness:.92,metalness:0},extra))}
function paintMat(extra){return solidMat(0xffffff,opts({vertexColors:true},extra))}
function flat(c,extra){return new THREE.MeshBasicMaterial(opts({color:c},extra))}
function col(h){return new THREE.Color(h)}
function rgb(r,g,b){return new THREE.Color().setRGB(r,g,b)}
function vec(x,y,z){return new THREE.Vector3().set(x,y,z)}
var scene=new THREE.Scene(), tint=new THREE.Color(), PLAIN=new THREE.Color(1,1,1), tmpV=new THREE.Vector3(), O3=new THREE.Object3D();
/* a placing matrix: position, rotation, then one scale or three */
var EU=new THREE.Euler(), QM=new THREE.Quaternion(), PV3=new THREE.Vector3(), SV3=new THREE.Vector3();
function M(x,y,z,rx,ry,rz,sx,guideYaw,sz){var k=sx==null?1:sx;EU.set(rx||0,ry||0,rz||0);return new THREE.Matrix4().compose(PV3.set(x||0,y||0,z||0),QM.setFromEuler(EU),SV3.set(k,guideYaw==null?k:guideYaw,sz==null?k:sz))}
/* bake a list of [geometry, matrix, colour] into one geometry with colours per vertex; shade darkens faces that drag down */
function fuse(list,shade){
  var parts=[],total=0;
  for(var i=0;i<list.length;i++){var g=list[i][0];g=g.index?g.toNonIndexed():g.clone();if(!g.getAttribute('normal'))g.computeVertexNormals();if(list[i][1])g.applyMatrix4(list[i][1]);parts.push(g);total+=g.getAttribute('position').count}
  var PA=new Float32Array(total*3),NA=new Float32Array(total*3),CA=new Float32Array(total*3),w=0;
  parts.forEach(function(g,i){var c=list[i][2]||PLAIN,p=g.getAttribute('position'),n=g.getAttribute('normal'),vc=g.getAttribute('color');
    PA.set(p.array,w);NA.set(n.array,w);
    for(var j=0;j<p.count;j++){var f=shade?1-shade*(.5-.5*n.getY(j)):1,o=w+j*3;CA[o]=c.r*f*(vc?vc.getX(j):1);CA[o+1]=c.g*f*(vc?vc.getY(j):1);CA[o+2]=c.b*f*(vc?vc.getZ(j):1)}
    w+=p.count*3;g.dispose()});
  return attrs({position:PA,normal:NA,color:CA})}
/* a geometry from named arrays of xyz triples */
function attrs(o){var g=new THREE.BufferGeometry();for(var k in o)g.setAttribute(k,new THREE.BufferAttribute(o[k],3));return g}
/* a cloud of points, each one moved by hand every frame */
function cloud(n,m){var pts=new THREE.Points(attrs({position:new Float32Array(n*3)}),m);pts.frustumCulled=false;scene.add(pts);return pts}
function wob(x,y,z){return Math.sin(x*2.1+Math.cos(z*1.3+y))*.55+Math.sin(y*1.7-x*.8+z*2.4)*.45}
/* a lumpy round shape with soft normals */
function blob(r,detail,amp,freq,seed){var g=new THREE.IcosahedronGeometry(1,detail),p=g.getAttribute('position'),n=g.getAttribute('normal');
  for(var i=0;i<p.count;i++){tmpV.fromBufferAttribute(p,i).normalize();var k=r*(1+amp*wob(tmpV.x*freq+seed,tmpV.y*freq-seed*.5,tmpV.z*freq+seed*.3));p.setXYZ(i,tmpV.x*k,tmpV.y*k,tmpV.z*k);n.setXYZ(i,tmpV.x,tmpV.y,tmpV.z)}return g}
/* a mass of leaves: lumpy, lighter where the sky reaches it */
function foliage(r,detail,seed){var g=blob(r,detail,.2,1.7,seed),p=g.getAttribute('position'),c=new Float32Array(p.count*3);
  for(var i=0;i<p.count;i++){var y=p.getY(i)/r,v=.56+.38*y+.14*wob(p.getX(i)*4/r+seed,p.getY(i)*4/r,p.getZ(i)*4/r);v=Math.max(.28,Math.min(1.12,v));c[i*3]=c[i*3+1]=c[i*3+2]=v}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
/* a leaf or petal, pointing along +x, facing up */
function petal(len,wid,cup){var c=cup||0,h=wid/2,a=[0,0,0],p1=[len*.35,c,h],p2=[len*.7,c*.8,h*.84],p3=[len,c*.3,0],p4=[len*.7,c*.8,-h*.84],p5=[len*.35,c,-h],v=[].concat(a,p1,p2,a,p2,p3,a,p3,p4,a,p4,p5),g=new THREE.BufferGeometry(),nn=[];
  for(var i=0;i<12;i++)nn.push(0,1,0);g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));return g}
/* a tapering limb from a to b */
var YUP=new THREE.Vector3(0,1,0), QQ=new THREE.Quaternion(), UNIT=new THREE.Vector3(1,1,1);
function seg(a,b,r0,r1,c,sides){var d=new THREE.Vector3().subVectors(b,a),L=d.length(),g=new THREE.CylinderGeometry(r1,r0,L,sides||6,1);g.translate(0,L/2,0);QQ.setFromUnitVectors(YUP,d.divideScalar(L||1));return [g,new THREE.Matrix4().compose(a,QQ,UNIT),c]}
/* one soft round spot, used for every flat */
var haloTex=new THREE.CanvasTexture((function(){var cn=document.createElement('canvas'),S=128;cn.width=cn.height=S;var x=cn.getContext('2d'),im=x.createImageData(S,S);
  for(var j=0;j<S*S;j++){var dx=(j%S-63.5)/64,dy=(Math.floor(j/S)-63.5)/64,d=Math.min(1,Math.sqrt(dx*dx+dy*dy)),a=Math.pow(1-d,2.6)*.85+Math.pow(1-d,9)*.15;im.data.fill(255,j*4,j*4+3);im.data[j*4+3]=Math.round(a*255)}x.putImageData(im,0,0);return cn})());
function halo(c,size,op,x,y,z,nofog){var mt=new THREE.SpriteMaterial({map:haloTex,color:c,transparent:true,depthWrite:false,opacity:op,fog:!nofog});mt.blending=THREE.AdditiveBlending;var sp=new THREE.Sprite(mt);sp.position.set(x,y,z);sp.scale.setScalar(size);scene.add(sp);return sp}
/* value noise for shaders, n3(p) gives 0..1 */
var N3='float hq(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\nfloat h3(vec3 p){return hq(p);}\nfloat n3(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);'+
  'float a=hq(i),b=hq(i+vec3(1.,0.,0.)),c=hq(i+vec3(0.,1.,0.)),d=hq(i+vec3(1.,1.,0.)),e=hq(i+vec3(0.,0.,1.)),f1=hq(i+vec3(1.,0.,1.)),g=hq(i+vec3(0.,1.,1.)),h=hq(i+vec3(1.,1.,1.));'+
  'return mix(mix(mix(a,b,u.x),mix(c,d,u.x),u.y),mix(mix(e,f1,u.x),mix(g,h,u.x),u.y),u.z);}\n';
/* paint a material in the shader, using its world position vTW */
function surf(m,code){m.onBeforeCompile=function(s){
  s.vertexShader='varying vec3 vTW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 tw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ntw=instanceMatrix*tw;\n#endif\nvTW=(modelMatrix*tw).xyz;}');
  s.fragmentShader='varying vec3 vTW;\n'+N3+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code)};
  m.customProgramCacheKey=function(){return 'surf'+code};return m}
function barkTex(m){return surf(m,'float k1=n3(vTW*vec3(9.,1.2,9.)),k2=n3(vTW*vec3(26.,3.,26.));diffuseColor.rgb*=.5+.65*k1*k1+.28*k2;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.85,1.2,1.)+vec3(.01,.022,.018),smoothstep(.62,.78,n3(vTW*.9+7.))*.5);')}
function leafTex(m){return surf(m,'float q1=n3(vTW*4.3),q2=n3(vTW*13.),q3=n3(vTW*37.);diffuseColor.rgb*=.6+.55*q1+.35*q2*q3+.2*q3;')}
/* plants bend in the breeze and lean away from your legs; flowers brighten as you pass */
var FAR=new THREE.Vector3(999,0,999), uT={value:0}, uP={value:FAR.clone()}, uC={value:FAR.clone()};
function windy(m,amt,push,react){m.onBeforeCompile=function(s){
  s.uniforms.uT=uT;s.uniforms.uP=uP;s.uniforms.uC=uC;
  s.vertexShader='uniform float uT;uniform vec3 uP;uniform vec3 uC;\n'+s.vertexShader
  .replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING)&&(defined(USE_COLOR)||defined(USE_INSTANCING_COLOR))\nvColor.rgb*=1.+'+(react||0).toFixed(2)+'*(1.-smoothstep(2.5,8.,distance(instanceMatrix[3].xz,uC.xz)));\n#endif')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec3 root=instanceMatrix[3].xyz;float hh=max(position.y,0.);float ph=dot(root.xz,vec2(.43,.61));'+
    'vec2 bend=vec2(sin(uT*1.1+ph),cos(uT*.9+ph*1.3))*(.07+.03*sin(uT*2.3+ph*2.))*'+amt.toFixed(2)+'*hh*hh;vec2 aw=root.xz-uP.xz;float dd=length(aw)+.0001;float pu='+push.toFixed(2)+'*(1.-smoothstep(.2,1.3,dd))*hh;bend+=aw/dd*pu;'+
    'vec3 wv=vec3(bend.x,-pu*.35*hh,bend.y);vec3 c0=instanceMatrix[0].xyz,c1=instanceMatrix[1].xyz,c2=instanceMatrix[2].xyz;float s2=max(dot(c0,c0),1e-6);transformed+=vec3(dot(c0,wv),dot(c1,wv),dot(c2,wv))/s2;}\n#endif')};
  m.customProgramCacheKey=function(){return 'wind'+amt+push+(react||0)};return m}
/* instanced things; ones standing where the house or the deck goes are hidden while those are there */
var underHouse=[], NOTHING=new THREE.Matrix4().makeScale(0,0,0);
function inClear(x,z,m){var az=Math.abs(z);return (x>HX-3.8-m&&x<HX+6.2+m&&az<4.9+m)||(x>HX&&x<-30.2&&az<1.25+m*.5)}
function place1or2(x,z,m){return inClear(x,z,m)?1:nearDeck(x,z,m)?2:(SCR&&Math.hypot(x-SCR.x,z-SCR.z)<9.5+m)?3:0}
function many(geo,m,n){var im=new THREE.InstancedMesh(geo,m,n);im.frustumCulled=false;im.count=0;scene.add(im);return im}
function stamp(o,x,y,z,rx,ry,rz,sx,guideYaw,sz,c,wide){var w=place1or2(x,z,wide||.25),mx=M(x,y,z,rx,ry,rz,sx,guideYaw,sz);if(w)underHouse.push({o:o,i:o.count,m:mx,w:w});o.setMatrixAt(o.count,mx);if(c)o.setColorAt(o.count,c);o.count++}
function setClearing(w,on){underHouse.forEach(function(p){if(p.w===w){p.o.setMatrixAt(p.i,on?NOTHING:p.m);p.o.instanceMatrix.needsUpdate=true}})}
function catchy(m){m.userData.catch=true;return m}

// ===== THE LAY OF THE LAND =====
/* the walk: a loop round the pond, wider to the north and east */
var LOOP=[36,38.5,35,40.5,37.5,33,31,34.5,39.5,36.5,41.5,38];
var curve=new THREE.CatmullRomCurve3(LOOP.map(function(r,i){var a=i/LOOP.length*Math.PI*2;return new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r)}),true,'centripetal');
curve.arcLengthDivisions=1000;
var LEN=curve.getLength(), NS=720, sx=new Float32Array(NS), sz=new Float32Array(NS), tgx=new Float32Array(NS), tgz=new Float32Array(NS);
(function(){var p=new THREE.Vector3(),t=new THREE.Vector3();for(var i=0;i<NS;i++){curve.getPointAt(i/NS,p);curve.getTangentAt(i/NS,t);sx[i]=p.x;sz[i]=p.z;tgx[i]=t.x;tgz[i]=t.z}})();
function at(u){u-=Math.floor(u);var k=Math.min(NS-1,Math.floor(u*NS));return {x:sx[k],z:sz[k],tx:tgx[k],tz:tgz[k],nx:-tgz[k],nz:tgx[k]}}
/* the plank bridge runs along z=0 from the island to the shore, then a straight path to the loop */
var BX0=3.3, BX1=14.7, SPUR1=36, house=null, stage=null;
function distPath(x,z){var best=Infinity,idx=0;for(var k=0;k<NS;k+=2){var d2=(x-sx[k])*(x-sx[k])+(z-sz[k])*(z-sz[k]);if(d2<best){best=d2;idx=k}}
  var d=Math.sqrt(best);if(x>BX1-.5&&x<SPUR1+1&&Math.abs(z)<d)d=Math.abs(z);return {d:d,i:idx}}
/* the stretch through the bamboo grove */
var A0=.64, A1=.73, TUN0=.905, TUN1=.95;
function inTunnel(u){u-=Math.floor(u);return u>TUN0-.006&&u<TUN1+.006}
/* a torii over the path to the bridge, a pagoda beyond the pond, and stone lanterns round the water */
var TORII_X=30, PAGODA=[-9,47], STONES=[], FEATURE=[{x:24,z:-6.5,s:1,big:1},{x:-27,z:-9,s:1,big:1},{x:-5.5,z:41.5,s:1,big:1},{x:39,z:-16,s:1,big:1}];
function inArch(u){u-=Math.floor(u);return u>A0-.012&&u<A1+.012}
/* the point on the path in front of the house */
/* the photo screen stands in the meadow inside the loop, facing the path */
var SCR=(function(){var p=at(.17),r=Math.hypot(p.x,p.z),nx=-p.x/r,nz=-p.z/r;return {x:p.x+nx*11,z:p.z+nz*11,ry:Math.atan2(-nx,-nz)}})();
window.__probe=function(){var o=[];for(var u=0;u<1;u+=.025){var q=at(u);o.push([+u.toFixed(3),+q.x.toFixed(1),+q.z.toFixed(1),Math.round(Math.atan2(q.z,q.x)*57.3)])}return {path:o,LEN:LEN,deck:[CX,CZ],HX:HX,SCR:[SCR.x,SCR.z],PAG:PAGODA,A:[A0,A1,TUN0,TUN1]}};
var HU=(function(){var b=0,bd=1e9;for(var k=0;k<NS;k++)if(sx[k]<0&&Math.abs(sz[k])<bd){bd=Math.abs(sz[k]);b=k}return b/NS})();

var WATER=-.3;
function shoreR(a){return 12.6+.9*Math.sin(2*a+.4)+.55*Math.sin(3*a+2.1)+.3*Math.sin(5*a+.9)}
/* FLATS: the player's land and the market have level ground, easing back to the hills just outside */
var FLATS=[];
function height(x,z){var r=Math.sqrt(x*x+z*z),a=Math.atan2(z,x),e=shoreR(a);
  var h=-1.35*(1-ss(e-2.2,e+1.1,r))+2.5*(1-ss(2.6,4.6,r))+.6*ss(45,54,r)*(.65+.35*Math.sin(a*5+1));
  for(var fi=0;fi<FLATS.length;fi++){var F=FLATS[fi],c=Math.cos(F.ry),s2=Math.sin(F.ry),dx=x-F.x,dz=z-F.z,lx=dx*c-dz*s2,lz=dx*s2+dz*c,k=1-ss(0,1.6,Math.max(Math.abs(lx)-F.hw,Math.abs(lz)-F.hd,0));if(k>0)h+=(F.y-h)*k}
  return h}
function bridgeY(x){return .3+1.35*Math.sin(Math.PI*(x-BX0)/(BX1-BX0))}
STONES=[0.95,1.85,2.55,3.35,4.15,5.0,5.75].map(function(a){var r=shoreR(a)+1.7;return [Math.cos(a)*r,Math.sin(a)*r]}).filter(function(p){return !nearDeck(p[0],p[1],1)}).concat([[15.7,2.2],[15.7,-2.2]]);
/* Plots beside the walk. 0-8: showcase homes (10.4 x 9.1 m). 9: the player's starter plot, 10-11: the land next to it for sale
   (each 16 x 14 m inside the fence). 12: the market street, across the lane (inside the loop). Local +z always faces the path. */
function plotAt(u,side,hw,hd,gap){var p=at(u),rr=Math.hypot(p.x,p.z),ox=p.x/rr,oz=p.z/rr,off=(hd+(gap||3.3))*side,cx=p.x+ox*off,cz=p.z+oz*off;
  var ry=side>0?Math.atan2(-ox,-oz):Math.atan2(ox,oz),loc=function(lx,lz){var c=Math.cos(ry),s2=Math.sin(ry);return [cx+lx*c+lz*s2,cz-lx*s2+lz*c]};var h=loc(0,-2.3);
  return {u:u,x:cx,z:cz,ry:ry,loc:loc,hx:h[0],hz:h[1],hw:hw,hd:hd}}
var PLOTS=[.962,.008,.055,.102,.149,.196,.745,.792,.839].map(function(u){return plotAt(u,1,5.3,4.7)});
/* plots 10 and 11 sit either side of 9 in one straight row, turned the same way, so the three share fence lines (16 m apart) */
function plotBeside(P,dx){var w=P.loc(dx,0),cx=w[0],cz=w[1],ry=P.ry,loc=function(lx,lz){var c=Math.cos(ry),s2=Math.sin(ry);return [cx+lx*c+lz*s2,cz-lx*s2+lz*c]};var h=loc(0,-2.3);
  return {u:P.u,x:cx,z:cz,ry:ry,loc:loc,hx:h[0],hz:h[1],hw:P.hw,hd:P.hd,beside:dx}}
(function(){var P=plotAt(.57,1,8.3,7.3);PLOTS.push(P);
  /* which way along the row the lane runs back (towards smaller u): plot 10 goes that side, plot 11 the other */
  var q=at(P.u-.03),c=Math.cos(P.ry),s2=Math.sin(P.ry),sx=((q.x-P.x)*c-(q.z-P.z)*s2)<0?-1:1;
  PLOTS.push(plotBeside(P,sx*16));PLOTS.push(plotBeside(P,-sx*16));
  /* the market faces plot 10 from across the lane */
  var N=PLOTS[10],u=P.u,best=1e9,bu=u;for(var k=0;k<400;k++){var uu=P.u-.2+k*.001,pp=at(uu),d=Math.hypot(pp.x-N.x,pp.z-N.z);if(d<best){best=d;bu=uu}}
  PLOTS.push(plotAt(bu,-1,11.5,5,4.9));})();
PLOTS.forEach(function(P,i){P.i=i;P.big=i>=9;P.market=i===12});
/* the three plots are one level terrace; the market has its own level */
FLATS=PLOTS.filter(function(P){return P.big}).map(function(B){return {x:B.x,z:B.z,ry:B.ry,hw:B.hw,hd:B.hd,y:height(B.market?B.x:PLOTS[9].x,B.market?B.z:PLOTS[9].z)}});
PLOTS.forEach(function(P){STONES.push(P.loc(P.big?2.4:3.2,P.hd+.2))});
function plotLocal(x,z){for(var i=0;i<PLOTS.length;i++){var P=PLOTS[i],c=Math.cos(P.ry),s2=Math.sin(P.ry),dx=x-P.x,dz=z-P.z,lx=dx*c-dz*s2,lz=dx*s2+dz*c;if(Math.abs(lx)<P.hw&&Math.abs(lz)<P.hd)return [lx,lz,i]}return null}
function inPlot(x,z,m){return PLOTS.some(function(P){var c=Math.cos(P.ry),s2=Math.sin(P.ry),dx=x-P.x,dz=z-P.z,lx=dx*c-dz*s2,lz=dx*s2+dz*c;return Math.abs(lx)<P.hw+m&&Math.abs(lz)<P.hd+m})}
function onBridge(x,z){return x>BX0-.4&&x<BX1+.4&&Math.abs(z)<.88}
function groundY(x,z){if(window.__floor){var ff=window.__floor(x,z);if(ff!=null)return ff}var f=scr?scr.floor(x,z):null;if(f!==null)return f;f=house?house.floor(x,z):null;if(f!==null)return f;f=stage?stage.floor(x,z):null;if(f!==null)return f;var h=height(x,z);return onBridge(x,z)?Math.max(h,bridgeY(x)):h}

// ~~ where trees and lamps stand ~~
var hideInMirror=[], circles=[], PR=.3;
function block(x,z,r){circles.push([x,z,r,place1or2(x,z,r)])}
/* take away walls within r of (x, z), e.g. a fence opened between two plots you own */
window.__unblock=function(x,z,r){circles=circles.filter(function(c){return Math.hypot(c[0]-x,c[1]-z)>r})};
var spots=[];
(function(){var kinds=['round','pine','round','maple','shrub'],tries=0;
  function free(x,z){var w=distPath(x,z);if(w.d<4.2||(inArch(w.i/NS)&&w.d<9))return false;if(height(x,z)<.05||inClear(x,z,1.5)||nearDeck(x,z,2.5)||inPlot(x,z,3))return false;
    return spots.every(function(o){return Math.hypot(x-o.x,z-o.z)>=4.4})}
  while(spots.length<84&&tries++<2600){var ang=R()*6.283,rad=18+R()*36,px=rad*Math.cos(ang),pz=rad*Math.sin(ang);if(free(px,pz)&&Math.hypot(px-SCR.x,pz-SCR.z)>12&&Math.hypot(px-PAGODA[0],pz-PAGODA[1])>7&&Math.abs(px-TORII_X)+Math.abs(pz)>5)spots.push({x:px,z:pz,s:.8+R()*.6,ry:R()*6.283,kind:kinds[spots.length%5]})}
})();
var lamps=[], lights=[];
(function(){
  var every=10.5,count=Math.floor(LEN/every),onSpur=function(x,z){return Math.abs(z)<1.7&&((x>BX1&&x<SPUR1+1)||(x<-29.5&&x>HX))};
  for(var i=0;i<count;i++){var u=(i+.3)/count;if(inArch(u)||inTunnel(u)||Math.abs(u-.17)<6.5/LEN)continue;var pt=at(u),s=i%2?1:-1,pos=[pt.x+pt.nx*1.8*s,pt.z+pt.nz*1.8*s];if(onSpur(pos[0],pos[1]))pos=[pt.x-pt.nx*1.8*s,pt.z-pt.nz*1.8*s];lamps.push(pos)}
  [[25.5,-1.7]].forEach(function(e){lamps.push(e)});
  for(var l=0;l<lamps.length;l++)lights.push({x:lamps[l][0],z:lamps[l][1],r:4.4,c:[1,.62,.3],i:.22});
  for(var u2=A0;u2<=A1;u2+=3/LEN){var g=at(u2);lights.push({x:g.x,z:g.z,r:3.2,c:[1,.78,.45],i:.16})}
  lights.push({x:0,z:0,r:5.5,c:[1,.55,.72],i:.16});
  for(var u3=TUN0;u3<=TUN1;u3+=2/LEN){var g3=at(u3);lights.push({x:g3.x,z:g3.z,r:3,c:[.7,.55,1],i:.06})}
  STONES.forEach(function(p){lights.push({x:p[0],z:p[1],r:3.6,c:[1,.66,.36],i:.2})});
  PLOTS.forEach(function(P){var f=P.loc(0,.2);lights.push({x:f[0],z:f[1],r:5.5,c:[1,.7,.42],i:.24})});
})();
/* lamplight on the ground is worked out once, as colour: a soft bell-shaped pool round each source */
var LX=new Float32Array(lights.length*7);lights.forEach(function(l,i){LX.set([l.x,l.z,1/(l.r*l.r),l.c[0]*l.i,l.c[1]*l.i,l.c[2]*l.i,l.r*l.r*6],i*7)});
function glowAt(x,z,out,k){for(var o=0;o<LX.length;o+=7){var ex=x-LX[o],ez=z-LX[o+1],d2=ex*ex+ez*ez;if(d2>LX[o+6])continue;var f=k/Math.pow(1+d2*LX[o+2]*.75,2.2);out[0]+=LX[o+3]*f;out[1]+=LX[o+4]*f;out[2]+=LX[o+5]*f}}
var moonDir=new THREE.Vector3(-.5,.46,-.73).normalize();
/* the moon throws a soft dark patch beside each tree; the ground keeps it painted in */
var SH=spots.map(function(o){var h=3.4*o.s,rr=(o.kind==='shrub'?1.3:2.4)*o.s;return [o.x-moonDir.x/moonDir.y*h,o.z-moonDir.z/moonDir.y*h,1/(rr*rr)]});
function shade(x,z){return SH.reduce(function(f,o){var dx=x-o[0],dz=z-o[1];return f*(1-.45*Math.exp(-(dx*dx+dz*dz)*o[2]))},1)}
var TC=[0,0,0];
function litAt(r,g,b,x,z,k,cap){TC[0]=r;TC[1]=g;TC[2]=b;glowAt(x,z,TC,k);var top=cap||.7;tint.r=TC[0]>top?top:TC[0];tint.g=TC[1]>top?top:TC[1];tint.b=TC[2]>top?top:TC[2];return tint}

// ===== SKY =====
scene.fog=new THREE.FogExp2(0x0b1430,.012);
var camera=new THREE.PerspectiveCamera(baseFov(),innerWidth/Math.max(1,innerHeight),.1,2000); camera.rotation.order='YXZ';
var hemi=new THREE.HemisphereLight(0x5c70b4,0x0e1220,.95); scene.add(hemi);
var moonL=new THREE.DirectionalLight(0xb4c6ff,.5); scene.add(moonL);
var sky=new THREE.Mesh(new THREE.SphereGeometry(900,40,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uT:{value:0},uM:{value:moonDir}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uT;uniform vec3 uM;varying vec3 vD;\n'+N3+'void main(){vec3 d=normalize(vD);float h=d.y;'+
    'vec3 c=mix(vec3(.085,.1,.19),vec3(.028,.045,.11),smoothstep(-.02,.25,h));c=mix(c,vec3(.01,.016,.05),smoothstep(.25,.9,h));'+
    'vec3 nb=normalize(vec3(.32,.5,.8));float b=1.-abs(dot(d,nb));float band=smoothstep(.82,1.,b)*(.45+.9*n3(d*5.+.5*uT*.0))*(1.-.75*smoothstep(.45,.8,n3(d*13.+3.)));'+
    'c+=vec3(.11,.085,.16)*band*smoothstep(0.,.18,h);float m=max(dot(d,uM),0.);c+=vec3(.09,.11,.18)*pow(m,30.)+vec3(.025,.03,.055)*pow(m,5.);'+
    'c+=vec3(.05,.03,.04)*(1.-smoothstep(0.,.12,h))*smoothstep(-.1,0.,h);gl_FragColor=vec4(c,1.);}'}));
sky.renderOrder=-10; scene.add(sky);
var stars=(function(){var n=LOW?1500:2600,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n),q=rng(31);
  for(var i=0;i<n;i++){var y=Math.pow(q(),.7),a=q()*6.283,rr=Math.sqrt(1-y*y);p.set([Math.cos(a)*rr*850,(y*.98+.02)*850,Math.sin(a)*rr*850],i*3);var w=q();c.set(w<.15?[1,.85,.7]:w<.3?[.75,.85,1]:[1,1,1],i*3);s[i]=Math.pow(q(),3)*2.6+.8}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aC',new THREE.BufferAttribute(c,3));g.setAttribute('aS',new THREE.BufferAttribute(s,1));
  var o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uK:{value:DPR}},
    vertexShader:'attribute vec3 aC;attribute float aS;uniform float uT;uniform float uK;varying vec3 vC;void main(){float tw=.7+.3*sin(uT*(1.3+fract(aS*7.)*2.)+position.x*.1);vC=aC*tw*min(1.,aS*.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=aS*uK;}',
    fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.1,d),1.);}'}));
  o.frustumCulled=false;o.renderOrder=-9;scene.add(o);return o})();
var moonTex=(function(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),q=rng(5);g.fillStyle='#eef1ff';g.beginPath();g.arc(128,128,120,0,7);g.fill();
  [[96,100,34],[150,82,22],[160,150,30],[108,168,18],[70,140,14]].forEach(function(m){g.fillStyle='rgba(150,160,190,.35)';g.beginPath();g.arc(m[0],m[1],m[2],0,7);g.fill()});
  for(var i=0;i<40;i++){g.fillStyle='rgba(140,150,180,'+(.08+q()*.12)+')';g.beginPath();g.arc(30+q()*196,30+q()*196,2+q()*7,0,7);g.fill()}
  var gr=g.createRadialGradient(110,110,40,128,128,124);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(30,40,80,.35)');g.fillStyle=gr;g.beginPath();g.arc(128,128,120,0,7);g.fill();
  g.globalCompositeOperation='destination-in';g.beginPath();g.arc(128,128,120,0,7);g.fill();return new THREE.CanvasTexture(c)})();
var moon=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,fog:false,transparent:true,depthWrite:false})); moon.scale.set(40,40,1); scene.add(moon);
var moonHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:0x8ea4ff,blending:THREE.AdditiveBlending,fog:false,transparent:true,opacity:.45,depthWrite:false})); moonHalo.scale.set(230,230,1); scene.add(moonHalo);
var shoot=(function(){var c=document.createElement('canvas');c.width=256;c.height=8;var g=c.getContext('2d'),gr=g.createLinearGradient(0,0,256,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.85,'rgba(220,230,255,.8)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(0,2,256,4);
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),fog:false,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(s);return s})();
var shootT=6, shootA=-1, shootP=new THREE.Vector3(), shootD=new THREE.Vector3();
/* far hills and a dark rim of forest */
(function(){var L=[],q=rng(9);for(var i=0;i<26;i++){var a=i/26*6.283+q()*.2,r=125+q()*30,h=14+q()*22;L.push([new THREE.ConeGeometry(30+q()*20,h,7),M(Math.cos(a)*r,h/2-3,Math.sin(a)*r,0,q()*6),rgb(.025,.035,.06)])}
  var hills=new THREE.Mesh(fuse(L),flat(0xffffff,{vertexColors:true}));scene.add(hills);
  var T3=[];[[.08,.5,1],[.34,.4,.78],[.58,.3,.56],[.79,.21,.34]].forEach(function(t,n){var cg=new THREE.ConeGeometry(t[2]*.5,t[1],9,1);T3.push([cg,M(0,t[0]+t[1]/2,0,0,n*.6),rgb(.75+n*.12,.8+n*.12,.8+n*.1)])});T3.push([new THREE.CylinderGeometry(.03,.05,.2,5),M(0,.1,0),rgb(.5,.4,.35)]);var far=many(fuse(T3,.55),leafTex(paintMat({roughness:.95})),LOW?300:560);far.castShadow=false;
  for(i=0;i<far.instanceMatrix.count;i++){var a2=q()*6.283,r2=53+Math.pow(q(),.8)*32,hh=(r2<62?6.5:8)+q()*(r2<62?4:8),fx=Math.cos(a2)*r2,fz=Math.sin(a2)*r2;if(inPlot(fx,fz,4)||r2<55&&(inClear(fx,fz,3)||Math.hypot(fx-PAGODA[0],fz-PAGODA[1])<6||distPath(fx,fz).d<5)){i--;continue}var gv2=.75+q()*.5;stamp(far,fx,height(fx,fz)-.3,fz,0,q()*6,0,hh*.42,hh,hh*.42,tint.setRGB(.06*gv2,.15*gv2,.11*gv2))}})();

// ===== GROUND =====
var GS=LOW?150:220, groundGeo=new THREE.PlaneGeometry(130,130,GS,GS); groundGeo.rotateX(-Math.PI/2);
(function(){var p=groundGeo.getAttribute('position'),c=new Float32Array(p.count*3),q=rng(3);
  for(var i=0;i<p.count;i++){var x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h);var r=Math.hypot(x,z),d=distPath(x,z).d,n1=wob(x*.21,0,z*.21),n2=q();
    var gr=[.055+.02*n1,.1+.03*n1+.015*n2,.075+.012*n1];
    if(r<4.2){gr=[.06,.115+.02*n2,.08]}
    var shoreK=ss(.25,-.25,h), wet=ss(-.15,-.6,h);gr=[gr[0]+(.075-gr[0])*shoreK,gr[1]+(.07-gr[1])*shoreK,gr[2]+(.065-gr[2])*shoreK];gr=[gr[0]*(1-wet*.5),gr[1]*(1-wet*.5),gr[2]*(1-wet*.45)];
    var pk=1-ss(1.0,1.55,d+.14*n1),gv=.1+.03*n2+.015*n1;gr=[gr[0]+(gv*1.25-gr[0])*pk,gr[1]+(gv*.88-gr[1])*pk,gr[2]+(gv*.62-gr[2])*pk];
    var sh=shade(x,z),k=.9+.15*ss(10,40,r);TC[0]=gr[0]*sh*k;TC[1]=gr[1]*sh*k;TC[2]=gr[2]*sh*k;glowAt(x,z,TC,.9);c.set([Math.min(.8,TC[0]),Math.min(.8,TC[1]),Math.min(.8,TC[2])],i*3)}
  groundGeo.setAttribute('color',new THREE.BufferAttribute(c,3));groundGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(groundGeo,catchy(surf(flat(0xffffff,{vertexColors:true}),'float g1=n3(vTW*vec3(1.6,0.,1.6)),g2=n3(vTW*9.),g3=n3(vTW*31.);diffuseColor.rgb*=.8+.22*g1+.16*g2+.12*g3;'))))})();

// ~~ the pond surface ~~
var water=null;
(function(){var geo=new THREE.CircleGeometry(15.6,72);
  if(!LOW){
    var rip=[];for(var i=0;i<8;i++)rip.push(new THREE.Vector3(999,999,-99));
    water=new Reflector(geo,{clipBias:.003,textureWidth:Math.round(innerWidth*DPR*.5),textureHeight:Math.round(innerHeight*DPR*.5),color:0x8a92aa,shader:{
      uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},uT:{value:0},uR:{value:rip}},
      vertexShader:'uniform mat4 textureMatrix;varying vec4 vU;varying vec3 vW;void main(){vU=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform vec3 color;uniform sampler2D tDiffuse;uniform float uT;uniform vec3 uR[8];varying vec4 vU;varying vec3 vW;\n'+N3+
        'void main(){vec2 off=vec2(n3(vec3(vW.xz*.7,uT*.25))-.5,n3(vec3(vW.zx*.7+9.,uT*.22))-.5)*.03;float rp=0.;'+
        'for(int i=0;i<8;i++){float age=uT-uR[i].z;if(age>0.&&age<4.){float d=distance(vW.xz,uR[i].xy);rp+=sin(d*7.-age*5.5)*exp(-abs(d-age*.8)*2.5)*(1.-age/4.);}}'+
        'off+=vec2(rp*.018,rp*.012);vec4 b=vU;b.xy+=off*b.w;vec3 rf=texture2DProj(tDiffuse,b).rgb;vec3 c=mix(vec3(.01,.02,.045),rf*color,.8)+rp*vec3(.025,.035,.06);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'}});
    var before=water.onBeforeRender;water.onBeforeRender=function(a,b,c){hideInMirror.forEach(function(o){o.visible=false});before.call(this,a,b,c);hideInMirror.forEach(function(o){o.visible=true})};
  }else water=null;
  var w=water||new THREE.Mesh(geo,flat(0x0c1830));w.rotation.x=-Math.PI/2;w.position.y=WATER;scene.add(w);
})();
function ripple(x,z,delay){if(water)water.material.uniforms.uR.value[ripI++%8].set(x,z,clock+(delay||0))}
var ripI=0, ripT=2;

// ~~ grass in tufts ~~
(function(){var L=[],q=rng(12);
  for(var b=0;b<7;b++){var a=b/7*6.283+q(),lean=.08+q()*.16,h=.2+q()*.34,w=.021;var g=new THREE.BufferGeometry(),v=[],cl=[];
    for(var s=0;s<3;s++){var startYaw=h*s/3,y1=h*(s+1)/3,w0=w*(1-s/3),w1=w*(1-(s+1)/3),o0=lean*Math.pow(s/3,2),o1=lean*Math.pow((s+1)/3,2),c0=.55+.45*s/3,c1=.55+.45*(s+1)/3;
      v.push(-w0,startYaw,o0, w0,startYaw,o0, w1,y1,o1, -w0,startYaw,o0, w1,y1,o1, -w1,y1,o1);cl.push(c0,c0,c0,c0,c0,c0,c1,c1,c1,c0,c0,c0,c1,c1,c1,c1,c1,c1)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeVertexNormals();L.push([g,M(Math.cos(a)*.05,0,Math.sin(a)*.05,0,a),PLAIN])}
  var tuft=fuse(L),N=LOW?10000:34000,gm=many(tuft,windy(catchy(flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide})),1,.55),N);
  for(var n=0;n<N*3&&gm.count<N;n++){var x,z;if(n%5<3){var pu=at(q()),off=(1.1+Math.pow(q(),1.8)*11)*(q()<.5?-1:1);x=pu.x+pu.nx*off;z=pu.z+pu.nz*off}else{var r=Math.sqrt(q())*56,a2=q()*6.283;x=Math.cos(a2)*r;z=Math.sin(a2)*r}var h2=height(x,z);
    if(h2<-.12||Math.hypot(x,z)<.7)continue;var pl=plotLocal(x,z);if(pl&&PLOTS[pl[2]].big)continue;if(pl&&(Math.abs(pl[0])>5.05||Math.abs(pl[1])>4.4||(Math.abs(pl[0])<4.3&&pl[1]<1.7)||(Math.abs(pl[0])<1.05)||(pl[0]>1.7&&pl[0]<4.7&&pl[1]>1.1&&pl[1]<3.7)))continue;if(!pl&&inPlot(x,z,.25))continue;var d=distPath(x,z).d;if(d<.9+q()*.45||onBridge(x,z))continue;var k=(.7+q()*.55)*(pl?.42:1),tint=q()*.035;
    var c=litAt((.06+tint)*shade(x,z),(.15+tint)*shade(x,z),.085*shade(x,z),x,z,1.1);stamp(gm,x,h2-.02,z,0,q()*6.283,0,k,k*(.8+q()*.5),k,c)}
  gm.instanceColor.needsUpdate=true;})();

// ~~ the path: packed earth with real stepping stones, each its own shape, set a stride apart ~~
(function(){var q=rng(14),shapes=[0,1,2].map(function(n){var g=blob(.4,2,.22,1.6,n*5+2);g.scale(1,.2,.78);g.translate(0,.02,0);return g});
  var mt=surf(solidMat(0xffffff,{roughness:.97}),'float s1=n3(vTW*4.),s2=n3(vTW*17.),s3=n3(vTW*55.);diffuseColor.rgb*=.62+.45*s1+.22*s2+.14*s3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.1,.05),smoothstep(.6,.8,n3(vTW*2.6+4.))*.45);');
  var cap=Math.ceil(LEN/.8)+60,sets=shapes.map(function(g){var m=many(g,mt,cap);m.castShadow=m.receiveShadow=true;return m});
  function lay(x,z,ry){var k=.75+q()*.4,m=sets[Math.floor(q()*3)];if(m.count>=cap)return;var v=.24+q()*.12;stamp(m,x,height(x,z)-.015,z,(q()-.5)*.06,ry,(q()-.5)*.06,k,.8+q()*.5,k*(.8+q()*.35),tint.setRGB(v,v*.97,v*.93))}
  var stepAt=0;for(var u=0;u<1;u+=.83/LEN){var p=at(u),side=(stepAt++%2?1:-1)*(.12+q()*.12);lay(p.x+p.nx*side,p.z+p.nz*side,Math.atan2(p.tx,p.tz)+(q()-.5)*.8)}
  for(var x=BX1+.8;x<SPUR1-.5;x+=.83)lay(x,(stepAt++%2?1:-1)*(.12+q()*.12),Math.PI/2+(q()-.5)*.8);
  sets.forEach(function(m){m.instanceColor.needsUpdate=true});
})();

window.__renderer=renderer;window.__PLOTS=PLOTS;window.__distPath=distPath;window.__block=block;window.__THREE=THREE;window.__scene=scene;window.__height=height;window.__flat=flat;window.__haloTex=haloTex;
// ~~ the way in: a tunnel of wisteria on wooden frames ~~
(function(){var q=rng(17),W=[],wood=rgb(.24,.15,.1),frames=[],u;
  for(u=TUN0;u<=TUN1+1e-4;u+=1.5/LEN)frames.push(at(u));
  frames.forEach(function(p,n){var ry=Math.atan2(p.tx,p.tz);[-1,1].forEach(function(s){var x=p.x+p.nx*1.6*s,z=p.z+p.nz*1.6*s;W.push([new THREE.BoxGeometry(.14,2.75,.14),M(x,height(x,z)+1.37,z,0,ry),wood]);block(x,z,.12)});
    var y=Math.max(height(p.x+p.nx*1.6,p.z+p.nz*1.6),height(p.x-p.nx*1.6,p.z-p.nz*1.6))+2.75;W.push([new THREE.BoxGeometry(.16,.18,4),M(p.x,y,p.z,0,ry),wood]);
    if(n<frames.length-1){var o=frames[n+1];[-1.45,-.5,.5,1.45].forEach(function(s){var ax=p.x+p.nx*s,az=p.z+p.nz*s,bx=o.x+o.nx*s,bz=o.z+o.nz*s;W.push([new THREE.BoxGeometry(.08,.08,Math.hypot(bx-ax,bz-az)+.1),M((ax+bx)/2,y+.13,(az+bz)/2,0,Math.atan2(bx-ax,bz-az)),wood])})}});
  var beams=new THREE.Mesh(fuse(W),barkTex(paintMat({roughness:.9})));beams.castShadow=true;scene.add(beams);
  /* one hanging flower spray: florets round a tapering stem, deep violet at the top fading to pale at the tip */
  var F=[];for(var k=0;k<34;k++){var t=k/33,a=k*2.4,r=.07*(1-t)+.015,c=rgb(.46+.34*t,.3+.38*t,.9+.08*t);F.push([petal(.05,.04,.012),M(Math.cos(a)*r,-t*.62,Math.sin(a)*r,-.5,a,.3),c])}
  var spray=fuse(F),N=frames.length*34,hang=many(spray,catchy(windy(flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),.25,0)),N);
  var Lf=[];for(k=0;k<6;k++)Lf.push([petal(.22,.07,.02),M(0,0,0,(q()-.5)*.5,k/6*6.283,-.2),PLAIN]);var leaves=many(fuse(Lf),catchy(flat(0xffffff,{side:THREE.DoubleSide})),N);
  frames.forEach(function(p,n){if(n===frames.length-1)return;var o=frames[n+1],y=height(p.x,p.z)+2.82;
    for(var j=0;j<34;j++){var f=q(),s=(q()*3.2-1.6),x=p.x+(o.x-p.x)*f+p.nx*s,z=p.z+(o.z-p.z)*f+p.nz*s,k2=.75+q()*.6,edge=Math.abs(s)>1.2?1.3:1,v=.52+q()*.26;
      stamp(hang,x,y-q()*.1,z,0,q()*6.283,0,k2,k2*edge*(.8+q()*.5),k2,tint.setRGB(v,v,v));stamp(leaves,x+(q()-.5)*.3,y+.08,z+(q()-.5)*.3,0,q()*6.283,0,1,1,1,tint.setRGB(.07,.16+q()*.05,.08))}});
  hang.instanceColor.needsUpdate=leaves.instanceColor.needsUpdate=true;
  /* petals fallen on the path under it */
  var pt=new THREE.CircleGeometry(.03,5);pt.rotateX(-Math.PI/2);var fallen=many(pt,catchy(flat(0xffffff)),160);
  for(var i=0;i<160;i++){var uu=TUN0+q()*(TUN1-TUN0),pp=at(uu),ss2=(q()-.5)*3,x2=pp.x+pp.nx*ss2,z2=pp.z+pp.nz*ss2;stamp(fallen,x2,height(x2,z2)+.05,z2,0,q()*6,0,1,1,1,tint.setRGB(.42,.33,.62))}
  fallen.instanceColor.needsUpdate=true;
})();

// ~~ paper lamps on wooden posts ~~
var lampGlow, lampHalo=[], lampLvl=[], lampRang=[];
(function(){var W=[],wood=rgb(.2,.13,.09),dark=rgb(.08,.055,.04);
  W.push([new THREE.BoxGeometry(.11,1.3,.11),M(0,.65,0),wood],[new THREE.BoxGeometry(.38,.04,.38),M(0,1.32,0),dark],[new THREE.BoxGeometry(.42,.05,.42),M(0,1.86,0),dark],[new THREE.ConeGeometry(.33,.16,4),M(0,1.96,0,0,Math.PI/4),dark]);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){W.push([new THREE.BoxGeometry(.03,.52,.03),M(c[0]*.17,1.6,c[1]*.17),dark])});
  W.push([new THREE.BoxGeometry(.3,.025,.025),M(0,1.6,.17),dark],[new THREE.BoxGeometry(.3,.025,.025),M(0,1.6,-.17),dark],[new THREE.BoxGeometry(.025,.025,.3),M(.17,1.6,0),dark],[new THREE.BoxGeometry(.025,.025,.3),M(-.17,1.6,0),dark]);
  var frame=many(fuse(W),barkTex(paintMat({roughness:.85})),lamps.length);frame.castShadow=true;
  var pc=document.createElement('canvas');pc.width=64;pc.height=96;var g=pc.getContext('2d'),gr=g.createLinearGradient(0,0,0,96);gr.addColorStop(0,'#c98a4a');gr.addColorStop(.5,'#e8b878');gr.addColorStop(1,'#c07e3e');g.fillStyle=gr;g.fillRect(0,0,64,96);g.fillStyle='rgba(120,70,30,.18)';for(var y=4;y<96;y+=10)g.fillRect(0,y,64,1);
  lampGlow=many(new THREE.BoxGeometry(.32,.5,.32),flat(0xffffff,{map:new THREE.CanvasTexture(pc)}),lamps.length);
  lamps.forEach(function(l,i){var y=height(l[0],l[1]),ry=Math.atan2(l[0],l[1]);stamp(frame,l[0],y,l[1],0,ry,0);stamp(lampGlow,l[0],y+1.6,l[1],0,ry,0,1,1,1,tint.setScalar(.45));lampLvl.push(.45);lampRang.push(false);
    lampHalo.push(halo(0xffa45c,1.6,.15,l[0],y+1.6,l[1]));block(l[0],l[1],.2)});
  lampGlow.instanceColor.needsUpdate=true})();

// ~~ a red arched bridge: boards over the curve, lacquered rails, gold caps on the posts ~~
(function(){var D=[],Rr=[],G=[],S=[],q=rng(21),red=rgb(.62,.12,.07),redD=rgb(.42,.08,.05),gold=rgb(.75,.55,.2),board=rgb(.34,.24,.17),stone=rgb(.32,.32,.35),span=BX1-BX0;
  function y(x){return bridgeY(x)} function slope(x){return Math.atan2(y(x+.05)-y(x-.05),.1)}
  /* boards laid across, one after another up and over */
  for(var x=BX0+.1;x<BX1-.05;x+=.24){var v=.85+q()*.3;D.push([new THREE.BoxGeometry(.22,.06,1.96),M(x,y(x)-.03,0,0,0,slope(x)),rgb(board.r*v,board.g*v,board.b*v)])}
  /* stringers under the edges and an arch beam beneath */
  for(x=BX0;x<BX1-.01;x+=.3){var x2=Math.min(BX1,x+.3),xm=(x+x2)/2,ym=(y(x)+y(x2))/2,len=Math.hypot(x2-x,y(x2)-y(x))+.02,t=slope(xm);
    [-1.02,1.02].forEach(function(z){Rr.push([new THREE.BoxGeometry(len,.16,.1),M(xm,ym-.12,z,0,0,t),red])});Rr.push([new THREE.BoxGeometry(len,.1,1.7),M(xm,ym-.28,0,0,0,t),redD])}
  /* posts with onion-shaped gold caps, and two rails following the curve */
  var posts=[];for(var k=0;k<=8;k++)posts.push(BX0+.15+k*(span-.3)/8);
  posts.forEach(function(px,k){[-1.02,1.02].forEach(function(z){var py=y(px);Rr.push([new THREE.BoxGeometry(.13,1.02,.13),M(px,py+.45,z),red]);
    G.push([new THREE.LatheGeometry([[0,0],[.08,0],[.09,.04],[.05,.07],[.085,.13],[.07,.19],[.03,.24],[.008,.3],[0,.31]].map(function(p){return new THREE.Vector2(p[0],p[1])}),14),M(px,py+.96,z),gold])});
    if(k<8){var nx=posts[k+1];[.86,.5].forEach(function(h){for(var s=0;s<6;s++){var a=px+(nx-px)*s/6,b=px+(nx-px)*(s+1)/6,ya=y(a)+h,yb=y(b)+h,xm2=(a+b)/2;[-1.02,1.02].forEach(function(z){Rr.push([new THREE.BoxGeometry(Math.hypot(b-a,yb-ya)+.01,h>.6?.08:.05,h>.6?.12:.06),M(xm2,(ya+yb)/2,z,0,0,Math.atan2(yb-ya,b-a)),red])})}})}});
  /* stone footings at both ends, and piers standing in the water */
  [BX0-.2,BX1+.2].forEach(function(px){S.push([new THREE.BoxGeometry(1,.5,2.5),M(px,y(px)-.35,0),stone])});
  [BX0+span*.3,BX0+span*.7].forEach(function(px){[-.75,.75].forEach(function(z){S.push([new THREE.CylinderGeometry(.13,.15,y(px)+1.2,10),M(px,(y(px)-1.55)/2,z),redD])})});
  var deck=new THREE.Mesh(fuse(D),surf(paintMat({roughness:.75}),'float g1=n3(vec3(vTW.x*20.,vTW.y*20.,vTW.z*1.4)),g2=n3(vec3(vTW.x*60.,vTW.y*60.,vTW.z*5.));diffuseColor.rgb*=.62+.5*g1+.2*g2;'));
  var lac=paintMat({roughness:.32,metalness:.05}), rails=new THREE.Mesh(fuse(Rr),lac), caps=new THREE.Mesh(fuse(G),paintMat({roughness:.3,metalness:.6})), foot=new THREE.Mesh(fuse(S),paintMat({roughness:.95}));
  [deck,rails,caps,foot].forEach(function(o){o.castShadow=o.receiveShadow=true;scene.add(o)});
})();

// ~~ stone lanterns round the water, with a warm light in each window ~~
(function(){var L=[],W=[],q=rng(23),st=rgb(.36,.36,.38);
  STONES.forEach(function(p,n){var x=p[0],z=p[1],y=height(x,z),ry=Math.atan2(-x,-z);
    L.push([new THREE.CylinderGeometry(.34,.42,.18,6),M(x,y+.09,z,0,ry),st],[new THREE.CylinderGeometry(.11,.14,.75,8),M(x,y+.55,z,0,ry),st],[new THREE.CylinderGeometry(.3,.24,.14,6),M(x,y+.99,z,0,ry),st],
      [new THREE.BoxGeometry(.4,.36,.4),M(x,y+1.24,z,0,ry),st],[new THREE.ConeGeometry(.56,.32,6),M(x,y+1.58,z,0,ry),st],[new THREE.CylinderGeometry(.08,.12,.12,8),M(x,y+1.78,z),st],[new THREE.SphereGeometry(.09,10,8),M(x,y+1.9,z,0,0,0,1,1.3,1),st]);
    for(var f=0;f<4;f++){var a=ry+f*Math.PI/2;W.push([new THREE.PlaneGeometry(.2,.18),M(x+Math.sin(a)*.205,y+1.25,z+Math.cos(a)*.205,0,a),rgb(1,.72,.4)])}
    halo(0xffa055,1.6,.3,x,y+1.25,z);block(x,z,.38)});
  var m=new THREE.Mesh(fuse(L),surf(paintMat({roughness:.95}),'float r1=n3(vTW*6.),r2=n3(vTW*23.);diffuseColor.rgb*=.6+.5*r1+.2*r2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08,.16,.08),smoothstep(.55,.75,n3(vTW*2.3+1.))*.55);'));m.castShadow=m.receiveShadow=true;scene.add(m);
  scene.add(new THREE.Mesh(fuse(W),flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide})));
})();

// ~~ a vermilion gate where the path turns off to the bridge, and a pagoda across the water ~~
(function(){var red=rgb(.66,.13,.07),blk=rgb(.08,.07,.07),L=[],x=TORII_X;
  [-1.65,1.65].forEach(function(z){L.push([new THREE.CylinderGeometry(.17,.2,3.6,14),M(x,1.8,z),red],[new THREE.CylinderGeometry(.24,.24,.3,14),M(x,.15,z),blk]);block(x,z,.25)});
  L.push([new THREE.BoxGeometry(.28,.22,4.4),M(x,2.9,0),red],[new THREE.BoxGeometry(.18,.45,.16),M(x,3.2,0),red]);
  for(var s=0;s<12;s++){var z0=-2.9+s*5.8/12,z1=z0+5.8/12,up=function(z){return .22*Math.pow(Math.abs(z)/2.9,2.2)};
    L.push([new THREE.BoxGeometry(.4,.2,5.8/12+.02),M(x,3.5+(up(z0)+up(z1))/2,(z0+z1)/2,-Math.atan2(up(z1)-up(z0),z1-z0),0,0),red],[new THREE.BoxGeometry(.46,.12,5.8/12+.02),M(x,3.66+(up(z0)+up(z1))/2,(z0+z1)/2,-Math.atan2(up(z1)-up(z0),z1-z0),0,0),blk])}
  var px=PAGODA[0],pz=PAGODA[1],py=height(px,pz),wood=rgb(.45,.1,.06),roof=rgb(.1,.11,.14),wall=rgb(.52,.47,.42);
  L.push([new THREE.BoxGeometry(4.4,.6,4.4),M(px,py+.3,pz),rgb(.3,.3,.32)]);
  var w=3.2,h=py+.6;
  for(var t=0;t<3;t++){var hh=1.6-t*.15;L.push([new THREE.BoxGeometry(w,hh,w),M(px,h+hh/2,pz),wall]);
    [-1,1].forEach(function(a){[-1,1].forEach(function(b){L.push([new THREE.BoxGeometry(.18,hh,.18),M(px+a*w/2,h+hh/2,pz+b*w/2),wood])})});
    L.push([new THREE.CylinderGeometry(w*.42,w*1.02,.55,4,1),M(px,h+hh+.27,pz,0,Math.PI/4),roof]);h+=hh+.55;w*=.8}
  L.push([new THREE.CylinderGeometry(.05,.07,2.2,8),M(px,h+1.1,pz),rgb(.7,.5,.2)]);for(var r=0;r<6;r++)L.push([new THREE.TorusGeometry(.18-r*.015,.03,6,14),M(px,h+.4+r*.25,pz,Math.PI/2),rgb(.7,.5,.2)]);
  block(px,pz,2.4);
  var m=new THREE.Mesh(fuse(L),paintMat({roughness:.5}));m.castShadow=m.receiveShadow=true;scene.add(m);
  halo(0xffb070,5,.22,px,py+2,pz);
})();

// ~~ the cherry on the island: a full crown of blossom, branches weeping to the water, wishes tied on ~~
var tags, tagBase=[], treeLight, blossomM;
var KIT=treeKit(THREE,mergeBufferGeometries,{LOW:LOW,uT:uT,scene:scene,ground:height});window.__KIT=KIT;
(function(){var q=rng(33),top=vec(.3,3.8,-.2),i;
  /* the owner's sakura, grown in full and large, stands in the middle of the island */
  KIT.plant([{kind:'sakura',x:0,y:height(0,0)-.05,z:0,s:1.75,rot:.6,seed:4242,hero:true}]).forEach(function(c){block(c[0],c[1],c[2])});
  /* wishes: paper strips on threads under the crown, which light up at the end of the walk */
  var tg=new THREE.PlaneGeometry(.08,.22);tg.translate(0,-.15,0);tags=many(tg,flat(0xffffff,{side:THREE.DoubleSide}),40);
  var tagCols=[[1,.92,.8],[1,.7,.8],[1,.85,.5],[.8,.85,1]];
  for(i=0;i<40;i++){var a3=q()*6.283,r3=1.3+q()*1.9,x3=top.x+Math.cos(a3)*r3,z3=top.z+Math.sin(a3)*r3,y3=top.y+.2+q()*.6,c3=tagCols[i%4];tagBase.push({x:x3,y:y3,z:z3,c:c3,p:q()*6});stamp(tags,x3,y3,z3,0,a3,0,1,1,1,tint.setRGB(c3[0]*.35,c3[1]*.35,c3[2]*.35))}
  tags.instanceColor.needsUpdate=true;
  treeLight=new THREE.PointLight(0xff9ac0,1.4,13,2);treeLight.position.set(.3,3.6,-.2);scene.add(treeLight);
  halo(0xff8fbf,14,.16,.3,5.2,-.2);halo(0xffc0d8,7,.14,.3,5.6,-.2);
})();

// ~~ pond: lotus, pads, reeds, irises, rocks ~~
(function(){var q=rng(41),pad=new THREE.CircleGeometry(.42,16,.25,5.9);pad.rotateX(-Math.PI/2);var pads=many(pad,catchy(flat(0xffffff,{side:THREE.DoubleSide})),90),lot=[];
  for(var n=0;n<600&&pads.count<90;n++){var a=q()*6.283,r=5+q()*(shoreR(a)-6.5),x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z)<1.7&&x>2&&x<16)continue;var k=.6+q()*.8;stamp(pads,x,WATER+.015,z,0,q()*6.283,0,k,1,k,litAt(.05,.11+q()*.04,.07,x,z,.8));if(pads.count%6===0)lot.push([x,z,k])}
  pads.instanceColor.needsUpdate=true;
  var F=[];for(var ring=0;ring<3;ring++)for(var p=0;p<8;p++)F.push([petal(.2-ring*.05,.11,.05+ring*.04),M(0,.02+ring*.03,0,0,p/8*6.283+ring*.4,-.35-ring*.35),rgb(1,.62+ring*.12,.78+ring*.06)]);
  F.push([new THREE.CylinderGeometry(.035,.03,.05,10),M(0,.06,0),rgb(1,.85,.4)]);
  var lotus=many(fuse(F),flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),lot.length);lot.forEach(function(l){stamp(lotus,l[0]+.1,WATER+.02,l[1],0,q()*6,0,l[2]*1.2,l[2]*1.2,l[2]*1.2,tint.setScalar(.8))});
  /* reeds and irises along the shore */
  var reed=new THREE.CylinderGeometry(.008,.014,1,4);reed.translate(0,.5,0);var reeds=many(reed,catchy(windy(flat(0xffffff),1.4,0)),LOW?220:420),ir=[];
  for(n=0;n<reeds.instanceMatrix.count;n++){var a2=q()*6.283;if(Math.abs(Math.sin(a2))<.14&&Math.cos(a2)>0)continue;var e=shoreR(a2)+(q()-.6)*1.4,x2=Math.cos(a2)*e,z2=Math.sin(a2)*e;if(nearDeck(x2,z2,.5))continue;var hh=.7+q()*.9;stamp(reeds,x2,height(x2,z2),z2,(q()-.5)*.2,0,(q()-.5)*.2,1,hh,1,litAt(.07,.12+q()*.04,.06,x2,z2,1));if(q()<.25)ir.push([x2+(q()-.5)*.4,z2+(q()-.5)*.4])}
  reeds.instanceColor.needsUpdate=true;
  var I=[];for(p=0;p<3;p++){I.push([petal(.13,.07,-.04),M(0,.62,0,0,p*2.094,-.9),rgb(.55,.4,1)],[petal(.1,.06,.03),M(0,.64,0,0,p*2.094+1.05,.5),rgb(.7,.58,1)])}
  for(p=0;p<4;p++)I.push([new THREE.PlaneGeometry(.03,.62),M(Math.cos(p)*.03,.31,Math.sin(p)*.03,0,p*.8,(p-1.5)*.08),rgb(.2,.4,.22)]);
  var iris=many(fuse(I),catchy(windy(flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),.8,.3,.5)),ir.length);ir.forEach(function(p2){stamp(iris,p2[0],height(p2[0],p2[1]),p2[1],0,q()*6,0,.9+q()*.4,.9+q()*.4,.9+q()*.4,litAt(.32,.32,.4,p2[0],p2[1],1,1))});
  /* rocks set round the water's edge */
  var Rk=[];for(n=0;n<34;n++){var a3=n/34*6.283+q()*.12;if(Math.abs(Math.sin(a3))<.12&&Math.cos(a3)>0)continue;var e3=shoreR(a3)+.4,x3=Math.cos(a3)*e3,z3=Math.sin(a3)*e3;if(nearDeck(x3,z3,.2))continue;var k3=.35+q()*.5,v3=.75+q()*.4;
    Rk.push([blob(k3,3,.15,1.1,n),M(x3,height(x3,z3)-k3*.2,z3,q()*.3,q()*6,q()*.3,1.25,.55,1),rgb(.17*v3,.18*v3,.2*v3)],[blob(k3*.5,2,.18,1.3,n+90),M(x3+(q()-.5)*k3*2,height(x3,z3)-k3*.1,z3+(q()-.5)*k3*2,0,q()*6,0,1,.6,1),rgb(.16*v3,.17*v3,.19*v3)]);block(x3,z3,k3*.8)}
  for(n=0;n<5;n++){var a4=n*1.25+.7,x4=Math.cos(a4)*3.2,z4=Math.sin(a4)*3.2;Rk.push([blob(.3,2,.3,1.3,n+50),M(x4,height(x4,z4)-.05,z4,0,n,0,1,.55,1),rgb(.2,.21,.25)])}
  var rocks=new THREE.Mesh(fuse(Rk),surf(paintMat({roughness:.95}),'float r1=n3(vTW*5.),r2=n3(vTW*19.);diffuseColor.rgb*=.55+.6*r1+.25*r2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.1,.06),smoothstep(.55,.75,n3(vTW*1.7+2.))*smoothstep(.0,.6,vTW.y+.2)*.6);'));rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks)})();

// ~~ little lanterns floating on the water ~~
var toro, toroD=[], toroHalo=[];
(function(){var q=rng(55),L=[[new THREE.BoxGeometry(.26,.05,.26),M(0,.025,0),rgb(.25,.16,.1)]],n=LOW?8:14;
  var pc=document.createElement('canvas');pc.width=32;pc.height=32;var g=pc.getContext('2d');g.fillStyle='#ffe9c2';g.fillRect(0,0,32,32);g.fillStyle='#d9483a';g.fillRect(0,0,32,5);
  toro=many(new THREE.BoxGeometry(.2,.22,.2).translate(0,.16,0),flat(0xffffff,{map:new THREE.CanvasTexture(pc)}),n);var base=many(fuse(L),paintMat(),n);toro.userData.base=base;
  for(var i=0;i<n;i++){var a=.4+i/n*5.5+q()*.2,r=6+q()*(shoreR(a)-8.5);toroD.push({a:a,r:r,p:q()*6.283,v:.02+q()*.03});stamp(toro,0,0,0,0,0,0,1,1,1,tint.setScalar(1));stamp(base,0,0,0);toroHalo.push(halo(0xffb066,1.1,.32,0,0,0))}})();
function floatToro(clock){for(var i=0;i<toroD.length;i++){var d=toroD[i],a=d.a+Math.sin(clock*d.v+d.p)*.22,r=d.r+Math.sin(clock*.13+d.p)*.6,x=Math.cos(a)*r,z=Math.sin(a)*r,y=WATER+Math.sin(clock*1.3+d.p)*.012;
  var m=M(x,y,z,Math.sin(clock*.9+d.p)*.04,d.p+clock*.03,Math.cos(clock*.8+d.p)*.04);toro.setMatrixAt(i,m);toro.userData.base.setMatrixAt(i,m);toroHalo[i].position.set(x,y+.2,z)}
  toro.instanceMatrix.needsUpdate=toro.userData.base.instanceMatrix.needsUpdate=true}

// ~~ the bamboo grove the path runs through ~~
(function(){var q=rng(61),stalk=new THREE.CylinderGeometry(1,1,1,7,1,true);stalk.translate(0,.5,0);
  var bm=surf(solidMat(0x4f6b34,{roughness:.6,side:THREE.DoubleSide}),'float nd=fract(vTW.y*1.35+hq(floor(vTW.xzz*3.))*7.);diffuseColor.rgb*=.75+.35*n3(vTW*vec3(2.,30.,2.));diffuseColor.rgb*=mix(1.,.45,smoothstep(.93,.97,nd)*(1.-smoothstep(.97,1.,nd)));');
  var N=LOW?150:280,st=many(stalk,bm,N),lv=[];st.castShadow=true;
  var Lf=[];for(var k=0;k<7;k++)Lf.push([petal(.34,.05,-.02),M(0,0,0,(q()-.5)*.6,k/7*6.283,-.3-q()*.4),PLAIN]);var spray=fuse(Lf),leaves=many(spray,catchy(windy(flat(0xffffff,{side:THREE.DoubleSide}),.6,0)),N*10);
  for(var n=0;n<N*4&&st.count<N;n++){var u=A0+q()*(A1-A0),p=at(u),side=q()<.5?-1:1,off=2+Math.pow(q(),.6)*6.5,x=p.x+p.nx*off*side+(q()-.5),z=p.z+p.nz*off*side+(q()-.5);if(distPath(x,z).d<1.9)continue;
    var h=5.5+q()*4,r=.045+q()*.045,lx=(q()-.5)*.12,lz=(q()-.5)*.12,y=height(x,z);stamp(st,x,y-.1,z,lx,0,lz,r,h,r);if(off<3.5)block(x,z,r+.05);
    for(var j=0;j<10;j++){var t=.45+q()*.55,yy=y+h*t;stamp(leaves,x+lx*h*t,yy,z-lz*h*t,0,q()*6.283,0,.8+q()*.7,1,.8+q()*.7,tint.setRGB(.08+q()*.05,.17+q()*.06,.09))}}
  leaves.instanceColor.needsUpdate=true;
  /* strings of small warm lights hung between the stalks, over the path */
  var lp=[];for(var u2=A0;u2<A1;u2+=1/LEN){var p2=at(u2),sag=Math.sin(u2*LEN*.9)*.5;for(var s=-1;s<=1;s+=2)lp.push(p2.x+p2.nx*1.7*s,3.1+sag+(s>0?.3:0),p2.z+p2.nz*1.7*s)}
  for(u2=A0;u2<A1;u2+=3.5/LEN){var p3=at(u2);for(var f=-1.6;f<=1.6;f+=.4)lp.push(p3.x+p3.nx*f,3.3-.35*Math.cos(f/1.6*1.57)*1,p3.z+p3.nz*f)}
  var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));var pts=new THREE.Points(lg,new THREE.PointsMaterial({map:haloTex,color:0xffc070,size:.32,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(pts)})();

// ~~ trees round the garden: cloud-pruned pines, maples, round trees, shrubs ~~
(function(){var Bk=[],Lv=[],q=rng(71);
  spots.forEach(function(s,n){var x=s.x,z=s.z,y=height(x,z),k=s.s,b=rgb(.15,.11,.085);
    if(s.kind==='shrub'){for(var i=0;i<3;i++)Lv.push([foliage(.75*k,2,n+i),M(x+(q()-.5)*.9*k,y+.45*k,z+(q()-.5)*.9*k,0,q()*6,0,1,.75,1),rgb(.1,.22+q()*.05,.12)]);block(x,z,.8*k);return}
    block(x,z,.35*k);
    if(s.kind==='pine'||s.kind==='maple'||s.kind==='round')return;
    if(s.kind==='pine'){var p0=vec(x,y-.2,z),p1=vec(x+(q()-.5)*1.2*k,y+2.2*k,z+(q()-.5)*1.2*k),p2=vec(p1.x+(q()-.5)*1.4*k,y+4.4*k,p1.z+(q()-.5)*1.4*k);Bk.push(seg(p0,p1,.3*k,.22*k,b,8),seg(p1,p2,.22*k,.1*k,b,7));
      for(var j=0;j<6;j++){var a=j*1.9+q(),hy=y+(1.8+j*.55)*k,len=(2.2-j*.25)*k,c0=j<3?p1:p2,tip=vec(x+Math.cos(a)*len,hy,z+Math.sin(a)*len);Bk.push(seg(c0,tip,.1*k,.05*k,b,5));for(var pc=0;pc<3;pc++){var pr=(.75-j*.06)*k;Lv.push([foliage(pr,2,n*7+j*3+pc),M(tip.x+(q()-.5)*pr*1.2,tip.y+.12*k+(q()-.5)*.15,tip.z+(q()-.5)*pr*1.2,0,q()*6,0,1.25,.62,1.25),rgb(.1,.24+q()*.05,.15)])}}
      Lv.push([foliage(.8*k,2,n+40),M(p2.x,p2.y+.3*k,p2.z,0,0,0,1.2,.65,1.2),rgb(.1,.24,.15)]);return}
    var top=vec(x+(q()-.5)*.6*k,y+2.6*k,z+(q()-.5)*.6*k);Bk.push(seg(vec(x,y-.2,z),top,.32*k,.2*k,b,8));
    var maple=s.kind==='maple',nc=maple?6:7;
    for(var m=0;m<nc;m++){var a2=m/nc*6.283+q()*.5,rr=(1.2+q()*.9)*k,cy=top.y+(.6+q()*1.6)*k,c=vec(top.x+Math.cos(a2)*rr,cy,top.z+Math.sin(a2)*rr);Bk.push(seg(top,c,.16*k,.07*k,b,6));
      var tone=maple?(q()<.6?rgb(.42+q()*.15,.08,.05):rgb(.5,.24,.06)):rgb(.12+q()*.04,.27+q()*.07,.13);Lv.push([foliage((1.25+q()*.5)*k,2,n*9+m),M(c.x,c.y+.3*k,c.z,0,q()*6,0,1,.8,1),tone])}
    Lv.push([foliage(1.5*k,2,n+70),M(top.x,top.y+2.3*k,top.z,0,0,0,1,.8,1),maple?rgb(.55,.13,.07):rgb(.13,.28,.14)])});
  var bark=new THREE.Mesh(fuse(Bk),barkTex(paintMat({roughness:.95}))),leaf=new THREE.Mesh(fuse(Lv),leafTex(paintMat({roughness:.9})));bark.castShadow=leaf.castShadow=true;bark.receiveShadow=leaf.receiveShadow=true;scene.add(bark,leaf)})();

// ~~ the owner's three trees round the garden: black pines, autumn maples and cherries ~~
(function(){var q=rng(77),list=[],nr=0;
  spots.forEach(function(sp,n){if(sp.kind==='shrub')return;var kind=sp.kind==='pine'?'pine':sp.kind==='maple'?'maple':(nr++%3===0?'sakura':'maple');
    list.push({kind:kind,x:sp.x,y:height(sp.x,sp.z),z:sp.z,s:kind==='pine'?.75+sp.s*.35:.85+sp.s*.4,rot:sp.ry,seed:1000+n*37})});
  FEATURE.forEach(function(f,n){list.push({kind:'maple',x:f.x,y:height(f.x,f.z),z:f.z,s:1.35,rot:n*1.3,seed:500+n*11})});
  KIT.plant(list).forEach(function(c){block(c[0],c[1],c[2])});
})();

// ~~ flowers: hydrangeas by the path, small white stars in the grass ~~
(function(){var q=rng(81),F=[],tones=[[.42,.5,1],[.62,.42,1],[1,.5,.78],[.5,.72,1]];
  for(var i=0;i<26;i++){var th=q()*6.283,ph=q()*1.25,r=.2;for(var p=0;p<4;p++)F.push([petal(.06,.05,.01),M(Math.sin(ph)*Math.cos(th)*r,Math.cos(ph)*r,Math.sin(ph)*Math.sin(th)*r,ph*Math.cos(th),p*1.571+th,-ph*Math.sin(th)),PLAIN])}
  var head=fuse(F),N=LOW?170:340,heads=many(head,catchy(windy(flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),.6,.3,.6)),N),bush=many(foliage(.36,1,3),catchy(windy(flat(0xffffff,{vertexColors:true}),.4,.4)),Math.ceil(N/3)+4);
  for(var n=0;n<N*6&&heads.count<N;n++){var u=q();if(inArch(u))continue;var pt=at(u),side=q()<.5?-1:1,off=1.75+q()*1.6,cx=pt.x+pt.nx*off*side,cz=pt.z+pt.nz*off*side;if(height(cx,cz)<0||inPlot(cx,cz,.6)||lamps.some(function(l){return Math.hypot(l[0]-cx,l[1]-cz)<.7}))continue;
    var tone=tones[Math.floor(q()*4)],y=height(cx,cz);stamp(bush,cx,y+.2,cz,0,q()*6,0,1,.8,1,litAt(.06,.13,.08,cx,cz,1.2));
    for(var h=0;h<3;h++){var hx=cx+(q()-.5)*.5,hz=cz+(q()-.5)*.5,k=.8+q()*.5;stamp(heads,hx,y+.38+q()*.2,hz,0,q()*6,0,k,k,k,litAt(tone[0]*.22,tone[1]*.22,tone[2]*.24,hx,hz,.8,1))}}
  heads.instanceColor.needsUpdate=bush.instanceColor.needsUpdate=true;
  var S=[];for(p=0;p<5;p++)S.push([petal(.05,.03,.01),M(0,.16,0,0,p*1.257),PLAIN]);S.push([new THREE.CylinderGeometry(.003,.004,.16,3),M(0,.08,0),rgb(.3,.5,.3)]);
  var star=many(fuse(S),catchy(windy(flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),1,.4,.7)),LOW?500:1100);
  for(n=0;n<star.instanceMatrix.count*3&&star.count<star.instanceMatrix.count;n++){var r2=6+Math.sqrt(q())*50,a2=q()*6.283,x2=Math.cos(a2)*r2,z2=Math.sin(a2)*r2;if(height(x2,z2)<.02||distPath(x2,z2).d<1.4||inPlot(x2,z2,.2))continue;var k2=.8+q()*.6;stamp(star,x2,height(x2,z2),z2,0,q()*6,0,k2,k2,k2,litAt(.32,.32,.36,x2,z2,1,1))}
  star.instanceColor.needsUpdate=true})();

// ~~ petals drifting down from the cherry, and fireflies over the grass ~~
var PN=LOW?120:260, FN=LOW?70:150, petalBase=new Float32Array(PN*4), flyBase=new Float32Array(FN*5), q9=rng(91);
for(var pi=0;pi<PN;pi++){var pa=q9()*6.283,pr=Math.sqrt(q9())*5.2;petalBase[pi*4]=Math.cos(pa)*pr;petalBase[pi*4+1]=q9()*7;petalBase[pi*4+2]=Math.sin(pa)*pr;petalBase[pi*4+3]=q9()*6.283}
for(pi=0;pi<FN;pi++){var fa=q9()*6.283,fr=4+q9()*44;flyBase.set([Math.cos(fa)*fr,.5+q9()*2.2,Math.sin(fa)*fr,q9()*6.283,.2+q9()*.5],pi*5)}
var petals=cloud(PN,new THREE.PointsMaterial({color:0xffb4d0,size:.07,transparent:true,opacity:.85,depthWrite:false}));
var flies=cloud(FN,new THREE.PointsMaterial({map:haloTex,color:0xd4ff7a,size:.36,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
// ~~ low mist over the water and the meadow ~~
var mist=[];
(function(){var q=rng(101),m=new THREE.MeshBasicMaterial({map:haloTex,color:0x7e8fc0,transparent:true,opacity:.07,depthWrite:false});
  for(var i=0;i<(LOW?5:10);i++){var a=q()*6.283,r=i<4?q()*9:18+q()*24,o=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);o.rotation.x=-Math.PI/2;var s=14+q()*12;o.scale.set(s,s,1);o.userData={x:Math.cos(a)*r,z:Math.sin(a)*r,v:.03+q()*.04,p:q()*6};o.position.set(o.userData.x,(i<4?WATER:height(o.userData.x,o.userData.z))+.35+q()*.3,o.userData.z);scene.add(o);mist.push(o)}})();

// ~~ the moment at the tree: wishes light, petals lift, a ring runs out over the water ~~
var BN=LOW?300:700, burstT=-1, burstV=[];
var burst=cloud(BN,new THREE.PointsMaterial({color:0xffc6dc,size:.09,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); burst.visible=false;
var ring=new THREE.Mesh(new THREE.RingGeometry(.96,1,96),new THREE.MeshBasicMaterial({color:0xffb8d8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
ring.rotation.x=-Math.PI/2; ring.position.y=WATER+.03; ring.visible=false; scene.add(ring);
/* three real lights, moved from lamp to lamp as you walk */
var roam=[];for(var ri=0;ri<3;ri++){roam[ri]=new THREE.PointLight(0xffa860,0,12,2);roam[ri].userData.k=-1;scene.add(roam[ri])}

// ~~ the surprise house ~~
house=createHouse({scene:scene,M:M,merge:fuse,vmat:paintMat,mat:solidMat,glow:flat,col:col,rgb:rgb,vec:vec,blob:blob,seg:seg,haloTex:haloTex,ss:ss,rng:rng,LOW:LOW,N3:N3,petal:petal,foliage:foliage,renderer:renderer});
stage=createDeck({scene:scene,M:M,merge:fuse,vmat:paintMat,mat:solidMat,glow:flat,col:col,rgb:rgb,vec:vec,blob:blob,seg:seg,haloTex:haloTex,rng:rng,LOW:LOW,N3:N3,env:house.env,
  fov:function(){return baseFov()},aspect:function(){return camera.aspect},audio:function(){return snd}});
var scr=createScreen({seg:seg,scene:scene,M:M,merge:fuse,vmat:paintMat,glow:flat,rgb:rgb,haloTex:haloTex,rng:rng,LOW:LOW,at:SCR,height:height});
function setScreen(cfg){scr.set(cfg);setClearing(3,scr.state.on)}
function setShow(cfg){stage.set(cfg.on!==false);setClearing(2,stage.state.on);deckNear=false;hush()}
var houseRings=[];
function setHouse(cfg){house.setRoom(cfg);setClearing(1,house.state.on);houseRings=house.circles();tune.on=false;focus=null;card=null;go=null;tour=null;houseNear=false;bakeLamp()}
/* draw the lamp's shadows for two frames, then let the furniture rest */
var bake=0;
function bakeLamp(){house.indoorShadows(true);bake=3;if(lamp)lamp.shadow.needsUpdate=true}

/* the lamp in the house; its shadows are drawn once, when the room is set out */
var lamp=new THREE.SpotLight(0xffc890,0,10,1.2,.75,2); lamp.position.set(house.lamp.x,house.lamp.y,house.lamp.z); lamp.target.position.set(house.lamp.x,0,house.lamp.z);
lamp.castShadow=true; lamp.shadow.mapSize.set(LOW?512:1024,LOW?512:1024); lamp.shadow.camera.near=.1; lamp.shadow.bias=-.0015; lamp.shadow.normalBias=.02; lamp.shadow.radius=5; lamp.shadow.autoUpdate=false; scene.add(lamp,lamp.target);

// ~~ the moon's shadows, kept to the patch of garden around you ~~
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
moonL.castShadow=true; moonL.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048); moonL.shadow.bias=-.0005; moonL.shadow.normalBias=.05;
(function(sc){sc.left=sc.bottom=-32;sc.right=sc.top=32;sc.near=1;sc.far=230;sc.updateProjectionMatrix()})(moonL.shadow.camera);
scene.add(moonL.target);
scene.traverse(function(o){if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});
/* the ground is painted, not litAt, so it gets a layer that only shows shadow */
(function(){var sm=new THREE.Mesh(groundGeo,new THREE.ShadowMaterial({color:0x02040c,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));sm.receiveShadow=true;scene.add(sm);hideInMirror.push(sm)})();

// ~~ soft flat round bright things ~~
var composer=null;
try{
  composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{samples:DPR<1.5?4:2}));
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.7,.55,.55));
}catch(err){composer=null}

// ~~ you: position, speed, where you drag ~~
var START_U=.9, startAt=at(START_U), EYES=1.65, startYaw=Math.atan2(-startAt.tx,-startAt.tz);
/* where you are (x, z, feet at fy), how fast you move, and where you drag (yaw, pitch, eased towards tyaw, tpitch) */
var me={yaw:startYaw,tyaw:startYaw,pitch:.02,tpitch:.02,x:startAt.x,z:startAt.z,fy:height(startAt.x,startAt.z),vx:0,vy:0,vz:0,ground:true};window.__me=me;
var stroll=false, loopU=START_U, guideYaw=0, lookAside=0, gait=0, sink=0, fov=baseFov(), tilt=0;
/* can you stand here? not in the pond, not through walls, not off the edge of the bridge */
function okGround(x,z){
  /* the village page can claim places of its own, such as the room inside your house */
  if(window.__ok){var o=window.__ok(x,z);if(o!==undefined)return o}
  if(Math.hypot(x,z)>54&&!inPlot(x,z,0))return false;
  if(house.blocked(x,z)||stage.blocked(x,z)||scr.blocked(x,z))return false;
  if(onBridge(x,z))return true;
  if(x>BX0-.3&&x<BX1+.3&&Math.abs(z)<1.3&&height(x,z)<.05)return false;
  return groundY(x,z)>-.18;
}
/* step out of tree trunks, lamp posts and rocks rather than through them */
function pushOut(){
  var list=house.inside(me)?houseRings:circles, hOn=house.state.on, dOn=stage.state.on;
  for(var i=0;i<list.length;i++){var c=list[i];if((c[3]===1&&hOn)||(c[3]===2&&dOn))continue;
    var ex=me.x-c[0],ez=me.z-c[1],rr=c[2]+PR,q=ex*ex+ez*ez;if(q>=rr*rr||q<1e-8)continue;
    var d=Math.sqrt(q),ux=ex/d,uz=ez/d,tx=c[0]+ux*rr,tz=c[1]+uz*rr;if(okGround(tx,tz)){me.x=tx;me.z=tz}
    var into=me.vx*ux+me.vz*uz;if(into<0){me.vx-=into*ux;me.vz-=into*uz}}
}
function jump(){if(!begun||stroll||!me.ground)return;me.ground=false;me.vy=4.8}
/* the shortest turn from b to a */
function angd(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
// ~~ guided walk: round the loop past every note, then over the bridge to the tree ~~
var GUIDE=1.7, guide={phase:'loop',dir:-1,s:SPUR1,side:1,gone:0,ox:0,oz:0,k:1}, speedUp=1, finaleSeen=false, letterT=0;
var WSEG=WALK.slice(1).map(function(b,i){return Math.hypot(b[0]-WALK[i][0],b[1]-WALK[i][1])}), WLEN=WSEG.reduce(function(a,b){return a+b},0);
/* how far along that path a point is, if it is on it */
function onDeckWalk(){if(!stage.state.on)return -1;var best=1.6,at=-1,acc=0;for(var i=0;i<WSEG.length;i++){var a=WALK[i],b=WALK[i+1],f=Math.max(0,Math.min(1,((me.x-a[0])*(b[0]-a[0])+(me.z-a[1])*(b[1]-a[1]))/(WSEG[i]*WSEG[i]))),d=Math.hypot(me.x-a[0]-(b[0]-a[0])*f,me.z-a[1]-(b[1]-a[1])*f);if(d<best&&(i||f>.2)){best=d;at=acc+f*WSEG[i]}acc+=WSEG[i]}return at}
function guidePoint(){
  if(guide.phase==='spur')return {x:guide.s,z:0,tx:guide.dir,tz:0};
  if(guide.phase==='deck'){
    /* along the short path to the fireworks; s is the distance from the bridge path */
    var d=Math.max(0,Math.min(WLEN,guide.s)),i=0;while(i<WALK.length-2&&d>WSEG[i]){d-=WSEG[i];i++}
    var a=WALK[i],b=WALK[i+1],f=d/WSEG[i];return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,tx:(b[0]-a[0])/WSEG[i]*guide.dir,tz:(b[1]-a[1])/WSEG[i]*guide.dir};
  }
  if(guide.phase==='house'){
    /* straight up the steps; on the way out, step round the low table */
    var w=Math.max(0,1-Math.abs(guide.s-(HX-.7))/2.4);return {x:guide.s,z:guide.side*1.5*ss(0,.55,w),tx:guide.dir,tz:0};
  }
  var q=curve.getPointAt(loopU),tg=curve.getTangentAt(loopU);return {x:q.x,z:q.z,tx:tg.x,tz:tg.z};
}
function setPhase(phase,dir,s){guide.phase=phase;guide.dir=dir;guide.s=s;var q=guidePoint();guide.ox=me.x-q.x;guide.oz=me.z-q.z}
var HOUSE0=sx[Math.floor(HU*NS)];
function setStroll(on){
  if(on===stroll)return;
  stroll=on; go=null; endTour();
  if(on){
    guideYaw=me.yaw; lookAside=0; guide.k=0; if(me.tpitch>.2)me.tpitch=.02;
    var dw=onDeckWalk();
    if(me.x*me.x+me.z*me.z<4.2*4.2)guide.phase='island';
    else if(dw>=0||stage.near(me.x,me.z))setPhase('deck',stage.state.seen||stage.state.t>=0?-1:1,dw<0?WLEN:dw);
    else if(house.state.on&&me.x<HOUSE0-.6&&me.x>HX-3.5&&Math.abs(me.z)<(me.x<HX+5?4.2:1.3)){guide.side=me.z<0?-1:1;setPhase('house',house.state.entered?1:-1,me.x)}
    else if(me.x<SPUR1-.5&&me.x>2&&Math.abs(me.z)<1.3)setPhase('spur',finaleSeen?1:-1,me.x);
    else{loopU=distPath(me.x,me.z).i/NS;setPhase('loop',1,0)}
  }
  call('onStroll',on);
}
function guideStep(dt){
  /* wait while a note is open, and turn to face it */
  guide.k+=((openNote>=0||card||mailWaiting()||scr.busy(me)?0:1)-guide.k)*(1-Math.exp(-4*dt));
  var v=GUIDE*speedUp*guide.k, q, ease=1-Math.exp(-2.2*dt);
  if(guide.phase==='island'){
    var a=Math.atan2(me.z,me.x), r=Math.hypot(me.x,me.z), da=Math.min(Math.abs(a),v/2.75*dt);
    a-=da*(a<0?-1:1); r+=(2.75-r)*ease;
    var ix=Math.cos(a)*r, iz=Math.sin(a)*r; me.vx=(ix-me.x)/dt; me.vz=(iz-me.z)/dt; me.x=ix; me.z=iz;
    guideYaw+=angd(Math.atan2(me.x,me.z),guideYaw)*ease; me.tyaw=guideYaw+lookAside;
    if(Math.abs(a)<.06){if(finaleSeen)setPhase('spur',1,me.x);else if(Math.abs(r-2.75)<.2)setStroll(false)}
    return;
  }
  if(guide.phase==='house'){
    /* wait for the doors, then stop in the middle of the room */
    if(guide.dir<0&&guide.s<HX+4.4&&house.state.open<.95)v=0;
    guide.s+=guide.dir*v*dt;
    if(guide.dir<0&&guide.s<=REST_X){guide.s=REST_X;me.vx=me.vz=0;setStroll(false);return}
    if(guide.dir>0&&guide.s>=HOUSE0){loopU=HU;setPhase('loop',1,0)}
  }else if(guide.phase==='deck'){
    guide.s+=guide.dir*v*dt;
    if(guide.dir>0&&guide.s>=WLEN){guide.s=WLEN;me.vx=me.vz=0;me.tyaw=me.yaw+angd(FACING,me.yaw);setStroll(false);lightT=2.4;return}
    if(guide.dir<0&&guide.s<=0)setPhase('spur',1,WALK[0][0]);
  }else if(guide.phase==='spur'){
    guide.s+=guide.dir*v*dt;
    if(guide.dir<0&&guide.s<=2.75){guide.s=2.75;me.vx=me.vz=0;setStroll(false);return}
    if(guide.dir>0&&stage.state.on&&!stage.state.seen&&guide.s>=WALK[0][0]&&guide.s<WALK[0][0]+1)setPhase('deck',1,0);
    else if(guide.dir>0&&guide.s>=SPUR1){loopU=0;setPhase('loop',1,0)}
  }else{
    var before=loopU; loopU=(loopU+v*dt/LEN)%1; guide.gone+=v*dt;
    if(house.state.on&&!house.state.entered&&before<HU&&loopU>=HU){guide.side=1;setPhase('house',-1,HOUSE0)}
    if(loopU<before&&!finaleSeen&&(foundCount()>=notes.length||guide.gone>LEN))setPhase('spur',-1,SPUR1);
  }
  q=guidePoint();
  var d=Math.exp(-1.1*dt); guide.ox*=d; guide.oz*=d;
  me.x=q.x+guide.ox; me.z=q.z+guide.oz; me.vx=q.tx*v; me.vz=q.tz*v;
  var face=Math.atan2(-q.tx,-q.tz);
  var fn=openNote>=0?openNote:mailWaiting()?boxNear:-1;
  if(fn<0&&scr.busy(me))face=Math.atan2(-(scr.face.x-me.x),-(scr.face.z-me.z));
  if(fn>=0){var n=notes[fn];face=Math.atan2(-(n.hx-me.x),-(n.hz-me.z))}
  guideYaw+=angd(face,guideYaw)*ease;
}


// ~~ sound: everything is made here, no audio files ~~
var snd=null, muted=false, vol=1, PENTA=[0,2,4,7,9,12,14,16].map(function(s){return 261.63*Math.pow(2,s/12)});
function audioStart(){
  if(snd)return;
  var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{
    var ctx=new AC(), bus=ctx.createGain(), sr=ctx.sampleRate;
    bus.gain.value=muted?0:.6*vol; bus.connect(ctx.destination);
    var hiss=ctx.createBuffer(1,sr*2,sr); hiss.getChannelData(0).forEach(function(_,i,a){a[i]=Math.random()*2-1});
    /* send a node to the speakers, panned if asked */
    function speak(node,pan){if(!pan||!ctx.createStereoPanner)return node.connect(bus);var pn=ctx.createStereoPanner();pn.pan.value=pan;node.connect(pn);pn.connect(bus)}
    function amp(v){var g=ctx.createGain();g.gain.value=v;return g}
    function filt(type,f,q){var fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;if(q)fl.Q.value=q;return fl}
    function chain(){for(var i=1;i<arguments.length;i++)arguments[i-1].connect(arguments[i]);return arguments[arguments.length-1]}
    /* noise through a filter, either held (dur 0) or dying away */
    function noiseVoice(type,f,q,v,dur,t0,pan){var src=ctx.createBufferSource();src.buffer=hiss;var g=amp(v);
      if(dur){g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);src.start(t0,Math.random()*1.5,dur+.05)}else{src.loop=true;src.start()}
      speak(chain(src,filt(type,f,q),g),pan);return g}
    /* a tone gliding from a to b; 'drop' starts loud and fades, 'swell' rises and falls */
    function toneVoice(wave,a,b,v,dur,t0,shape,dest){var o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(a,t0);
      if(b!==a){if(shape==='drop')o.frequency.exponentialRampToValueAtTime(b,t0+dur);else o.frequency.linearRampToValueAtTime(b,t0+dur)}
      if(shape==='swell'){g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+.12);g.gain.linearRampToValueAtTime(0,t0+dur)}
      else{g.gain.setValueAtTime(shape==='bell'?0:v,t0);if(shape==='bell')g.gain.linearRampToValueAtTime(v,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+dur)}
      o.connect(g);if(dest)g.connect(dest);else speak(g);o.start(t0);o.stop(t0+dur+.05)}
    /* insects: little bursts of a high note, in groups, each looping at its own pace */
    function insect(f,every,count,v,pan){var len=Math.round(sr*every*4),b=ctx.createBuffer(1,len,sr),d=b.getChannelData(0),w=Math.round(sr*.035);
      for(var k=0;k<4;k++)for(var c=0;c<count;c++){var at=Math.round(sr*(k*every+c*.07+(k%2)*.01));for(var j=0;j<w&&at+j<len;j++)d[at+j]+=Math.sin(6.2832*f*j/sr)*Math.sin(Math.PI*j/w)}
      var src=ctx.createBufferSource();src.buffer=b;src.loop=true;speak(chain(src,amp(v)),pan);src.start(ctx.currentTime+Math.random())}
    [[4400,.95,3,.012,-.55],[4900,1.3,4,.009,.6],[3800,.7,2,.008,.1]].forEach(function(a){insect.apply(null,a)});
    var now=function(d){return ctx.currentTime+(d||0)};
    snd={ctx:ctx,master:bus,
      wind:noiseVoice('lowpass',320,.6,.05,0), water:noiseVoice('bandpass',950,.6,0,0),
      song:(function(){var sg=amp(0);sg.connect(bus);return sg})(),
      /* footsteps: 0 grass, 1 gravel or stone, 2 boards */
      step:function(kind,str){var t0=now();
        if(kind===2){noiseVoice('lowpass',600,0,.16*str,.09,t0);toneVoice('sine',95+Math.random()*25,95,.14*str,.13,t0,'drop')}
        else if(kind===1)noiseVoice('bandpass',1100+Math.random()*600,1.2,.1*str,.09,t0);
        else noiseVoice('highpass',2200,0,.05*str,.15,t0)},
      hit:function(type,f,q,v,dur,delay){noiseVoice(type,f,q,v,dur,now(delay))},
      thump:function(a,b,v,dur,delay){toneVoice('sine',a,b,v,dur,now(delay),'drop')},
      sweep:function(a,b,v,dur,delay){toneVoice('triangle',a,b,v,dur,now(delay),'swell')},
      /* a small bell: three partials, the higher ones shorter */
      chime:function(f,v,dur,delay,dest){var t0=now(delay);toneVoice('sine',f,f,v,dur,t0,'bell',dest);toneVoice('sine',f*2.4,f*2.4,v*.32,dur*.55,t0,'bell',dest);toneVoice('sine',f*4.1,f*4.1,v*.12,dur*.35,t0,'bell',dest)},
      /* a frog in the reeds: a buzzy note, a few times over */
      frog:function(v,pan){var t0=now(),o=ctx.createOscillator(),g=amp(0),n=2+Math.floor(Math.random()*3),f=95+Math.random()*60;o.type='sawtooth';o.frequency.value=f;
        for(var k=0;k<n;k++){g.gain.linearRampToValueAtTime(v,t0+k*.17+.03);g.gain.linearRampToValueAtTime(0,t0+k*.17+.12)}speak(chain(o,filt('bandpass',f*4,3),g),pan);o.start(t0);o.stop(t0+n*.17+.1)}};
  }catch(err){snd=null}
}
function setMuted(m){muted=m;if(snd)snd.master.gain.value=m?0:.6*vol;call('onMuted',m)}
/* for the game page: its sounds use the same audio, and it can set the volume and the picture quality */
window.__snd=function(){return snd};
window.__volume=function(v){vol=v;if(snd)snd.master.gain.value=muted?0:.6*v};
window.__quality=function(q){DPR=q==='low'?1:q==='balanced'?Math.min(window.devicePixelRatio||1,1.4):Math.min(window.devicePixelRatio||1,2);opt.adaptive=q!=='high';
  moonL.castShadow=q!=='low';lamp.castShadow=q!=='low';resize()};

// ~~ the moment at the tree ~~
var treeRest=0, stepI=0, frogT=4;
function islandMoment(){
  burstT=0;burst.visible=ring.visible=true;burstV.length=0;
  var p=burst.geometry.getAttribute('position');
  for(var i=0;i<BN;i++){var a=Math.random()*6.283,h=Math.random(),r=1.5+Math.random()*2.5;p.setXYZ(i,.3+Math.cos(a)*r,3.6+h*2.8,-.2+Math.sin(a)*r);var sp=.6+Math.random()*1.8;burstV.push(Math.cos(a)*sp,.4+Math.random()*1.4,Math.sin(a)*sp)}
  p.needsUpdate=true;
  ripple(0,0);ripple(0,0,.8);ripple(0,0,1.6);
  if(snd)[0,4,2,5,7,4,9].forEach(function(n,k){snd.chime(PENTA[n%8]*(n>7?2:1)*2,.05,3,k*.18)});
}

// ~~ the notes: letters waiting in boxes along the path ~~
var notes=[], openNote=-1, noteGroup=null;
function heartPath(g,x,y,s){g.beginPath();for(var i=0;i<=40;i++){var t=i/40*6.2832,hx=16*Math.pow(Math.sin(t),3),hy=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);g[i?'lineTo':'moveTo'](x+hx*s/15,y-hy*s/15-s*.1)}g.closePath()}
var letterTex=(function(){var c=document.createElement('canvas');c.width=256;c.height=168;var g=c.getContext('2d');
  var gr=g.createLinearGradient(0,0,0,168);gr.addColorStop(0,'#fbf0dd');gr.addColorStop(1,'#f1dfc3');g.fillStyle=gr;g.fillRect(0,0,256,168);
  g.strokeStyle='rgba(120,80,50,.35)';g.lineWidth=2;g.beginPath();g.moveTo(0,168);g.lineTo(118,84);g.moveTo(256,168);g.lineTo(138,84);g.stroke();
  g.fillStyle='#f6e6cc';g.beginPath();g.moveTo(0,0);g.lineTo(128,92);g.lineTo(256,0);g.closePath();g.fill();g.strokeStyle='rgba(120,80,50,.45)';g.stroke();
  g.strokeStyle='#d9b37a';g.setLineDash([6,5]);g.strokeRect(196,12,46,34);g.setLineDash([]);g.fillStyle='rgba(200,90,110,.25)';g.fillRect(200,16,38,26);
  g.fillStyle='#a3203f';g.beginPath();for(var i=0;i<12;i++){var a=i/12*6.283,r=i%2?24:28;g[i?'lineTo':'moveTo'](128+Math.cos(a)*r,92+Math.sin(a)*r)}g.closePath();g.fill();
  g.fillStyle='#e9a3b5';heartPath(g,128,94,11);g.fill();return new THREE.CanvasTexture(c)})();
function freeNotes(){
  if(!noteGroup)return;scene.remove(noteGroup);
  noteGroup.traverse(function(o){if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.material)o.material.dispose()});noteGroup=null;
}
/* weathered paint and wood, drawn in the shader like the bark */
function worn(m){return surf(m,'float w1=n3(vTW*9.),w2=n3(vTW*vec3(60.,7.,60.)),w3=n3(vTW*31.);diffuseColor.rgb*=.72+.3*w1+.22*w2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.085),smoothstep(.66,.8,w3)*smoothstep(.45,.7,w1)*.6);')}
function buildNotes(count){
  freeNotes(); notes=[]; openNote=-1; boxNear=-1; noteGroup=new THREE.Group(); scene.add(noteGroup);
  var slots=Math.floor(LEN/9.5), red=col(0x9a2c1e), redD=col(0x6e1d14), wood=col(0x5a4032), tile=col(0x2c3556), brass=col(0xb08a42), blk=col(0x17100f), L=[], Dr=[], i;
  function bx(clock,w,h,d,x,y,z,c,rx,rz){clock.push([new THREE.BoxGeometry(w,h,d),M(x,y,z,rx||0,0,rz||0),c])}
  /* post with braces and a stone at its foot */
  bx(L,.1,1.12,.1,0,.56,0,wood); bx(L,.34,.06,.36,0,1.1,0,wood); [-1,1].forEach(function(s){bx(L,.045,.3,.05,s*.09,.97,0,wood,0,-s*.6)});
  L.push([blob(.19,2,.24,1.5,4),M(0,.02,0,0,0,0,1,.5,1),col(0x55586a)],[blob(.1,1,.25,1.5,7),M(.17,.01,.1,0,0,0,1,.55,1),col(0x4a4d5e)]);
  /* the box: five boards, open at the front, dark inside */
  bx(L,.4,.025,.46,0,1.145,0,red); bx(L,.4,.025,.46,0,1.465,0,red); [-1,1].forEach(function(s){bx(L,.025,.34,.46,s*.1875,1.305,0,red)}); bx(L,.4,.34,.025,0,1.305,-.2175,red);
  bx(L,.35,.295,.01,0,1.305,-.2,blk); bx(L,.35,.008,.4,0,1.162,0,blk); [-1,1].forEach(function(s){bx(L,.006,.295,.4,s*.172,1.305,0,blk)});
  /* a little tiled roof, like the house */
  [-1,1].forEach(function(s){for(i=0;i<4;i++)bx(L,.095,.022,.62,s*(.04+i*.075),1.625-i*.042+.012*(i%2),0,K2(tile,i),0,-s*.5);bx(L,.31,.018,.64,s*.148,1.556,0,redD,0,-s*.5)});
  [-.222,.222].forEach(function(z){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.2,1.475,z,.2,1.475,z,0,1.6,z],3));g.computeVertexNormals();L.push([g,null,red])});
  L.push([new THREE.CylinderGeometry(.022,.022,.68,10),M(0,1.645,0,Math.PI/2),tile]);[-1,1].forEach(function(s){L.push([new THREE.SphereGeometry(.03,10,8),M(0,1.645,s*.35),brass])});
  /* the door, hinged on its left edge, with a letter slot and a brass knob */
  bx(Dr,.352,.3,.02,.176,0,0,red); bx(Dr,.23,.032,.008,.176,.075,.011,blk); bx(Dr,.26,.014,.02,.176,.1,.012,brass); bx(Dr,.03,.3,.026,.015,0,0,redD);
  Dr.push([new THREE.SphereGeometry(.019,10,8),M(.31,-.02,.026),brass]); [-.1,.1].forEach(function(y){bx(Dr,.07,.022,.006,.035,y,.013,brass)});
  var hb=new THREE.Shape();hb.moveTo(0,-.05);hb.bezierCurveTo(-.085,.01,-.045,.06,0,.025);hb.bezierCurveTo(.045,.06,.085,.01,0,-.05);var hg=new THREE.ShapeGeometry(hb,12);Dr.push([hg,M(.16,-.045,.0115),col(0xf0c8a0)]);
  /* the flag on its side: up while a letter is waiting */
  var Fl=[]; bx(Fl,.012,.24,.02,0,.1,0,brass); bx(Fl,.012,.085,.14,0,.185,.06,col(0xe0a040));
  var body=fuse(L), door=fuse(Dr), flag=fuse(Fl), paint=worn(paintMat({roughness:.62,side:THREE.DoubleSide})), paper=new THREE.PlaneGeometry(.3,.197);
  for(var k=0;k<count;k++){
    /* spread round the loop, midway between two lamps, clear of the bamboo grove */
    var slot=Math.round((.96+(count>1?k/(count-1)*.86:.43))*slots); while(inArch((slot%slots)/slots)||Math.abs((slot%slots)/slots-HU)<.7/slots||Math.abs((slot%slots)/slots-.17)<.75/slots)slot++;
    var q=at((slot%slots)/slots), side=k%2?-1:1, x=q.x+q.nx*1.5*side, z=q.z+q.nz*1.5*side, y=height(x,z);
    /* turned towards whoever comes along the path */
    var face=Math.atan2(-q.tx-q.nx*side*.8,-q.tz-q.nz*side*.8), g=new THREE.Group(); g.position.set(x,y,z); g.rotation.set((k%3-1)*.02,face,(k%2?1:-1)*.018); noteGroup.add(g);
    var put3=function(geo,m,px,py,pz){var o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.castShadow=o.receiveShadow=true;g.add(o);return o};
    put3(body,paint,0,0,0); var dr=put3(door,paint,-.176,1.305,.222), fg=put3(flag,paint,.207,1.3,-.06);
    var pap=new THREE.Mesh(paper,new THREE.MeshBasicMaterial({map:letterTex,side:THREE.DoubleSide,color:0x8f877e})); pap.position.set(0,1.27,.02); pap.rotation.x=-.18; g.add(pap);
    var sp=function(c,w,h,o,px,py,pz){var s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));s.scale.set(w,h,1);s.position.set(px,py,pz);g.add(s);return s};
    notes.push({x:x,z:z,hx:x,hz:z,y:y,g:g,door:dr,flag:fg,paper:pap,glow:sp(0xff8fbd,1.9,1.9,.3,0,1.35,-.1),beam:sp(0xff9cc6,.7,11,.3,0,4.6,0),inner:sp(0xffc880,.55,.4,0,0,1.31,.1),found:false,armed:true,lit:0,t:-1});
  }
}
function K2(c,i){var v=.85+.3*(i%2);return rgb(c.r*v,c.g*v,c.b*v)}
function foundCount(){var n=0;for(var i=0;i<notes.length;i++)if(notes[i].found)n++;return n}
function closeNote(){if(card){card=null;call('onItemClose')}if(openNote<0)return;openNote=-1;if(Math.abs(me.tpitch+.17)<.05)me.tpitch=0;call('onNoteClose')}
var boxNear=-1, mailT=0, PV=new THREE.Vector3(), PQ=new THREE.Quaternion();
/* the guide stops at a box until its letter has been read */
function mailWaiting(){return boxNear>=0&&(notes[boxNear].t>=0||(!notes[boxNear].found&&Math.hypot(notes[boxNear].x-me.x,notes[boxNear].z-me.z)<2.05))}
function openMail(i){
  var n=notes[i]; if(!n||n.t>=0||openNote>=0||card)return;
  if(!stroll)me.tyaw+=angd(Math.atan2(-(n.x-me.x),-(n.z-me.z)),me.tyaw); me.tpitch=-.17;
  n.t=n.found?.9:0; n.paper.visible=true; focus=null; call('onFocus',null);
  if(snd&&!n.found){snd.hit('bandpass',900,1.2,.16,.12,0);snd.hit('highpass',2600,.6,.05,.25,.1);snd.hit('highpass',4200,.5,.05,.2,.75);snd.chime(PENTA[2],.04,2,.5)}
}
function updateNotes(dt){
  boxNear=-1; var nd=2.5;
  for(var i=0;i<notes.length;i++){
    var n=notes[i], d=Math.hypot(n.x-me.x,n.z-me.z);
    if(d<nd){nd=d;boxNear=i}
    if(openNote===i&&d>5)closeNote();
    n.lit+=((n.found?1:0)-n.lit)*(1-Math.exp(-2*dt));
    n.glow.material.opacity=(.3+(still?0:.06*Math.sin(clock*1.6+i)))*(1-.75*n.lit); n.beam.material.opacity=.3*(1-n.lit);
    if(n.t>=0){
      /* door swings, the letter slides out, then comes up to be read */
      n.t+=dt; var k=ss(0,.55,n.t), out=ss(.4,.95,n.t), fly=ss(.95,1.65,n.t);
      n.door.rotation.y=-2.05*k-.12*Math.sin(n.t*9)*Math.max(0,.7-n.t)*k; n.inner.material.opacity=.2*k;
      n.paper.position.set(0,1.27+.02*out,.02+.42*out); n.paper.rotation.set(-.18*(1-out)-.5*out*(1-fly),0,0); n.paper.scale.setScalar(1);
      if(fly>0){
        PV.set(0,-.06,-.62).applyQuaternion(camera.quaternion).add(camera.position); n.g.worldToLocal(PV); n.paper.position.lerp(PV,fly);
        n.g.getWorldQuaternion(PQ).invert().multiply(camera.quaternion); n.paper.quaternion.slerp(PQ,fly);
      }
      if(n.t>=1.7){n.t=-1;n.paper.visible=false;if(!n.found){n.found=true;if(snd)[0,4,7].forEach(function(p,k){snd.chime(PENTA[p],.06,2.6,k*.13)})}openNote=i;call('onNote',i,foundCount())}
    }
    n.flag.rotation.x+=((n.found?1.45:0)-n.flag.rotation.x)*(1-Math.exp(-5*dt));
    if(n.found&&n.t<0)n.inner.material.opacity=.2;
  }
  /* on a guided walk the box opens by itself after a moment */
  if(stroll&&mailWaiting()&&notes[boxNear].t<0){mailT+=dt;if(mailT>2.2){mailT=0;openMail(boxNear)}}else mailT=0;
}

// ~~ the fireworks deck ~~
var catchLight=[], wasLit=false;
scene.traverse(function(o){var m=o.material;if(o.isMesh&&m&&m.userData&&m.userData.catch&&catchLight.indexOf(m)<0)catchLight.push(m)});
var deckNear=false, lightT=0, lookUp=0, moonDim=1, BASEFOG=new THREE.Color(0x0b1430);
function lightFuse(){if(stage.state.t>=0)return;lightT=0;setStroll(false);lookUp=3.5;tune.on=house.state.spin=false;focus=null;call('onFocus',null);stage.start((opt.name||'').trim(),(opt.show.words||'').trim());call('onShow','start')}
/* stop any bangs already booked when the garden is reset */
function hush(){lightT=lookUp=0}
function updateDeck(dt){
  var st=stage.state; if(!st.on)return;
  var near=stage.near(me.x,me.z); if(near!==deckNear){deckNear=near;call('onShow',near?'near':'leave')}
  /* first the crackers on their frame, then the sky */
  if(lookUp>0){var lv=stage.fuse(PV),le=1-Math.exp(-4*dt);lookUp-=dt;if(lookUp>0){me.tyaw+=angd(Math.atan2(-(lv.x-me.x),-(lv.z-me.z)),me.tyaw)*le;me.tpitch+=(Math.atan2(lv.y-me.fy-EYES,Math.hypot(lv.x-me.x,lv.z-me.z))-me.tpitch)*le}else{me.tyaw=me.yaw+angd(FACING,me.yaw);me.tpitch=innerWidth<innerHeight*.8?.5:.43}}
  if(lightT>0&&near){lightT-=dt;if(lightT<=0)lightFuse()}
  if(stage.update(dt,clock,still,finaleSeen&&!st.seen&&st.t<0)==='end'){me.tpitch=.06;call('onShow','end')}
  var f=st.flash; scene.fog.color.copy(BASEFOG); if(f>0){scene.fog.color.r+=st.tint[0]*f*.06;scene.fog.color.g+=st.tint[1]*f*.06;scene.fog.color.b+=st.tint[2]*f*.06}
  hemi.intensity=.95+f*.9;
  /* each burst lights up the whole garden in its own colour */
  if(f>0||wasLit){wasLit=f>0;catchLight.forEach(function(m){m.color.setRGB(1+st.tint[0]*f*.95,1+st.tint[1]*f*.95,1+st.tint[2]*f*.95)})}
  /* a cloud crosses the moon, so it does not outshine the name */
  moonDim+=((st.t>=0?0:1)-moonDim)*Math.min(1,dt*.9); moon.material.opacity=moonDim; moonHalo.material.opacity=.45*moonDim;
}

// ~~ photo walk: from picture to picture round the room ~~
var tour=null;
function startTour(){
  var fr=house.state.items.filter(function(i){return i.type==='frame'}); if(!fr.length||!house.inside(me))return;
  /* left to right along the back wall, then the wall by the gifts */
  fr.sort(function(a,b){return (a.x>3.5?10+a.z:a.x+(a.y<1.7?.01:0))-(b.x>3.5?10+b.z:b.x+(b.y<1.7?.01:0))});
  setStroll(false); closeNote(); go=null; tour={list:fr,i:-1,hold:0}; tourTo(0);
}
function tourTo(i){
  if(!tour)return; if(i<0)i=0; if(i>=tour.list.length){endTour();me.tpitch=0;return}
  var f=tour.list[i], side=f.x>3.5, st=side?[2.5,f.z+(f.z<0?-.35:.35)]:[Math.max(-2.85,Math.min(3.1,f.x)),-1.75], lx=-me.z, lz=me.x-HX, way=[];
  if(side&&f.z>0&&lz<-.4)way=[[3.32,-1.5],[3.34,-.2]]; else if((!side||f.z<0)&&lx>2.2&&lz>-.3)way=[[3.34,-.2],[3.32,-1.5]];
  else if(!side&&lz>0)way=[[f.x<0?-1.9:1.35,f.x<0?-.9:-1.9]]; else if(side&&f.z<0&&lz>0)way=[[3.1,.8],[3.34,-.2]];
  tour.i=i; tour.way=way.concat([st]); tour.t=0; tour.at=false; tour.item=f; f.used=true;
  call('onTour',{index:f.i,place:i,total:tour.list.length}); call('onLeft',unopened().length);
}
function endTour(){if(tour){tour=null;call('onTour',null)}}

// ~~ inside the house: what you are looking at, and opening it ~~
var focus=null, card=null, cardFar=0, go=null, houseNear=false, tune={on:false,next:0,k:0};
/* three short tunes written for the garden: semitones above C5, null is a rest */
var TUNES=[null,
  {beat:.34,notes:[0,4,7,12,11,7,9,7,4,5,2,null,0,4,7,9,12,9,7,5,4,2,0,null],bass:[-24,-19,-15,-17]},
  {beat:.46,notes:[7,4,0,9,5,2,7,4,11,12,null,null,9,5,0,7,4,0,5,2,-1,0,null,null],bass:[-24,-19,-17,-24]},
  {beat:.58,notes:[4,2,0,null,7,4,2,null,9,7,4,2,0,null,null,null],bass:[-24,-20,-19,-24]}];
function music(dt){
  if(!snd||!snd.song)return;
  var d=Math.hypot(me.x-HX,me.z); snd.song.gain.value+=((tune.on?1:0)*Math.min(1,Math.exp(-(d-4)/5))-snd.song.gain.value)*Math.min(1,dt*3);
  var t=TUNES[opt.house.tune|0]; if(!tune.on||!t)return; tune.next-=dt; if(tune.next>0)return; tune.next+=t.beat;
  var k=tune.k++, n=t.notes[k%t.notes.length]; if(n!==null)snd.chime(523.25*Math.pow(2,n/12),.05,1.7,0,snd.song);
  if(k%3===0)snd.chime(523.25*Math.pow(2,t.bass[Math.floor(k/6)%t.bass.length]/12),.045,2.4,0,snd.song);
}
function describe(it){return {type:it.type,index:it.i,again:it.again,lit:house.state.candles,playing:tune.on}}
function useItem(it){
  if(!it)return; go=null;
  if(it.type==='mail'){openMail(it.i);return}
  if(it.type==='fuse'){lightFuse();return}
  it.used=true;
  if(it.type==='gift'){house.openGift(it.i);if(snd)[0,2,4,7].forEach(function(n,k){snd.chime(PENTA[n]*1.5,.05,2,k*.07)});card=it;call('onItem',{type:'gift',index:it.i})}
  else if(it.type==='jar'){if(snd)snd.chime(PENTA[4]*2,.05,2);card=it;call('onItem',{type:'wish',index:house.nextWish()})}
  else if(it.type==='frame')call('onItem',{type:'frame',index:it.i});
  else if(it.type==='record'){tune.on=!tune.on;tune.next=.1;tune.k=0;house.state.spin=tune.on}
  else if(it.type==='flowers'){if(snd)[7,4,2].forEach(function(n,k){snd.chime(PENTA[n]*2,.035,2,k*.1)});house.puff()}
  else{house.state.candles=!house.state.candles;if(snd){if(house.state.candles)snd.chime(PENTA[2]*2,.04,1.6);else{snd.step(0,3);[0,4,7].forEach(function(n,k){snd.chime(PENTA[n]*2,.05,2.6,.25+k*.12)})}}if(!house.state.candles)house.puff()}
  focus=null; call('onLeft',unopened().length);
}
/* everything worth opening that has not been opened yet, nearest first; the music looks after itself */
function unopened(){
  return house.state.items.filter(function(it){return !it.used&&it.type!=='record'}).sort(function(a,b){
    var d=function(it){var v=house.world(it,tmpV);return Math.hypot(v.x-me.x,v.z-me.z)};return d(a)-d(b)});
}
function showNext(){var it=unopened()[0];if(it&&house.inside(me)&&!card){setStroll(false);endTour();go={it:it,t:0}}}
function aim(it,ease,low){
  var v=house.world(it,tmpV);v.y-=low||0;
  var dx=v.x-me.x, dz=v.z-me.z;
  me.tyaw+=angd(Math.atan2(-dx,-dz),me.tyaw)*ease; me.tpitch+=(Math.atan2(v.y-(me.fy+EYES),Math.hypot(dx,dz))-me.tpitch)*ease;
}
/* tap something across the room: walk towards it, drag at it, open it */
function pick(px,py){
  function hit(x,y,z){tmpV.set(x,y,z).project(camera);return tmpV.z<1&&Math.hypot((tmpV.x+1)/2*innerWidth-px,(1-tmpV.y)/2*innerHeight-py)<95}
  if(boxNear>=0&&openNote<0&&hit(notes[boxNear].x,notes[boxNear].y+1.3,notes[boxNear].z)){openMail(boxNear);return}
  if(deckNear&&stage.state.t<0){var fv=stage.fuse(PV);if(hit(fv.x,fv.y,fv.z)){lightFuse();return}}
  if(tour)return;
  if(!house.inside(me)||!house.state.entered||card)return;
  var best=null,bd=76;
  house.state.items.forEach(function(it){var v=house.world(it,tmpV).project(camera);if(v.z>1)return;var d=Math.hypot((v.x+1)/2*innerWidth-px,(1-v.y)/2*innerHeight-py);if(d<bd){bd=d;best=it}});
  if(best){setStroll(false);go={it:best,t:0}}
}
function updateFocus(){
  var st=house.state, f=null;
  if(!held&&!card&&!go&&!tour&&openNote<0){
    if(boxNear>=0&&notes[boxNear].t<0&&(!stroll||!notes[boxNear].found))f={type:'mail',i:boxNear,again:notes[boxNear].found};
    else if(deckNear&&!stroll&&stage.state.t<0)f={type:'fuse',i:0,again:stage.state.seen};
    else if(st.on&&!stroll&&st.entered&&st.light>.6&&house.inside(me)){
      var bs=1e9, fx=-Math.sin(me.yaw), fz=-Math.cos(me.yaw);
      st.items.forEach(function(it){var v=house.world(it,tmpV),dx=v.x-me.x,dz=v.z-me.z,d=Math.hypot(dx,dz);if(d>it.reach)return;var a=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/(d||1))));if(a>.75)return;var sc=d*.5+a*2;if(sc<bs){bs=sc;f=it}});
    }
  }
  var key=f?f.type+f.i+st.candles+tune.on+(f.again||''):''; if(key!==(focus?focus.key:'')){focus=f?{it:f,key:key}:null;call('onFocus',f?describe(f):null)}
}
function updateHouse(dt){
  var ev=house.update(dt,clock,me,still), st=house.state; lamp.intensity=st.on?house.lamp.power*st.light:0; if(ev==='surprise')bakeLamp(); else if(bake>0&&--bake===0)house.indoorShadows(false); music(dt); if(!st.on)return;
  st.fly.forEach(function(b){b.visible=!tour});   /* balloons step aside for the photos */
  if(ev==='open'&&snd){snd.step(0,5);snd.chime(PENTA[0],.04,2.4,.2)}
  if(ev==='surprise'){if(snd)[0,2,4,5,7,5,7].forEach(function(n,k){snd.chime(PENTA[n]*2,.06,2.6,.15+k*.11)});call('onHouse','surprise');call('onLeft',unopened().length);if(opt.house.tune){tune.on=st.spin=true;tune.next=2.4;tune.k=0}}
  var near=house.floor(me.x,me.z)!==null; if(near!==houseNear){houseNear=near;call('onHouse',near?'near':'leave')}
  if(card){var c=house.world(card,tmpV);var cd=Math.hypot(c.x-me.x,c.z-me.z);if(!cardFar)cardFar=Math.max(4.2,cd+1.2);if(cd>cardFar)closeNote()}else cardFar=0
}

// ~~ a name written in lights over the pond ~~
var skyPts=null;
function freeSkyName(){if(skyPts){scene.remove(skyPts.o);skyPts.o.geometry.dispose();skyPts.o.material.dispose();skyPts=null}}
function showName(){
  var text=(opt.name||'').trim(), font='italic 300 170px "Fraunces",Georgia,serif';
  var ready=document.fonts&&document.fonts.load?document.fonts.load(font,text||'a').catch(function(){}):Promise.resolve();
  ready.then(function(){if(!disposed)writeName(text,font)});
}
function writeName(text,font){
  freeSkyName();
  var c=document.createElement('canvas'), g=c.getContext('2d'); g.font=font;
  var tw=text?g.measureText(text).width:200, W=Math.ceil(tw+60), H=270; c.width=W; c.height=H;
  g.font=font; g.fillStyle='#fff'; g.textBaseline='middle';
  if(text){g.lineWidth=3;g.strokeStyle='#fff';g.fillText(text,30,H*.5);g.strokeText(text,30,H*.5)}else{heartPath(g,W/2,H/2,80);g.fill()}
  var im=g.getImageData(0,0,W,H).data, px=[];
  for(var y=0;y<H;y+=3)for(var x=0;x<W;x+=3)if(im[(y*W+x)*4+3]>120)px.push([x+Math.random()*2,y+Math.random()*2]);
  for(var i=px.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=px[i];px[i]=px[j];px[j]=t}
  var N=Math.min(px.length,1500); if(!N)return;
  /* stand it out past the bridge, sized to fit the screen, and turn the walker to see it */
  var r=Math.hypot(me.x,me.z)||1, dx=r>.5?me.x/r:1, dz=r>.5?me.z/r:0, DIST=26;
  var wide=2*DIST*Math.tan(baseFov()*Math.PI/360)*camera.aspect*.8, size=Math.min(21/W,wide/W,8.5/H);
  var pos=new Float32Array(N*3), cl=new Float32Array(N*3), from=[], to=[], wait=[];
  for(i=0;i<N;i++){
    var u=(px[i][0]-W/2)*size, v=(H/2-px[i][1])*size, th=Math.random()*6.28, rr=1+Math.random()*3;
    to.push(me.x+dx*DIST-dz*u,14.6+v,me.z+dz*DIST+dx*u);
    from.push(Math.cos(th)*rr,4.5+Math.random()*2.5,Math.sin(th)*rr); wait.push(Math.random()*1.8);
    var m=Math.random(); tint.setRGB(1,.6+.24*m,.46+.36*(1-m)).multiplyScalar(.5+Math.random()*.3); cl[i*3]=tint.r;cl[i*3+1]=tint.g;cl[i*3+2]=tint.b;
  }
  var geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(cl,3));
  var o=new THREE.Points(geo,new THREE.PointsMaterial({map:haloTex,vertexColors:true,size:Math.max(.17,size*13),transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  o.frustumCulled=false; scene.add(o); skyPts={o:o,from:from,to:to,wait:wait,n:N,t:still?99:0};
  setStroll(false); me.tyaw+=angd(Math.atan2(-dx,-dz),me.tyaw); me.tpitch=.36;
  if(snd)[0,2,4,5,7].forEach(function(n,k){snd.chime(PENTA[n],.05,3.6,.5+k*.3)});
}
function updateSkyName(dt){
  if(!skyPts)return; skyPts.t+=dt;
  var p=skyPts.o.geometry.attributes.position;
  for(var i=0;i<skyPts.n;i++){var k=ss(0,1,(skyPts.t-skyPts.wait[i])/3), b=i*3, arc=Math.sin(Math.PI*k)*3, tw=still?0:.035*k;
    p.setXYZ(i,skyPts.from[b]+(skyPts.to[b]-skyPts.from[b])*k+Math.sin(clock*1.3+i)*tw,skyPts.from[b+1]+(skyPts.to[b+1]-skyPts.from[b+1])*k+arc+Math.cos(clock*1.1+i*1.7)*tw,skyPts.from[b+2]+(skyPts.to[b+2]-skyPts.from[b+2])*k)}
  p.needsUpdate=true;
}

// ~~ pressed, mouse, touch ~~
var begun=false, held=false, pressed={}, touch=false, thumb={x:0,y:0}, drag={id:null,x:0,y:0}, taps={};
function lock(){if(!cv.requestPointerLock)return;try{Promise.resolve(cv.requestPointerLock()).catch(function(){})}catch(err){}}
function locked(){return document.pointerLockElement===cv}
function unlock(){if(locked())document.exitPointerLock()}
/* drag or mouse movement turns the head; on a guided walk it only looks aside */
function turn(dx,dy){var rad=.0026;if(stroll)lookAside-=dx*rad;else me.tyaw-=dx*rad;me.tpitch=THREE.MathUtils.clamp(me.tpitch-dy*rad,-1.45,1.45)}
function letGo(){pressed={};thumb.x=0;thumb.y=0;drag.id=null}
function setPaused(on){held=on;if(!on)return;letGo();me.vx=0;me.vz=0;unlock()}
var ONCE={KeyF:function(){setStroll(!stroll)},Space:function(){jump()},KeyM:function(){setMuted(!muted)}};
listen(window,'keydown',function(e){
  var t=e.target;if(!begun||held||e.ctrlKey||e.metaKey||e.altKey||(t&&t.closest&&t.closest('input,textarea,select')))return;
  var c=e.code;
  if(openNote>=0||card){if(c==='KeyE'||c==='Space'||c==='Enter'){e.preventDefault();if(!e.repeat)closeNote();return}}
  if(c==='KeyE'&&focus){if(!e.repeat)useItem(focus.it);return}
  pressed[c]=true;if(!e.repeat&&ONCE[c])ONCE[c]();
  if(/^Arrow|^Space$/.test(c))e.preventDefault();
});
listen(window,'keyup',function(e){delete pressed[e.code]});
listen(window,'blur',function(){pressed={}});
listen(cv,'pointerdown',function(e){
  if(!begun||held)return;
  if(locked()){if(focus)useItem(focus.it);else if(card||openNote>=0)closeNote();return}
  taps[e.pointerId]=[e.clientX,e.clientY,performance.now()];
  if(e.pointerType==='touch'&&!touch){touch=true;call('onTouch')}
  if(drag.id!==null)return;
  drag.id=e.pointerId;drag.x=e.clientX;drag.y=e.clientY;
  if(e.pointerType==='mouse'&&!tour)lock();
});
listen(window,'pointermove',function(e){
  if(held)return;
  if(locked())return turn(e.movementX||0,e.movementY||0);
  if(e.pointerId!==drag.id)return;
  var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;turn(dx*1.4,dy*1.4);
});
/* a quick tap that hardly moved picks what is under the finger */
function release(e){
  var tp=taps[e.pointerId];delete taps[e.pointerId];
  if(e.pointerId===drag.id)drag.id=null;
  if(!tp||e.type!=='pointerup'||held)return;
  if(performance.now()-tp[2]<400&&Math.abs(e.clientX-tp[0])+Math.abs(e.clientY-tp[1])<12)pick(e.clientX,e.clientY);
}
listen(window,'pointerup',release); listen(window,'pointercancel',release);
listen(document,'visibilitychange',function(){if(!snd)return;if(document.hidden)snd.ctx.suspend();else snd.ctx.resume()});

// ~~ each frame ~~
function resize(){var w=innerWidth,h=innerHeight;renderer.setPixelRatio(DPR);renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();
  if(composer){composer.setPixelRatio(DPR);composer.setSize(w,h)}stage.resize(h*DPR,camera.fov)}
listen(window,'resize',resize); resize();
/* on a slow device draw fewer pixels rather than stutter */
var slowMs=0, slowN=0;
function keepSmooth(ms){if(!opt.adaptive||!begun||ms>400)return;slowMs+=ms;if(++slowN<50)return;if(slowMs/slowN>30&&DPR>1){DPR=Math.max(1,DPR*.85);resize()}slowMs=slowN=0}
var still=matchMedia('(prefers-reduced-motion:reduce)').matches, last=performance.now(), clock=0, roamT=0, atHouse=false, atDeck=false, lastStep=0;

/* how far towards a target something moves in dt, at a given rate */
function ease(rate,dt){return 1-Math.exp(-rate*dt)}
/* what the pressed and joystick ask for: forward, sideways */
function intent(dt){
  var fw=(pressed.KeyW||pressed.ArrowUp?1:0)-(pressed.KeyS||pressed.ArrowDown?1:0)-thumb.y, sd=(pressed.KeyD?1:0)-(pressed.KeyA?1:0)+thumb.x*.5;
  /* the joystick turns as it steps sideways, so one thumb is enough */
  if(thumb.x&&!stroll)me.tyaw-=thumb.x*Math.abs(thumb.x)*1.7*dt;
  var len=Math.sqrt(fw*fw+sd*sd);if(len>1){fw/=len;sd/=len;len=1}
  return {fw:fw,sd:sd,len:len};
}
/* walking under your own steam, or being led to something in the house */
function move(dt){
  var want=intent(dt), spin=(pressed.ArrowLeft?1:0)-(pressed.ArrowRight?1:0);
  if(want.len>.01){go=null;endTour();if(stroll)setStroll(false)}
  if(stroll){guideStep(dt);lookAside+=spin*1.6*dt;me.tyaw=guideYaw+lookAside;return}
  me.tyaw+=spin*1.9*dt;
  var pace=Math.min(7,speedUp*(pressed.ShiftLeft||pressed.ShiftRight?6.2:3)), fx=-Math.sin(me.yaw), fz=-Math.cos(me.yaw);
  var tx=(fx*want.fw-fz*want.sd)*pace, tz=(fz*want.fw+fx*want.sd)*pace, moving=want.len>.01;
  if(go){var st=house.stand(go.it),gx=st.x-me.x,gz=st.z-me.z,gd=Math.hypot(gx,gz);go.t+=dt;aim(go.it,ease(5,dt));
    if(gd<.2||go.t>2.6){tx=tz=0;if(go.t>.7)useItem(go.it)}else{tx=gx/gd*2.4;tz=gz/gd*2.4;moving=true}}
  if(tour){var w=tour.way[0],ax=HX+w[1]-me.x,az=-w[0]-me.z,ad=Math.hypot(ax,az);tour.t+=dt;
    if(ad<(tour.way.length>1?.35:.08)||tour.t>4){if(tour.way.length>1){tour.way.shift();tour.t=0}else{tour.at=true;tx=tz=0}}
    if(!tour.at){var tsp=Math.min(2.2*speedUp,ad*4);tx=ax/ad*tsp;tz=az/ad*tsp;moving=true}
    if(tour.way.length<2)aim(tour.item,ease(4,dt),.24);else me.tyaw+=angd(Math.atan2(-ax,-az),me.tyaw)*ease(3,dt);
    if(tour.at&&!held){tour.hold+=dt;if(tour.hold>4.6/Math.sqrt(speedUp)){tour.hold=0;tourTo(tour.i+1)}}else tour.hold=0}
  /* quick to start and stop on the ground, drifting in the air */
  var grip=ease(me.ground?(moving?9:12):1.5,dt);me.vx+=(tx-me.vx)*grip;me.vz+=(tz-me.vz)*grip;
  /* try each direction on its own, so you slide along whatever stops you */
  [['x','vx'],['z','vz']].forEach(function(a){var keep=me[a[0]];me[a[0]]+=me[a[1]]*dt;if(!okGround(me.x,me.z)){me[a[0]]=keep;me[a[1]]=0}});
  pushOut();
}
/* the body: gravity, landing, keeping to the ground */
function feet(dt){
  var floor=groundY(me.x,me.z);
  if(me.ground){me.fy+=(floor-me.fy)*ease(14,dt);return}
  me.vy-=15*dt;me.fy+=me.vy*dt;
  if(me.vy<0&&me.fy<=floor){sink=Math.min(.16,me.vy*-.024);me.fy=floor;me.vy=0;me.ground=true}
}
/* the head and the camera: eased looking, a bob in step with your gait, a small lean */
function head(dt){
  feet(dt);
  var speed=Math.hypot(me.vx,me.vz), lag=ease(still?60:22,dt);
  me.yaw+=(me.tyaw-me.yaw)*lag;me.pitch+=(me.tpitch-me.pitch)*lag;
  var sn=Math.sin(me.yaw),cs=Math.cos(me.yaw);
  if(me.ground)gait+=speed*dt*3.4;
  sink*=Math.exp(-8*dt);
  var walkK=still?0:Math.min(1,speed/3), bob=.028*walkK*Math.sin(gait), side=.015*walkK*Math.cos(gait/2), slide=me.vx*cs-me.vz*sn;
  tilt+=((still?0:side*.25-slide*.006)-tilt)*ease(8,dt);
  var lens=baseFov();
  if(innerWidth<innerHeight*.8&&house.inside(me))lens+=16;
  if(window.__lens)lens+=window.__lens;   // the page can widen the lens (e.g. inside a small room)
  if(tour&&tour.at)lens-=14;
  if(boxNear>=0&&(notes[boxNear].t>=0||openNote===boxNear))lens-=12;
  if(!still)lens+=7*ss(3.3,6,speed);
  if(Math.abs(lens-fov)>.02){fov+=(lens-fov)*ease(5,dt);camera.fov=fov;camera.updateProjectionMatrix();stage.resize(innerHeight*DPR,fov)}
  var breathe=still?0:.006*Math.sin(clock*1.2);
  if(window.__cam){camera.position.copy(window.__cam.p);camera.lookAt(window.__cam.t);if(camera.fov!==window.__cam.fov){camera.fov=window.__cam.fov;camera.updateProjectionMatrix()}}else{
  camera.position.set(me.x+side*cs,me.fy+EYES+bob+breathe-sink,me.z-side*sn);
  camera.rotation.set(me.pitch,me.yaw,tilt);}
  uP.value.set(me.ground?me.x:999,me.fy,me.ground?me.z:999);
  if(begun)uC.value.set(me.x,me.fy,me.z);
  /* a footstep each stride: boards on the bridge and the deck, gravel on the path, grass elsewhere */
  var beat=Math.floor(gait/Math.PI);
  if(snd&&begun&&me.ground&&speed>.6&&beat!==lastStep){lastStep=beat;
    var onWood=onBridge(me.x,me.z)||stage.floor(me.x,me.z)!==null||house.floor(me.x,me.z)!==null;snd.step(onWood?2:distPath(me.x,me.z).d<1.3?1:0,.6+.4*Math.min(1,speed/3))}
  return speed;
}
/* the garden itself: lamps, water, the tree, the sky */
function garden(dt,speed){
  if(snd&&begun){var pd=Math.max(0,Math.hypot(me.x,me.z)-13);snd.water.gain.value=.06*Math.exp(-pd/9);snd.wind.gain.value=.04+.02*Math.sin(clock*.21)+.01*Math.sin(clock*.57);
    frogT-=dt;if(frogT<=0){frogT=3+Math.random()*7;if(pd<14)snd.frog(.025*Math.exp(-pd/10),Math.random()*1.4-.7)}}
  if(begun){
    /* lamps brighten as you come close; the first time, a soft note */
    var changed=false;
    for(var i=0;i<lamps.length;i++){var ex=lamps[i][0]-me.x,ez=lamps[i][1]-me.z,d=Math.sqrt(ex*ex+ez*ez),want=.5+.45*(1-ss(6,16,d));
      if(!lampRang[i]&&d<12){lampRang[i]=true;if(snd&&clock>1.5)snd.chime(PENTA[(i*5)%8],.02,2)}
      if(Math.abs(want-lampLvl[i])>.004){lampLvl[i]+=(want-lampLvl[i])*(1-Math.exp(-1.5*dt));lampGlow.setColorAt(i,tint.setScalar(lampLvl[i]));lampHalo[i].material.opacity=.1+.28*lampLvl[i];changed=true}}
    if(changed)lampGlow.instanceColor.needsUpdate=true;
    ripT-=dt;if(ripT<=0){ripT=.8+Math.random()*1.4;var t=toroD[Math.floor(Math.random()*toroD.length)],ra=Math.random()*6.283,rr=4.5+Math.random()*8;if(Math.random()<.4&&t)ripple(Math.cos(t.a)*t.r,Math.sin(t.a)*t.r);else ripple(Math.cos(ra)*rr,Math.sin(ra)*rr)}
    if(clock>treeRest&&me.x*me.x+me.z*me.z<3.3*3.3){treeRest=clock+50;islandMoment();if(!finaleSeen){finaleSeen=true;letterT=2.6}}
    updateNotes(dt);updateHouse(dt);updateDeck(dt);updateFocus();
    var sev=scr.update(dt,clock,me,snd,still);if(sev)call('onScreen',sev);
    if(letterT>0){letterT-=dt;if(letterT<=0)call('onLetter')}
  }
  if(water)water.material.uniforms.uT.value=clock;
  floatToro(still?0:clock);
  /* the moment at the tree */
  var glowT=burstT>=0?Math.exp(-burstT*.35):0;
  if(burstT>=0){burstT+=dt;
    /* the lifted petals slow, drift and settle on the water */
    var arr=burst.geometry.getAttribute('position').array,slow=Math.exp(-.8*dt);
    for(var b=0;b<BN;b++){var k3=b*3;burstV[k3]*=slow;burstV[k3+2]*=slow;burstV[k3+1]=burstV[k3+1]*slow-.35*dt;
      arr[k3]+=(burstV[k3]+.25*Math.sin(clock+b))*dt;arr[k3+2]+=(burstV[k3+2]+.25*Math.cos(clock*1.2+b))*dt;arr[k3+1]=Math.max(WATER+.02,arr[k3+1]+burstV[k3+1]*dt)}
    burst.geometry.getAttribute('position').needsUpdate=true;burst.material.opacity=Math.min(1,burstT*3,Math.max(0,1-burstT/10)*3)*Math.max(0,1-burstT/10);
    var span=3.4+burstT*4.6;ring.scale.set(span,span,1);ring.material.opacity=.6*Math.max(0,1-span/15);ring.visible=span<15;
    if(burstT>10){burst.visible=ring.visible=false;burstT=-1}}
  treeLight.intensity=1.4+2.4*glowT;
  for(var w=0;w<tagBase.length;w++){var tb=tagBase[w],lv=.35+.9*glowT*(.6+.4*Math.sin(clock*3+tb.p)),sw=still?0:Math.sin(clock*1.4+tb.p)*.18;tags.setMatrixAt(w,M(tb.x,tb.y,tb.z,sw*.5,tb.p,sw));tags.setColorAt(w,tint.setRGB(tb.c[0]*lv,tb.c[1]*lv,tb.c[2]*lv))}
  tags.instanceMatrix.needsUpdate=true;tags.instanceColor.needsUpdate=true;
  updateSkyName(dt);
  /* the sky, stars and moon travel with you, so they always drag far away */
  sky.material.uniforms.uT.value=clock;stars.material.uniforms.uT.value=still?0:clock;
  [sky,stars].forEach(function(o){o.position.copy(camera.position)});
  moon.position.copy(moonDir).multiplyScalar(820).add(camera.position);moonHalo.position.copy(moon.position);
  /* the moon's shadow box stays centred on you, snapped to whole metres so shadows do not crawl */
  var mx=Math.round(me.x),mz=Math.round(me.z);moonL.target.position.set(mx,0,mz);moonL.position.set(mx+moonDir.x*110,moonDir.y*110,mz+moonDir.z*110);
  shootingStar(dt);
  mist.forEach(function(o){var u=o.userData,t=clock*u.v+u.p;o.position.x=u.x+3*Math.sin(t);o.position.z=u.z+3*Math.cos(t*.8)});
  lendLights(dt);
  drift(dt,speed);
}
/* now and then a star falls across a random part of the sky */
var shootDir=new THREE.Vector3(), shootTip=new THREE.Vector3();
function shootingStar(dt){
  if(shootA<0){shootT-=dt;if(shootT>0||still)return;shootA=0;
    var az=Math.random()*Math.PI*2,el=.4+Math.random()*.5;shootP.setFromSphericalCoords(760,Math.PI/2-el,az);
    shootD.set(Math.cos(az),-.4,-Math.sin(az)).normalize().multiplyScalar(Math.random()<.5?300:-300);return}
  shootA+=dt;var life=shootA/.8;
  if(life>=1){shootA=-1;shootT=10+Math.random()*18;shoot.material.opacity=0;return}
  shoot.position.copy(camera.position).add(shootP).addScaledVector(shootD,shootA);
  /* turn the streak to lie along its path on screen */
  shootDir.copy(shoot.position).project(camera);shootTip.copy(shoot.position).addScaledVector(shootD,.05).project(camera);
  shoot.material.rotation=Math.atan2(shootTip.y-shootDir.y,(shootTip.x-shootDir.x)*camera.aspect);
  shoot.scale.set(90,2.2,1);shoot.material.opacity=.85*Math.sin(Math.PI*life);
}
/* three real lights: by the lamps nearest you, or lent to the house or the deck when you are there */
function lendLights(dt){
  roamT-=dt;
  if(roamT<=0){roamT=.25;
    atHouse=house.state.on&&Math.hypot(me.x-HX-1,me.z)<(atHouse?11:9.5);
    atDeck=!atHouse&&stage.state.on&&Math.hypot(me.x-CX,me.z-CZ)<(atDeck?13:11);
    var host=atHouse?house.lights:atDeck?stage.lights:null,mark=atHouse?-5:-6;
    roam.slice(0,2).forEach(function(l,i){var u=l.userData;
      if(host){if(u.k!==mark){u.k=mark;l.intensity=0;l.distance=host[i].d;l.position.set(host[i].x,host[i].y,host[i].z)}}
      else if(u.k<-1){u.k=-1;l.distance=12}});
    /* the free lights go to the closest lamps not already litAt */
    var byDist=lamps.map(function(l,i){return {i:i,d:Math.hypot(l[0]-me.x,l[1]-me.z)}}).sort(function(a,b){return a.d-b.d}).slice(0,roam.length).map(function(o){return o.i});
    roam.forEach(function(l){var k=l.userData.k;if(k>=0){var at2=byDist.indexOf(k);if(at2<0)l.userData.k=-1;else byDist.splice(at2,1)}});
    roam.forEach(function(l){if(l.userData.k!==-1||!byDist.length)return;var k=byDist.shift(),lp=lamps[k];l.userData.k=k;l.intensity=0;l.position.set(lp[0],height(lp[0],lp[1])+1.6,lp[1])});
  }
  roam.forEach(function(l,i){var k=l.userData.k,goal=0,fast=3;
    if(k===-5){var hl=house.lights[i];goal=hl.from+(hl.to-hl.from)*house.state.light}
    else if(k===-6){goal=stage.glow(i);if(!still&&!i)goal+=.06*Math.sin(clock*8)+.05*Math.sin(clock*13);if(i===1)fast=20}
    else if(k>=0)goal=1.2*lampLvl[k]+(still?0:.05*Math.sin(clock*7+i*2.3));
    l.intensity+=(goal-l.intensity)*Math.min(1,fast*dt)});
}
/* fireflies wander and gather round you, scattering if you run; petals fall round the cherry */
function drift(dt,speed){
  var fa=flies.geometry.getAttribute('position').array;
  for(var j=0;j<FN;j++){var o=j*5,b=flyBase;
    if(begun){var dx=me.x-b[o],dz=me.z-b[o+2],dd=Math.hypot(dx,dz);if(dd>.1&&dd<10.5){var pull=speed>4.5?-3:dd>2?.4:-.3;b[o]+=dx/dd*pull*dt;b[o+2]+=dz/dd*pull*dt}}
    var w=clock*b[o+4]+b[o+3];fa[j*3]=b[o]+1.2*Math.sin(w);fa[j*3+1]=b[o+1]+.45*Math.sin(w*1.6+b[o+3]);fa[j*3+2]=b[o+2]+1.2*Math.cos(clock*b[o+4]*.75+b[o+3])}
  flies.geometry.getAttribute('position').needsUpdate=true;
  var pa=petals.geometry.getAttribute('position').array;
  for(j=0;j<PN;j++){var q=j*4,fall=(petalBase[q+1]+clock*.3)%5.4,y=6.6-fall,sw=petalBase[q+3]+y;
    pa[j*3]=.3+petalBase[q]+.45*Math.sin(clock*.6+sw);pa[j*3+2]=-.2+petalBase[q+2]+.45*Math.cos(clock*.5+sw+petalBase[q+3]*.3);pa[j*3+1]=Math.max(height(petalBase[q],petalBase[q+2])+.02,y)}
  petals.geometry.getAttribute('position').needsUpdate=true;
}
function frame(now){
  if(disposed)return;
  var ms=now-last,dt=Math.min(.05,ms/1000);last=now;keepSmooth(ms);clock+=dt;if(!still)uT.value=clock;
  if(!begun){if(!still)me.tyaw+=dt*.04}
  else if(!held)move(dt);
  var speed=head(dt);
  /* the village page moves your character and may place the camera itself (behind you, or inside your house) */
  if(window.__onFrame)window.__onFrame(dt,me,speed,camera);
  garden(dt,speed);
  if(composer)composer.render();else renderer.render(scene,camera);
  rafId=requestAnimationFrame(frame);
}
setHouse(opt.house); setShow(opt.show); setScreen(opt.screen); buildNotes(opt.noteCount);
rafId=requestAnimationFrame(frame);
function place(x,z,yaw,pitch){me.x=x;me.z=z;me.fy=groundY(x,z);me.vx=me.vz=me.vy=0;me.ground=true;me.yaw=me.tyaw=yaw;me.pitch=me.tpitch=pitch}

return {
  /* begin walking; guided=true lets the garden lead the way */
  start:function(guided){begun=true;held=false;audioStart();if(guided)setStroll(true);else if(!LOW)lock()},
  /* back to the first stone, every note sealed again */
  reset:function(next){
    if(next)Object.assign(opt,next);
    setStroll(false); letGo(); freeSkyName(); setHouse(opt.house); setShow(opt.show); setScreen(opt.screen); buildNotes(opt.noteCount); finaleSeen=false; letterT=0; treeRest=0; guide.gone=0; loopU=START_U; begun=false; held=false;
    place(startAt.x,startAt.z,startYaw,.02);
  },
  setStroll:setStroll, setMuted:setMuted, setPaused:setPaused, jump:jump, closeNote:closeNote, showName:showName, place:place,
  /* open whatever is being looked at */
  use:function(){if(focus)useItem(focus.it)},
  /* walk to the next thing that has not been opened */
  showNext:showNext,
  /* photo walk: start, step through with tourTo(place), or stop */
  startTour:startTour, tourTo:function(i){if(tour){tour.hold=0;tourTo(i)}}, endTour:endTour,
  /* 1 is a walk, 2 is twice as fast */
  setSpeed:function(k){speedUp=k},
  /* on-screen joystick: how far it is pushed, -1 to 1 each way (y is negative for forward) */
  stick:function(x,y){if(held)x=y=0;thumb.x=x;thumb.y=y},
  /* hang a photo once it has loaded */
  setPhoto:function(i,img){house.setPhoto(i,img)},
  /* the photo screen: what it shows, and a photo for picture i */
  setScreen:setScreen, setScreenPhoto:function(i,img){scr.setPhoto(i,img)},
  dispose:function(){
    disposed=true; cancelAnimationFrame(rafId); unlock();
    while(offs.length)offs.pop()();
    try{if(snd)snd.ctx.close()}catch(e){}
    house.dispose(); var texs=[haloTex,letterTex,moonTex];
    scene.traverse(function(o){
      if(o.dispose&&o.isInstancedMesh)o.dispose();
      if(o.geometry)o.geometry.dispose();
      if(o.material){if(o.material.map)texs.push(o.material.map);o.material.dispose()}
    });
    texs.forEach(function(t){t.dispose()});
    if(water)water.dispose(); moonL.shadow.dispose(); lamp.shadow.dispose();
    if(composer){composer.passes.forEach(function(p){if(p.dispose)p.dispose()});composer.dispose()}
    renderer.dispose(); try{renderer.forceContextLoss()}catch(e){}
    cv.remove();
  }
};
}
