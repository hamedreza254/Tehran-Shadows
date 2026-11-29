import * as THREE from 'three';
const mat=(c,r=.78,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function part(parent,geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
export function createPlayer(){
 const root=new THREE.Group();root.name='Roya';const skin=mat('#c18c68'),jacket=mat('#38484a'),pants=mat('#292f30'),shoe=mat('#191d1d'),hair=mat('#292421');
 part(root,new THREE.CylinderGeometry(.24,.29,.77,10),jacket,0,1.18,0);part(root,new THREE.SphereGeometry(.29,12,10),jacket,0,1.53,0);
 part(root,new THREE.SphereGeometry(.2,14,12),skin,0,1.91,0);part(root,new THREE.SphereGeometry(.205,12,8,0,Math.PI*2,0,Math.PI*.56),hair,0,2.03,0);
 const scarf=part(root,new THREE.BoxGeometry(.49,.16,.33),mat('#bd7654'),0,1.68,.015);scarf.rotation.x=-.08;
 const arms=[];for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.34,1.42,0);root.add(arm);part(arm,new THREE.CapsuleGeometry(.09,.48,4,7),jacket,0,-.27,0);part(arm,new THREE.SphereGeometry(.09,8,8),skin,0,-.58,.01);arms.push(arm)}
 const legs=[];for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.14,.86,0);root.add(leg);part(leg,new THREE.CapsuleGeometry(.115,.48,4,8),pants,0,-.27,0);part(leg,new THREE.BoxGeometry(.22,.13,.38),shoe,0,-.58,.08);legs.push(leg)}
 root.userData.legs=legs;root.userData.arms=arms;root.position.set(0,0,8);return root;
}
export class PlayerController{
 constructor(mesh,world){this.mesh=mesh;this.world=world;this.velocity=new THREE.Vector3();this.vertical=0;this.grounded=true;this.walkTime=0;this.radius=.43;}
 collides(x,z){return this.world.colliders.some(b=>Math.abs(x-b.x)<b.w/2+this.radius&&Math.abs(z-b.z)<b.d/2+this.radius)}
 update(dt,input,cameraYaw){const m=this.mesh;if(!m.visible)return;const ix=(input.down('KeyD')?1:0)-(input.down('KeyA')?1:0),iz=(input.down('KeyW')?1:0)-(input.down('KeyS')?1:0);const moving=ix||iz;let dx=0,dz=0;const sprint=input.down('ShiftLeft')||input.down('ShiftRight');const speed=sprint?7.5:4.5;
  if(moving){const l=Math.hypot(ix,iz),sx=ix/l,sz=iz/l;dx=(sx*Math.cos(cameraYaw)+sz*Math.sin(cameraYaw))*speed*dt;dz=(sz*Math.cos(cameraYaw)-sx*Math.sin(cameraYaw))*speed*dt;this.velocity.x=dx/Math.max(dt,.001);this.velocity.z=dz/Math.max(dt,.001);m.rotation.y=Math.atan2(dx,dz);}
  else {this.velocity.x*=Math.pow(.001,dt);this.velocity.z*=Math.pow(.001,dt);}
  const px=m.position.x,pz=m.position.z;if(!this.collides(px+dx,pz))m.position.x+=dx;if(!this.collides(m.position.x,pz+dz))m.position.z+=dz;
  if(input.down('Space')&&this.grounded){this.vertical=7.2;this.grounded=false;}this.vertical-=19*dt;m.position.y+=this.vertical*dt;if(m.position.y<=0){m.position.y=0;this.vertical=0;this.grounded=true;}
  this.walkTime+=dt*(sprint?12:8);const swing=moving?Math.sin(this.walkTime)*.62:0;for(let i=0;i<m.userData.legs.length;i++)m.userData.legs[i].rotation.x=(i?1:-1)*swing;for(let i=0;i<m.userData.arms.length;i++)m.userData.arms[i].rotation.x=(i?-1:1)*swing*.7;
 }
}
