import * as THREE from 'three';
const palette=['#78604d','#405a5c','#74504d','#686c54','#484c56','#8a6d54','#39474a','#9a765a'];
const coatMats=palette.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.88}));
const skinMat=new THREE.MeshStandardMaterial({color:'#b98564',roughness:.9}),trouserMat=new THREE.MeshStandardMaterial({color:'#303536',roughness:.94}),hairMats=['#302924','#4a3b31','#202324'].map(color=>new THREE.MeshStandardMaterial({color,roughness:1})),scarfMats=['#a65c4e','#8b795b','#65766e','#765c76'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.88}));
const torsoGeo=new THREE.CapsuleGeometry(.23,.58,4,7),headGeo=new THREE.SphereGeometry(.17,10,8),hairGeo=new THREE.SphereGeometry(.18,10,7,0,Math.PI*2,0,Math.PI*.55),armGeo=new THREE.CapsuleGeometry(.065,.4,3,6),legGeo=new THREE.CapsuleGeometry(.075,.4,3,6),shoeGeo=new THREE.BoxGeometry(.16,.1,.27),scarfGeo=new THREE.BoxGeometry(.43,.12,.31);
function seeded(i){return()=>{i=(i*1664525+1013904223)>>>0;return i/4294967296}}
function makeRouteDefs(){const r=[];for(const road of [-51,0,51])for(const side of [-1,1])r.push({axis:'z',fixed:road+side*7.65,min:-86,max:86});for(const road of [-51,0,51])for(const side of [-1,1])r.push({axis:'x',fixed:road+side*7.65,min:-86,max:86});return r}
function makeAgent(scene,index,route,progress,speed){
 const root=new THREE.Group();root.name=`Mehrabad pedestrian ${index+1}`;const body=new THREE.Mesh(torsoGeo,coatMats[index%coatMats.length]);body.position.y=1.05;body.castShadow=index%3===0;root.add(body);const head=new THREE.Mesh(headGeo,skinMat);head.position.y=1.62;head.castShadow=index%3===0;root.add(head);const hair=new THREE.Mesh(hairGeo,hairMats[index%hairMats.length]);hair.position.y=1.7;root.add(hair);if(index%3!==1){const scarf=new THREE.Mesh(scarfGeo,scarfMats[index%scarfMats.length]);scarf.position.set(0,1.45,.01);root.add(scarf)}
 const legs=[],arms=[];for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.13,.61,0);const legMesh=new THREE.Mesh(legGeo,trouserMat);legMesh.position.y=-.2;leg.add(legMesh);const shoe=new THREE.Mesh(shoeGeo,hairMats[index%hairMats.length]);shoe.position.set(0,-.4,.06);leg.add(shoe);root.add(leg);legs.push(leg);const arm=new THREE.Group();arm.position.set(side*.3,1.27,0);const armMesh=new THREE.Mesh(armGeo,coatMats[index%coatMats.length]);armMesh.position.y=-.23;arm.add(armMesh);root.add(arm);arms.push(arm)}
  scene.add(root);const agent={root,route,progress,direction:index%2?1:-1,speed,legs,arms,phase:index*.91,idle:0,stopAt:null,lastShopStop:Infinity,waitedCrossing:false};place(agent);return agent;
}
function place(a){if(a.route.axis==='x'){a.root.position.set(a.progress,0,a.route.fixed);a.root.rotation.y=a.direction>0?Math.PI/2:-Math.PI/2}else{a.root.position.set(a.route.fixed,0,a.progress);a.root.rotation.y=a.direction>0?0:Math.PI}}

export class PedestrianSystem{
 constructor(scene,world,{count=12}={}){this.scene=scene;this.world=world;this.agents=[];const defs=makeRouteDefs(),rand=seeded(729);for(let i=0;i<count;i++){const route=defs[i%defs.length],progress=-76+rand()*152,speed=.78+rand()*.65,agent=makeAgent(scene,i,route,progress,speed);if(i===1||i===7)agent.stopAt=route.axis==='x'?-17:17;this.agents.push(agent)}}
 update(dt,obstacles=[]){
  for(let i=0;i<this.agents.length;i++){
   const a=this.agents[i];if(a.idle>0){a.idle=Math.max(0,a.idle-dt);a.phase+=dt*1.5;animate(a,0);continue}
   const travel=a.direction*a.speed*dt,next=a.progress+travel,route=a.route;let blocked=next<route.min||next>route.max;
   if(!blocked){const x=route.axis==='x'?next:route.fixed,z=route.axis==='z'?next:route.fixed;for(const b of this.world.colliders){if(Math.abs(x-b.x)<b.w/2+.36&&Math.abs(z-b.z)<b.d/2+.36){blocked=true;break}}
    if(!blocked)for(const obstacle of obstacles){if(!obstacle||obstacle.visible===false)continue;const ox=(obstacle.position?.x??obstacle.x)-x,oz=(obstacle.position?.z??obstacle.z)-z;if(!Number.isFinite(ox)||!Number.isFinite(oz))continue;if(obstacle.radius){if(ox*ox+oz*oz<(obstacle.radius+.42)*(obstacle.radius+.42)){blocked=true;break}continue}const rad=obstacle.userData?.halfWidth||1.1,depth=obstacle.userData?.halfLength||2.3;if(ox*ox+oz*oz<(rad+.65)*(rad+.65)||Math.abs(ox)<rad+.6&&Math.abs(oz)<depth+.5){blocked=true;break}}
    if(!blocked)for(let j=0;j<this.agents.length;j++){if(i===j)continue;const other=this.agents[j].root.position,dx=other.x-x,dz=other.z-z;if(dx*dx+dz*dz<1.15*1.15){blocked=true;break}}
   }
   if(blocked){a.direction*=-1;a.idle=.45+(i%4)*.12;place(a);animate(a,0);continue}
   a.progress=next;place(a);a.phase+=dt*(5+a.speed*2);animate(a,Math.sin(a.phase)*.48);
   if(a.stopAt!==null&&Math.abs(a.progress-a.stopAt)<a.speed*dt+.05&&Math.abs(a.lastShopStop-a.stopAt)>1){a.lastShopStop=a.stopAt;a.idle=1.6+(i%3)*.55}
   if(Math.abs(a.progress)<2&&i%5===0&&!a.waitedCrossing){a.waitedCrossing=true;a.idle=.6}if(Math.abs(a.progress)>5)a.waitedCrossing=false
  }
 }
}
function animate(a,swing){a.legs[0].rotation.x=swing;a.legs[1].rotation.x=-swing;a.arms[0].rotation.x=-swing*.7;a.arms[1].rotation.x=swing*.7;a.root.position.y=swing===0?0:Math.abs(Math.sin(a.phase*2))*.025}
