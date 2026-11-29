import * as THREE from 'three';
import {createSedan} from './vehicle.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrapAngle=a=>((a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
const rightOf=d=>({x:d.z,z:-d.x});
function unit(a,b){const x=b[0]-a[0],z=b[1]-a[1],n=Math.hypot(x,z)||1;return{x:x/n,z:z/n}}
function cubic(a,b,c,d,t){const s=1-t;return[s*s*s*a[0]+3*s*s*t*b[0]+3*s*t*t*c[0]+t*t*t*d[0],s*s*s*a[1]+3*s*s*t*b[1]+3*s*t*t*c[1]+t*t*t*d[1]]}
function makeLoop(x0,x1,z0,z1,lane,counterClockwise){
 const nodes=counterClockwise?[[x0,z0],[x0,z1],[x1,z1],[x1,z0]]:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
 const radius=5.5,points=[],corners=[];
 for(let i=0;i<nodes.length;i++){
  const node=nodes[i],prev=nodes[(i+nodes.length-1)%nodes.length],next=nodes[(i+1)%nodes.length],incoming=unit(prev,node),outgoing=unit(node,next),rin=rightOf(incoming),rout=rightOf(outgoing);
  const entry=[node[0]-incoming.x*radius+rin.x*lane,node[1]-incoming.z*radius+rin.z*lane];
  const exit=[node[0]+outgoing.x*radius+rout.x*lane,node[1]+outgoing.z*radius+rout.z*lane];
  const c1=[entry[0]+incoming.x*radius*.58,entry[1]+incoming.z*radius*.58],c2=[exit[0]-outgoing.x*radius*.58,exit[1]-outgoing.z*radius*.58];
  if(points.length===0)points.push({x:entry[0],z:entry[1]});
  const curveSteps=8;for(let s=1;s<=curveSteps;s++){const p=cubic(entry,c1,c2,exit,s/curveSteps);points.push({x:p[0],z:p[1]})}
  const nextNode=nodes[(i+1)%nodes.length],nextPrev=nodes[i],nextIncoming=unit(nextPrev,nextNode),nextRight=rightOf(nextIncoming);
  const target=[nextNode[0]-nextIncoming.x*radius+nextRight.x*lane,nextNode[1]-nextIncoming.z*radius+nextRight.z*lane];
  const distance=Math.hypot(target[0]-exit[0],target[1]-exit[1]),steps=Math.max(1,Math.ceil(distance/5));
  for(let s=1;s<=steps;s++){const t=s/steps;points.push({x:exit[0]+(target[0]-exit[0])*t,z:exit[1]+(target[1]-exit[1])*t})}
  if(node[1]===0)corners.push({x:node[0],z:node[1],incoming,axis:Math.abs(incoming.x)>.5?'ew':'ns'});
 }
 if(points.length>1&&Math.hypot(points.at(-1).x-points[0].x,points.at(-1).z-points[0].z)<.01)points.pop();
 return{points,corners};
}

const casingMat=new THREE.MeshStandardMaterial({color:'#222c2c',roughness:.4,metalness:.35});
const poleMat=new THREE.MeshStandardMaterial({color:'#47504e',roughness:.55,metalness:.5});
const lensOff={red:new THREE.MeshStandardMaterial({color:'#351918',emissive:'#100605',emissiveIntensity:.5}),yellow:new THREE.MeshStandardMaterial({color:'#3b2c12',emissive:'#100b02',emissiveIntensity:.4}),green:new THREE.MeshStandardMaterial({color:'#183321',emissive:'#06150a',emissiveIntensity:.45})};
const lensOn={red:new THREE.MeshStandardMaterial({color:'#ff4d40',emissive:'#d92016',emissiveIntensity:2}),yellow:new THREE.MeshStandardMaterial({color:'#ffd15d',emissive:'#e8a51b',emissiveIntensity:2}),green:new THREE.MeshStandardMaterial({color:'#54e878',emissive:'#12c445',emissiveIntensity:2})};
const poleGeo=new THREE.CylinderGeometry(.09,.12,4.2,8),boxGeo=new THREE.BoxGeometry(.44,1.05,.38),lensGeo=new THREE.SphereGeometry(.135,10,8);

