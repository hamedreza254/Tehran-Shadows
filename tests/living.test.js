import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildWorld} from '../src/world.js';
import {TrafficSystem} from '../src/traffic.js';
import {PedestrianSystem} from '../src/pedestrians.js';
import {DayNightCycle} from '../src/environment.js';
import {ShopSystem} from '../src/shops.js';
import {canEnterVehicle,findVehicleExit} from '../src/vehicle.js';

const context={fillRect(){},fillText(){}};
globalThis.document={createElement(){return {width:512,height:128,getContext(){return context}}}};
const scene=new THREE.Scene(),world=buildWorld(scene);

class Element {
 constructor(){this.textContent='';this.dataset={};this.disabled=false;this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};this.listeners={};}
 addEventListener(name,fn){this.listeners[name]=fn}
 querySelector(selector){if(!this.children)this.children={'offer-name':new Element(),'offer-price':new Element()};return this.children[selector.slice(1)]}
}
function shopUI(){return {screen:new Element(),name:new Element(),category:new Element(),balance:new Element(),status:new Element(),close:new Element(),offers:[new Element(),new Element(),new Element()]}}

test('the updated world keeps roads, building collisions, selected Persian shops and night-light fixtures',()=>{
 assert.deepEqual(world.roads,[-51,0,51]);
 assert.ok(world.colliders.length>40);
 assert.equal(world.interactiveShops.length,4);
 assert.ok(world.interactiveShops.some(s=>s.name==='نانوایی نرگس'));
 assert.equal(world.streetPointLights.length,6);
 assert.ok(world.pedestrianObstacles.length>20);
});

test('six varied traffic cars drive, keep spacing, and obey signal phases',()=>{
 const traffic=new TrafficSystem(new THREE.Scene(),world,{count:6});
 assert.equal(traffic.vehicles.length,6);assert.equal(traffic.parkedVehicles.length,3);assert.equal(traffic.signalLenses.length,36);
 assert.equal(new Set(traffic.vehicles.map(a=>a.mesh.userData.model)).size,6);
 assert.equal(traffic.signalState('ns'),'green');assert.equal(traffic.signalState('ew'),'red');
 const start=traffic.vehicles.map(a=>a.mesh.position.clone());for(let i=0;i<600;i++)traffic.update(.05,traffic.parkedVehicles);
 for(let i=0;i<traffic.vehicles.length;i++){const agent=traffic.vehicles[i],p=agent.mesh.position;assert.ok(Math.hypot(p.x-start[i].x,p.z-start[i].z)>10,'traffic agent should have followed its route');assert.ok(Number.isFinite(agent.speed));const hx=agent.mesh.userData.halfWidth*Math.abs(Math.cos(agent.mesh.rotation.y))+agent.mesh.userData.halfLength*Math.abs(Math.sin(agent.mesh.rotation.y)),hz=agent.mesh.userData.halfWidth*Math.abs(Math.sin(agent.mesh.rotation.y))+agent.mesh.userData.halfLength*Math.abs(Math.cos(agent.mesh.rotation.y));for(const b of world.colliders)assert.ok(!(Math.abs(p.x-b.x)<b.w/2+hx*.82&&Math.abs(p.z-b.z)<b.d/2+hz*.82),'traffic entered a building collider')}
 let minGap=Infinity;for(let i=0;i<traffic.vehicles.length;i++)for(let j=i+1;j<traffic.vehicles.length;j++){const a=traffic.vehicles[i].mesh.position,b=traffic.vehicles[j].mesh.position;minGap=Math.min(minGap,Math.hypot(a.x-b.x,a.z-b.z))}assert.ok(minGap>4,'traffic cars should not overlap');
 const one=new TrafficSystem(new THREE.Scene(),{colliders:[]},{count:1}),agent=one.vehicles[0];agent.route.corners=[{x:0,z:0,incoming:{x:0,z:1},axis:'ns'}];agent.route.points=[{x:0,z:-15},{x:0,z:-10},{x:0,z:-6},{x:0,z:0},{x:0,z:10}];agent.index=1;agent.mesh.position.set(0,0,-10);agent.mesh.rotation.y=0;agent.speed=5.5;one.clock=11;for(let i=0;i<60;i++)one.update(.05,[]);assert.ok(agent.mesh.position.z<-6,'red light should hold the approaching vehicle');assert.equal(agent.speed,0);const stopped=agent.mesh.position.z;one.clock=0;for(let i=0;i<30;i++)one.update(.05,[]);assert.ok(agent.mesh.position.z>stopped,'green light should release the vehicle');
});

test('twelve pedestrians walk at varied speeds and stay outside building footprints',()=>{
 const pedestrians=new PedestrianSystem(new THREE.Scene(),world,{count:12});assert.equal(pedestrians.agents.length,12);assert.ok(new Set(pedestrians.agents.map(a=>a.speed.toFixed(2))).size>8);
 const start=pedestrians.agents.map(a=>a.root.position.clone());for(let i=0;i<100;i++)pedestrians.update(.05,world.pedestrianObstacles);
 let moving=0;for(let i=0;i<pedestrians.agents.length;i++){const p=pedestrians.agents[i].root.position;if(Math.hypot(p.x-start[i].x,p.z-start[i].z)>2)moving++;for(const b of world.colliders)assert.ok(!(Math.abs(p.x-b.x)<b.w/2+.36&&Math.abs(p.z-b.z)<b.d/2+.36),'pedestrian entered a building footprint')}
 assert.ok(moving>=9,'ordinary pedestrians should make visible progress');
});

test('day/night transition changes sky, lighting, windows and street lamps over time',()=>{
 const renderer={toneMappingExposure:1.12},cycle=new DayNightCycle(scene,world,renderer,{cycleSeconds:120});const night=cycle.update(60);assert.ok(night.night>.98);assert.ok(world.sun.intensity<.2);assert.ok(world.streetPointLights.every(l=>l.intensity>1));assert.ok(world.windowGlowMat.emissiveIntensity>1);const day=cycle.update(60);assert.ok(day.day>.98);assert.ok(world.sun.intensity>2.8);assert.ok(world.streetPointLights.every(l=>l.intensity===0));
});

test('the existing Peykan interaction range and safe exit spots remain functional',()=>{
 const car={position:new THREE.Vector3(4,0,5),rotation:{y:0}};assert.equal(canEnterVehicle({x:2,z:5},car.position),true);assert.equal(canEnterVehicle({x:0,z:8},car.position),false);const exit=findVehicleExit(car,x=>x<3);assert.deepEqual(exit,{x:6,z:5});assert.equal(findVehicleExit(car,()=>true),null);
});

test('selected shop interactions open, sell goods, update the wallet, and close',()=>{
 const ui=shopUI(),shop=new ShopSystem(world.interactiveShops,ui),bakery=world.interactiveShops.find(s=>s.kind==='bakery');assert.equal(shop.nearest({x:bakery.x,z:bakery.z}),bakery);assert.equal(shop.openAt(bakery),true);assert.equal(shop.open,true);assert.equal(shop.purchase(0),true);assert.equal(shop.inventory.length,1);assert.equal(shop.balance,455000);shop.close();assert.equal(shop.open,false);assert.ok(ui.screen.classes.has('hidden'));
});
