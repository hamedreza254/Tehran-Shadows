import * as THREE from 'three';
const mat = (color, roughness=.72, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
export function createSedan() {
  const root = new THREE.Group(); root.name = 'Peykan-inspired sedan';
  const paint=mat('#c6c0ad',.34,.28), dark=mat('#202729',.48), glass=new THREE.MeshStandardMaterial({color:'#53656a',roughness:.18,metalness:.25}), chrome=mat('#aeb3aa',.24,.8), tire=mat('#171a19',.92), lamp=new THREE.MeshStandardMaterial({color:'#f5d9a1',emissive:'#b7833d',emissiveIntensity:.35});
  function box(parent,w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  box(root,2.05,.62,4.35,paint,0,.74,0); box(root,1.83,.58,2.25,paint,0,1.23,-.12);
  // Cabin glazing; angular, upright silhouette nods to a locally familiar classic sedan.
  const cabin=box(root,1.76,.48,2.12,glass,0,1.27,-.1); cabin.rotation.x=-.04;
  box(root,1.87,.1,.13,paint,0,1.03,.97); box(root,1.87,.1,.13,paint,0,1.03,-1.18);
  box(root,2.12,.13,.12,chrome,0,.48,2.18); box(root,2.12,.13,.12,chrome,0,.48,-2.18);
  box(root,.72,.17,.04,lamp,-.62,.79,2.2); box(root,.72,.17,.04,lamp,.62,.79,2.2);
  const red= new THREE.MeshStandardMaterial({color:'#a52f25',emissive:'#58130e',emissiveIntensity:.2});box(root,.55,.2,.04,red,-.68,.78,-2.2);box(root,.55,.2,.04,red,.68,.78,-2.2);
  // grille and bumpers
  box(root,.85,.25,.045,dark,0,.72,2.23); for(let i=-2;i<=2;i++)box(root,.035,.20,.02,chrome,i*.14,.72,2.26);
  const wheels=[];
  for(const x of [-1.04,1.04])for(const z of [-1.42,1.42]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.22,18),tire);w.rotation.z=Math.PI/2;w.position.set(x,.39,z);w.castShadow=true;root.add(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.235,12),chrome);hub.rotation.z=Math.PI/2;hub.position.copy(w.position);root.add(hub);wheels.push(w);}
  // Mirrors, door seams and handles
  for(const x of [-.98,.98]){const mirror=box(root,.16,.12,.19,paint,x,1.14,.8);mirror.rotation.y=x<0?-.2:.2;box(root,.025,.018,1.15,dark,x,1.01,-.05);box(root,.08,.035,.035,chrome,x*1.02,1.06,.35);}
  const plate=box(root,.55,.13,.025,mat('#dfd7bf'),0,.53,2.25);
  const plateText = makePlateTexture();const pm=new THREE.Mesh(new THREE.PlaneGeometry(.48,.085),new THREE.MeshBasicMaterial({map:plateText,transparent:true}));pm.position.set(0,.53,2.268);root.add(pm);
  root.userData.wheels=wheels;root.userData.speed=0;root.userData.steering=0;root.position.set(4,0,5);return root;
}
function makePlateTexture(){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#e8e1cd';x.fillRect(0,0,256,64);x.fillStyle='#1c2828';x.font='bold 34px Arial';x.textAlign='center';x.fillText('ایران  ۴۵',128,43);return new THREE.CanvasTexture(c)}
