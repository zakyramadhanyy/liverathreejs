import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import glb from './start-bottle.glb';
import cam0 from './cam.json';
const R=.026,$=s=>document.querySelector(s),box=$('#stage'),msg=$('#msg'),wrap=$('#photo'),img=$('#photo img'),wipe=$('#wipe'),line=$('#line');
const BG='#efeef0', PW=1121,PH=1403, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function studio(amb,k){ // pantulan studio: jendela besar di kanan depan, pengisi lembut di kiri
  const s=new THREE.Scene(); const add=(w,h,pos,i,c=0xffffff)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i*k),side:2}));m.position.set(...pos);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:new THREE.Color(amb,amb,amb),side:1})));
  add(6,4.6,[9,3.7,-1.1],13); add(4,4.6,[-7.2,4.9,3.2],5); add(1.6,5,[8.2,2.4,5.2],1.1); add(4,16,[-4.6,0,-8.8],.6); add(4,16,[4.6,0,-8.8],.75); add(14,14,[0,14,0],amb*2); add(30,30,[0,-9,0],amb*1.2);
  return s;
}
function start(){
  const r=new THREE.WebGLRenderer({antialias:true}); r.toneMapping=THREE.NoToneMapping;
  const cv=r.domElement; cv.tabIndex=0; cv.setAttribute('role','img'); cv.setAttribute('aria-label','Model 3D botol Start Bottle Orange Boost. Seret atau pakai tombol panah untuk memutar.'); box.prepend(cv);
  const sc=new THREE.Scene(); sc.background=new THREE.Color(BG); const pm=new THREE.PMREMGenerator(r); sc.environment=pm.fromScene(studio(.62,1),.012).texture; const refl=pm.fromScene(studio(.05,1.15),.004).texture; sc.environmentIntensity=.8;
  const key=new THREE.DirectionalLight(0xffffff,1.1); key.position.set(.5,.5,.55); sc.add(key);
  const c=document.createElement('canvas'); c.width=512;c.height=256; const g=c.getContext('2d');
  const ell=(x,y,rx,ry,st)=>{g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);st.forEach(([o,a,k='70,62,58'])=>q.addColorStop(o,`rgba(${k},${a})`));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()};
  ell(215,122,215,62,[[0,.30],[.5,.15],[1,0]]); ell(330,130,72,72,[[0,.5,'150,86,40'],[.62,.5,'150,86,40'],[.82,.14,'170,110,70'],[1,0,'190,130,90']]);
  const st=new THREE.CanvasTexture(c); st.colorSpace=THREE.SRGBColorSpace; const sh=new THREE.Mesh(new THREE.PlaneGeometry(512/57*R,256/57*R),new THREE.MeshBasicMaterial({map:st,transparent:true,depthWrite:false,toneMapped:false})); sh.rotation.x=-Math.PI/2; sh.position.set(-74/57*R,-.0002,-2/57*R); sc.add(sh);
  const cam=new THREE.PerspectiveCamera(30,1,.02,6); let root,yaw=0,ty=-.25,pitch=.1,tp=.12,zoom=1,tz=1,cmp=false,spin=false,raf=0,prev=0,hot=3; const parts={};
  function photoCam(w,h){ // kamera yang sama dengan foto, dipotong di sekitar botol
    const a=w/h, vh=Math.max(800,300/a), vw=vh*a, x0=550-vw/2, y0=752-vh/2; cam.fov=2*Math.atan(PH/2/cam0.f)*180/Math.PI; cam.aspect=PW/PH; cam.setViewOffset(PW,PH,x0,y0,vw,vh);
    cam.position.set(cam0.cx*R,cam0.hc*R,cam0.D*R); cam.rotation.set(-cam0.tilt,0,0); const k=h/vh; Object.assign(img.style,{width:PW*k+'px',height:PH*k+'px',left:-x0*k+'px',top:-y0*k+'px'})}
  function freeCam(w,h){cam.clearViewOffset(); cam.fov=26; cam.aspect=w/h; const t=Math.tan(13*Math.PI/180), d=Math.max(3.7/t,1.75/(t*cam.aspect))*R/zoom, y=3*R; cam.position.set(0,y+Math.sin(pitch)*d,Math.cos(pitch)*d); cam.lookAt(0,y,0); cam.updateProjectionMatrix()}
  function draw(){const w=box.clientWidth,h=box.clientHeight; if(!w||!h)return; if(cmp)photoCam(w,h); else freeCam(w,h); if(root)root.rotation.y=cmp?0:yaw; r.render(sc,cam)}
  function size(){r.setPixelRatio(Math.min(devicePixelRatio,2)); r.setSize(box.clientWidth,box.clientHeight,false); wake()}
  function frame(t){raf=0; const dt=Math.min((t-prev)/1000,.05); prev=t; if(spin&&!cmp)ty+=dt*.5; const k=calm?1:1-Math.exp(-dt*11); let m=0; const go=(a,b)=>{m=Math.max(m,Math.abs(b-a));return Math.abs(b-a)<1e-4?b:a+(b-a)*k}; yaw=go(yaw,ty);pitch=go(pitch,tp);zoom=go(zoom,tz); draw(); hot--; if(m>1e-4||(spin&&!cmp)||hot>0)req()}
  function req(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)} function wake(){hot=2;if(!raf)prev=performance.now()-16;req()}
  const ro=new ResizeObserver(size); ro.observe(box); document.addEventListener('visibilitychange',wake);
  const cl=(v,a,b)=>Math.min(b,Math.max(a,v)), P=new Map(); let pd=0;
  cv.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId)}catch{}});
  cv.addEventListener('pointermove',e=>{const q=P.get(e.pointerId); if(!q||cmp)return; const dx=e.clientX-q[0],dy=e.clientY-q[1]; P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pd)tz=cl(tz*d/pd,.8,3.2); pd=d}else{ty+=dx*.0085;tp=cl(tp+dy*.005,-.02,.9)} wake()});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{P.delete(e.pointerId);pd=0});
  cv.addEventListener('wheel',e=>{e.preventDefault();if(!cmp){tz=cl(tz*Math.exp(-e.deltaY*.001),.8,3.2);wake()}},{passive:false});
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key]; if(k&&!cmp){e.preventDefault();ty+=k[0];tp=cl(tp+k[1],-.02,.9);wake()}});
  const bytes=Uint8Array.from(atob(glb),x=>x.charCodeAt(0));
  new GLTFLoader().parse(bytes.buffer,'',({scene:m})=>{
    root=m; m.traverse(o=>{if(o.isMesh)parts[o.name]=o}); const A=r.capabilities.getMaxAnisotropy();
    parts.Label.material.map.anisotropy=A; parts.Label.material.depthWrite=false; parts.Juice.material.map.anisotropy=A; const L=parts.Label.material; L.emissive.set(0xfff0ea); L.emissiveMap=L.map; L.emissiveIntensity=.1; L.color.set(0xfff4f0);
    const S=parts.Shell.material; S.thickness=.0012; S.normalScale.set(1,1); const dew=S.normalMap; S.envMap=refl; S.envMapIntensity=1;
    const J=parts.Juice.material; J.emissive.set(0xffffff); J.emissiveMap=J.map; J.emissiveIntensity=.22; // meniru cahaya yang menembus jus
    sc.add(m); msg.hidden=true; size();
    const tog=(id,fn)=>{const b=$(id);b.disabled=false;b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);fn(on);wake()}};
    const setW=()=>{wrap.style.clipPath=`inset(0 ${100-wipe.value}% 0 0)`;line.style.left=wipe.value+'%'}; wipe.oninput=setW;
    tog('#cmp',on=>{cmp=on;document.body.classList.toggle('cmp',on);$('#spin').disabled=on;setW();size()}); tog('#spin',on=>spin=on); tog('#dew',on=>{S.normalMap=on?dew:null;S.needsUpdate=true});
    window.__v={parts,sc,r,cam,set(o){if('yaw'in o)yaw=ty=o.yaw;if('pitch'in o)pitch=tp=o.pitch;if('zoom'in o)zoom=tz=o.zoom;draw()}};
  },e=>{msg.textContent='Model gagal dimuat. Coba muat ulang halaman.';console.error(e)});
}
try{start()}catch(e){msg.textContent='Browser ini tidak bisa menjalankan WebGL, jadi model 3D tidak bisa tampil.';console.error(e)}
