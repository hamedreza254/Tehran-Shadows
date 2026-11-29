import * as THREE from 'three';

const materialCache=new Map();
const boxGeometryCache=new Map();
const cylinderWheel=new THREE.CylinderGeometry(.38,.38,.22,16);
const hubGeometry=new THREE.CylinderGeometry(.19,.19,.235,12);
function mat(color,roughness=.72,metalness=0,emissive=null){const key=[color,roughness,metalness,emissive||''].join('|');if(!materialCache.has(key))materialCache.set(key,new THREE.MeshStandardMaterial({color,roughness,metalness,...(emissive?{emissive:new THREE.Color(emissive)}:{})}));return materialCache.get(key)}
const variants={
  'Peykan':{width:2.05,length:4.35,cabinWidth:1.83,cabinLength:2.25,color:'#c6c0ad',roof:1.83},
  'Pride':{width:1.78,length:3.72,cabinWidth:1.62,cabinLength:2.08,color:'#e1e1d7',roof:1.5},
  'Peugeot 405':{width:1.84,length:4.55,cabinWidth:1.68,cabinLength:2.42,color:'#3f5962',roof:1.82},
  'Samand':{width:1.88,length:4.53,cabinWidth:1.72,cabinLength:2.42,color:'#d8d1bd',roof:1.82},
  'Peugeot Pars':{width:1.86,length:4.62,cabinWidth:1.7,cabinLength:2.45,color:'#772d2c',roof:1.84},
  'Tiba':{width:1.78,length:4.1,cabinWidth:1.64,cabinLength:2.2,color:'#a8b8bc',roof:1.63}
};
function box(parent,w,h,d,material,x,y,z,shadow=true){const key=`${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`;let geometry=boxGeometryCache.get(key);if(!geometry){geometry=new THREE.BoxGeometry(w,h,d);boxGeometryCache.set(key,geometry)}const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh}

export function createSedan({model='Peykan',color=null}={}){
  const spec=variants[model]||variants.Peykan,w=spec.width,len=spec.length,half=len/2,wheelZ=len*.325;
  const root=new THREE.Group();root.name=`${model} sedan`;
  const paint=mat(color||spec.color,.34,.25),dark=mat('#202729',.48),glass=mat('#53656a',.18,.25),chrome=mat('#aeb3aa',.24,.8),tire=mat('#171a19',.92),headlamp=mat('#f5d9a1',.35,.05,'#b7833d'),tailLamp=mat('#a52f25',.34,.05,'#58130e');
  box(root,w,.62,len,paint,0,.74,0);box(root,w*.89,.57,spec.cabinLength,paint,0,1.22,-.07);
  const glazing=box(root,w*.84,.47,spec.cabinLength*.92,glass,0,1.28,-.08);glazing.rotation.x=-.04;
  box(root,w*.93,.1,.13,paint,0,1.02,half*.45);box(root,w*.93,.1,.13,paint,0,1.02,-half*.48);
  box(root,w+.07,.13,.12,chrome,0,.48,half+.04);box(root,w+.07,.13,.12,chrome,0,.48,-half-.04);
  const lampW=w*.32;box(root,lampW,.17,.04,headlamp,-w*.3,.79,half+.04);box(root,lampW,.17,.04,headlamp,w*.3,.79,half+.04);box(root,lampW*.75,.2,.04,tailLamp,-w*.31,.78,-half-.04);box(root,lampW*.75,.2,.04,tailLamp,w*.31,.78,-half-.04);
  box(root,w*.42,.25,.045,dark,0,.72,half+.08);for(let i=-2;i<=2;i++)box(root,.035,.2,.02,chrome,i*.14,.72,half+.11);
  const wheels=[];for(const x of [-w*.51,w*.51])for(const z of [-wheelZ,wheelZ]){const wheel=new THREE.Mesh(cylinderWheel,tire);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.39,z);wheel.castShadow=true;root.add(wheel);const hub=new THREE.Mesh(hubGeometry,chrome);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);root.add(hub);wheels.push(wheel)}
  for(const x of [-w*.48,w*.48]){box(root,.16,.12,.19,paint,x,1.14,len*.18);box(root,.025,.018,len*.28,dark,x,1.01,0);box(root,.08,.035,.035,chrome,x*1.02,1.06,len*.08)}
  box(root,.55,.13,.025,mat('#dfd7bf'),0,.53,half+.055);const plateText=makePlateTexture();const plate=new THREE.Mesh(new THREE.PlaneGeometry(.48,.085),new THREE.MeshBasicMaterial({map:plateText,transparent:true}));plate.position.set(0,.53,half+.073);root.add(plate);
  root.userData.wheels=wheels;root.userData.speed=0;root.userData.model=model;root.userData.width=w;root.userData.length=len;root.userData.halfWidth=w*.53;root.userData.halfLength=len*.53;root.userData.steering=0;root.position.set(4,0,5);return root;
}
let plateTexture=null;
function makePlateTexture(){if(plateTexture)return plateTexture;const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#e8e1cd';ctx.fillRect(0,0,256,64);ctx.fillStyle='#1c2828';ctx.font='bold 34px Arial';ctx.textAlign='center';ctx.fillText('ایران  ۴۵',128,43);plateTexture=new THREE.CanvasTexture(c);return plateTexture}
export const IRANIAN_VEHICLE_MODELS=Object.keys(variants);

export function canEnterVehicle(actorPosition,vehiclePosition,radius=3.35){const dx=actorPosition.x-vehiclePosition.x,dz=actorPosition.z-vehiclePosition.z;return dx*dx+dz*dz<=radius*radius}
export function findVehicleExit(vehicle,isBlocked,offset=2){const yaw=vehicle.rotation.y,c=Math.cos(yaw)*offset,s=Math.sin(yaw)*offset;for(const side of [1,-1]){const x=vehicle.position.x-side*c,z=vehicle.position.z+side*s;if(!isBlocked(x,z))return{x,z}}return null}