export class TrafficSystem{
 constructor(scene,world,{count=6}={}){
  this.scene=scene;this.world=world;this.clock=0;this.cycleLength=24;this.vehicles=[];this.signalLenses=[];this.lastSignalState='';this.buildSignals();
  const routes=[makeLoop(-51,0,-51,0,2.1,false),makeLoop(-51,0,-51,0,2.1,true),makeLoop(0,51,0,51,2.1,false),makeLoop(0,51,0,51,2.1,true)];
  const models=['Pride','Peugeot 405','Samand','Peykan','Peugeot Pars','Tiba'];
  for(let i=0;i<count;i++){
   const route=routes[i%routes.length],ordinal=Math.floor(i/routes.length),preferred=Math.floor(route.points.length*((ordinal+.38)/3));let index=preferred;
   for(let tries=0;tries<route.points.length;tries++){const p=route.points[index];const nearPlayer=Math.hypot(p.x-4,p.z-5)<12;const nearStart=this.vehicles.some(v=>Math.hypot(p.x-v.mesh.position.x,p.z-v.mesh.position.z)<10);if(!nearPlayer&&!nearStart)break;index=(index+Math.max(1,Math.floor(route.points.length/9)))%route.points.length;}
   const model=models[i%models.length],mesh=createSedan({model});const point=route.points[index],prev=route.points[(index-1+route.points.length)%route.points.length],next=route.points[(index+1)%route.points.length];mesh.position.set(point.x,0,point.z);mesh.rotation.y=Math.atan2(next.x-prev.x,next.z-prev.z);mesh.userData.speed=0;for(const wheel of mesh.userData.wheels)wheel.castShadow=false;scene.add(mesh);
   this.vehicles.push({mesh,route,index,speed:0,maxSpeed:5.6+(i%3)*1.1,accel:2.2+(i%2)*.35,brake:4.8,turnRate:1.25+(i%2)*.12,clearingCorner:null});
  }
  this.parkedVehicles=[];for(const [model,color,x,z,yaw]of [['Peykan','#b9b09b',-64,4,0],['Pride','#c6c1b2',64,-4,0],['Samand','#596970',64,4,0]]){const parked=createSedan({model,color});parked.position.set(x,0,z);parked.rotation.y=yaw;parked.userData.isParked=true;for(const wheel of parked.userData.wheels)wheel.castShadow=false;scene.add(parked);this.parkedVehicles.push(parked)}
 }
 buildSignals(){
  for(const [cx,cz] of [[-51,0],[0,0],[51,0]])for(const [x,z,axis] of [[-7.4,-7.4,'ns'],[7.4,-7.4,'ew'],[7.4,7.4,'ns'],[-7.4,7.4,'ew']]){
   const group=new THREE.Group();group.position.set(cx+x,0,cz+z);this.scene.add(group);const pole=new THREE.Mesh(poleGeo,poleMat);pole.position.y=2.1;pole.castShadow=true;group.add(pole);const head=new THREE.Mesh(boxGeo,casingMat);head.position.set(x<0?.3:-.3,4.05,0);group.add(head);
   const lens=[];for(const [i,color] of ['red','yellow','green'].entries()){const bulb=new THREE.Mesh(lensGeo,lensOff[color]);bulb.position.set(head.position.x,4.38-i*.32,.205);group.add(bulb);lens.push({mesh:bulb,color,axis})}this.signalLenses.push(...lens);
  }
 }
 signalState(axis){const t=((this.clock%this.cycleLength)+this.cycleLength)%this.cycleLength;if(t<8)return axis==='ns'?'green':'red';if(t<10)return axis==='ns'?'yellow':'red';if(t<11)return'red';if(t<19)return axis==='ew'?'green':'red';if(t<21)return axis==='ew'?'yellow':'red';return'red'}
 update(dt,obstacles=[]){
  this.clock+=dt;const nsState=this.signalState('ns'),ewState=this.signalState('ew');if(nsState!==this.lastNS||ewState!==this.lastEW){for(const lens of this.signalLenses){const state=lens.axis==='ns'?nsState:ewState;lens.mesh.material=lens.color===state?lensOn[lens.color]:lensOff[lens.color]}this.lastNS=nsState;this.lastEW=ewState}
  const agents=this.vehicles;
  for(let i=0;i<agents.length;i++){
   const agent=agents[i],car=agent.mesh,points=agent.route.points;let target=points[(agent.index+1)%points.length];let dx=target.x-car.position.x,dz=target.z-car.position.z;if(dx*dx+dz*dz<9){agent.index=(agent.index+1)%points.length;target=points[(agent.index+1)%points.length];dx=target.x-car.position.x;dz=target.z-car.position.z;}
   const desiredYaw=Math.atan2(dx,dz),yawDiff=wrapAngle(desiredYaw-car.rotation.y);car.rotation.y+=clamp(yawDiff,-agent.turnRate*dt,agent.turnRate*dt);
   let targetSpeed=agent.maxSpeed;
   let cornerAhead=null,cornerAlong=Infinity,cornerLateral=0;for(const corner of agent.route.corners){const tx=corner.x-car.position.x,tz=corner.z-car.position.z,along=tx*corner.incoming.x+tz*corner.incoming.z,lateral=Math.abs(tx*corner.incoming.z-tz*corner.incoming.x),heading=Math.sin(car.rotation.y)*corner.incoming.x+Math.cos(car.rotation.y)*corner.incoming.z;if(along>0&&along<16&&lateral<8&&heading>.45&&along<cornerAlong){cornerAhead=corner;cornerAlong=along;cornerLateral=lateral}}
   if(agent.clearingCorner){const c=agent.clearingCorner,tx=c.x-car.position.x,tz=c.z-car.position.z,clearAlong=tx*c.incoming.x+tz*c.incoming.z,clearLateral=Math.abs(tx*c.incoming.z-tz*c.incoming.x);if(clearAlong<-7||clearLateral>9)agent.clearingCorner=null}
   if(cornerAhead){const signal=cornerAhead.axis==='ns'?nsState:ewState,distanceToLine=cornerAlong-8;if((signal==='green'||(signal==='yellow'&&distanceToLine<4))&&cornerAlong<5)agent.clearingCorner=cornerAhead;if(agent.clearingCorner!==cornerAhead&&(signal==='red'||(signal==='yellow'&&distanceToLine>4)))targetSpeed=Math.min(targetSpeed,Math.sqrt(Math.max(0,2*agent.brake*distanceToLine)));}
   const fx=Math.sin(car.rotation.y),fz=Math.cos(car.rotation.y),rx=fz,rz=-fx;
   for(let j=0;j<agents.length;j++){if(i===j)continue;const other=agents[j].mesh,ox=other.position.x-car.position.x,oz=other.position.z-car.position.z,ahead=ox*fx+oz*fz,side=Math.abs(ox*rx+oz*rz),otherHeading=Math.sin(other.rotation.y)*fx+Math.cos(other.rotation.y)*fz;if(otherHeading>.5&&ahead>0&&side<2.55&&ahead<12)targetSpeed=Math.min(targetSpeed,Math.sqrt(Math.max(0,2*agent.brake*(ahead-4.8))));if(otherHeading>.5&&ahead>0&&ahead<4.8&&side<2.45)targetSpeed=0;}
   for(const obstacle of obstacles){if(!obstacle||obstacle===car||obstacle.visible===false)continue;const ox=obstacle.position.x-car.position.x,oz=obstacle.position.z-car.position.z,ahead=ox*fx+oz*fz,side=Math.abs(ox*rx+oz*rz),otherYaw=obstacle.rotation?.y||0,parallel=Math.abs(fx*Math.sin(otherYaw)+fz*Math.cos(otherYaw))>.5,halfLen=obstacle.userData?.halfLength||2.3,halfWidth=obstacle.userData?.halfWidth||1.1,obstacleSide=parallel?halfWidth:halfLen;if(ahead>-1&&ahead<halfLen+5&&side<obstacleSide+agent.mesh.userData.halfWidth+.3)targetSpeed=Math.min(targetSpeed,Math.sqrt(Math.max(0,2*agent.brake*(ahead-halfLen-1))));}
   const forwardSpeed=agent.speed;agent.speed+=clamp(targetSpeed-agent.speed,-agent.brake*dt,agent.accel*dt);const nx=car.position.x+Math.sin(car.rotation.y)*agent.speed*dt,nz=car.position.z+Math.cos(car.rotation.y)*agent.speed*dt;let blocked=Math.abs(nx)>103||Math.abs(nz)>103;
   const hx=car.userData.halfWidth*Math.abs(Math.cos(car.rotation.y))+car.userData.halfLength*Math.abs(Math.sin(car.rotation.y)),hz=car.userData.halfWidth*Math.abs(Math.sin(car.rotation.y))+car.userData.halfLength*Math.abs(Math.cos(car.rotation.y));
   for(const b of this.world.colliders){if(Math.abs(nx-b.x)<b.w/2+hx*.82&&Math.abs(nz-b.z)<b.d/2+hz*.82){blocked=true;break}}
   if(!blocked){car.position.x=nx;car.position.z=nz}else agent.speed=Math.max(0,forwardSpeed-agent.brake*dt);
   car.userData.speed=agent.speed;for(const wheel of car.userData.wheels)wheel.rotation.x-=agent.speed*dt*1.8;
  }
 }
}

export {makeLoop};
