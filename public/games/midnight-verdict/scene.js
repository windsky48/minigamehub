import * as T from './three.module.min.js';
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#room'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,40);
scene.background=new T.Color(0x172524);scene.fog=new T.FogExp2(0x172524,.085);
const group=(parent=scene)=>{const o=new T.Group();parent.add(o);return o};
const sphere=new T.SphereGeometry(1,32,20),tube=new T.CylinderGeometry(1,1,1,48),ring=new T.TorusGeometry(1,.09,12,48);
const metal=0x83958d,brass=0xb59258,coat=0x293d39,bone=0xd4cbb3,colors=[0x269cf7,0xf04233,0xb871e4];
function mesh(parent,geometry,color,x,y,z,a,b,c){
 const o=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.47,metalness:color===metal||color===brass?.67:.16}));
 o.position.set(x,y,z);o.scale.set(a,b,c);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
}
const ball=(p,...args)=>mesh(p,sphere,...args);
scene.add(new T.HemisphereLight(0xe8d7b4,0x526761,1.7));
const key=new T.PointLight(0xffdfa6,38,15);key.position.set(-1,3.8,1.3);key.castShadow=true;scene.add(key);
const rim=new T.PointLight(0x87c9c7,21,12);rim.position.set(2,2,-2);scene.add(rim);
mesh(scene,tube,0x785940,0,.65,0,2.5,.14,1.46);
for(let i=-3;i<=3;i++){mesh(scene,tube,metal,i*1.5,1,-4,.08,7,.08);mesh(scene,ring,0x4c615b,i*1.5,1,-4,.72,1.65,.9)}
ball(scene,metal,0,3.15,-1,.54,.12,.54);
const dealer=group();dealer.position.set(0,.85,-1.44);
ball(dealer,coat,0,.44,0,.66,.72,.38);ball(dealer,bone,0,1.34,0,.32,.44,.3);
for(const s of [-1,1]){ball(dealer,0x172421,s*.14,1.38,.26,.092,.032,.027);ball(dealer,coat,s*.52,.34,.12,.21,.49,.21)}
const device=group();ball(device,metal,0,0,0,.19,.13,.31);ball(device,brass,0,.075,-.08,.13,.09,.14);ball(device,0x87cbaa,0,.02,-.27,.095,.063,.065);
const hands=[1,-1].map((s,i)=>{const h=group();ball(h,coat,0,-.02,s*.22,.13,.13,.29);ball(h,i?metal:bone,0,0,0,.135,.085,.15);for(let j=0;j<4;j++)ball(h,i?metal:bone,(j-1.5)*.051,0,-.105*s,.032,.039,.093);return h});
const tools=[0x87dbc6,0xbccd82,0xe0ac67,0xd47b58,0xb6a6d4,0xcd8fa9,0xbda35f,0x96baca,0xccab74,0xd9c9a9];
function item(id){const p=group();mesh(p,[ring,sphere,tube][id%3],tools[id],0,0,0,.105,.13,.085);ball(p,brass,.025,.1,0,.04,.045,.035);return p}
const props=tools.map((_,i)=>item(i));props.forEach(o=>o.visible=false);
function slot(s,i){return new T.Vector3((s?-1:1)*(.84+i%4*.28),.77,s?-.47-Math.floor(i/4)*.25:.62+Math.floor(i/4)*.25)}
const slots=[[],[]],inventory=[[],[]];
for(let s=0;s<2;s++)for(let i=0;i<8;i++){const loc=slot(s,i);mesh(scene,tube,metal,loc.x,.73,loc.z,.119,.024,.119);slots[s].push(null)}
function dispose(o){if(!o)return;o.removeFromParent();o.traverse(m=>m.material?.dispose())}
export function racksChanged(stock){stock.forEach((ids,s)=>{inventory[s]=ids.slice();slots[s].forEach((o,i)=>{if(o?.userData.id===ids[i])return;dispose(o);slots[s][i]=null;if(ids[i]!==undefined){const p=item(ids[i]);p.position.copy(slot(s,i));p.userData.id=ids[i];slots[s][i]=p}})})}
const arm=group(),joint=ball(arm,brass,-1.98,1.25,0,.11,.11,.11),link=mesh(arm,tube,metal,0,0,0,.065,1,.065);
function armTo(point){const delta=point.clone().sub(joint.position);link.position.copy(joint.position).addScaledVector(delta,.5);link.scale.y=delta.length();link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())}
armTo(new T.Vector3(-1.85,.83,.15));
async function animate(ms,fn){const start=performance.now();await new Promise(done=>{function frame(now){const p=Math.min(1,(now-start)/ms);fn(p);if(p<1)requestAnimationFrame(frame);else done()}requestAnimationFrame(frame)})}
export async function deliver(s,i,id,ms){const p=item(id),a=new T.Vector3(-1.85,.83,.15),b=slot(s,i);await animate(ms,t=>{p.position.lerpVectors(a,b,t);p.position.y+=.34*Math.sin(t*Math.PI);armTo(p.position)});dispose(p);armTo(a)}
export function pose(actor=0,t=0,target=1,id=-1,stroke=0){
 const s=actor?-1:1, dock=id<0?new T.Vector3(0,.83,.13):slot(actor,Math.max(0,inventory[actor].indexOf(id)));
 const lift=Math.max(0,(t-.45)/.55),p=dock.clone().lerp(new T.Vector3(.2*s,1.24,.55*s),lift);p.y+=stroke*.13;
 device.position.copy(id<0?p:new T.Vector3(0,.83,.13));device.rotation.y=id<0?Math.PI*(1-target)*lift:0;
 props.forEach((obj,i)=>{obj.visible=i===id;if(obj.visible){obj.position.copy(p);obj.rotation.z=stroke*(1+i*.28)}});
 hands.forEach((h,i)=>{const sign=i?-1:1;h.position.set(sign*.85,.84,sign*1.16);if(i===actor)h.position.lerp(p.clone().add(new T.Vector3(sign*.13,-.02,0)),Math.min(1,t/.45))})
}
const screen=document.createElement('canvas');screen.width=384;screen.height=152;
const tex=new T.CanvasTexture(screen);tex.colorSpace=T.SRGBColorSpace;
const monitor=new T.Mesh(new T.PlaneGeometry(.91,.36),new T.MeshBasicMaterial({map:tex}));monitor.position.set(1.36,.94,-.39);monitor.rotation.x=-.45;scene.add(monitor);
export function setVitals(name,hp,n){const g=screen.getContext('2d');g.fillStyle='#182b29';g.fillRect(0,0,384,152);g.font='bold 37px sans-serif';[name,'审判官'].forEach((v,i)=>{g.fillStyle=i?'#efb09b':'#a1e5c7';g.fillText(v,12,55+i*67,230);g.fillText(hp[i]+'/'+(i?n:(window.hubPersonal?.durability ?? n)),265,55+i*67)});tex.needsUpdate=true}
export function wear(v){dealer.children[1].material.color.setHex(bone).multiplyScalar(1-v*.24)}
export async function collapseDealer(ms){await animate(ms,p=>{dealer.rotation.z=1.18*p*p;dealer.position.y=.85-.48*p})}
export function seatDealer(){dealer.rotation.z=0;dealer.position.y=.85}
let zoom=0,shock=0,pan=0;
export async function impact(ms){await animate(ms,t=>{shock=Math.exp(-6*t)*Math.sin(21*t)});shock=0}
export async function loadChips(bag,speed,click){
 const list=[...bag].sort().map((c,i)=>{const o=mesh(scene,tube,colors[c],-.99+i*.145,.84,.42,.061,.19,.061);return o});
 await animate(900/speed,p=>zoom=p);
 for(const chip of list){const a=chip.position.clone();await animate(260/speed,t=>{chip.position.lerpVectors(a,new T.Vector3(0,.85,.12),t);chip.position.y+=.32*Math.sin(Math.PI*t);chip.rotation.x=t*1.3});dispose(chip);click()}
 await animate(300/speed,p=>zoom=1-p)
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}
addEventListener('resize',resize);addEventListener('pointermove',e=>pan=(e.clientX/innerWidth-.5)*.19);
pose();resize();renderer.setAnimationLoop(now=>{const d=Math.max(1,1.5/camera.aspect);camera.position.set(pan+shock*.055,2.16+.008*Math.sin(now*.0018)+shock*.085,3.52*d-zoom*.62);camera.lookAt(0,1.21-zoom*.28,-.15);camera.rotateZ(shock*.034);renderer.render(scene,camera)});
