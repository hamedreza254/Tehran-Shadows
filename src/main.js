import * as THREE from 'three';
import './style.css';
import {Input} from './input.js';
import {buildWorld} from './world.js';
import {createPlayer,PlayerController} from './player.js';
import {createSedan,canEnterVehicle,findVehicleExit} from './vehicle.js';
import {FollowCamera} from './camera.js';
import {MissionSystem} from './mission.js';
import {TrafficSystem} from './traffic.js';
import {PedestrianSystem} from './pedestrians.js';
import {DayNightCycle} from './environment.js';
import {ShopSystem} from './shops.js';

const canvas=document.querySelector('#game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500),world=buildWorld(scene),input=new Input(canvas);
const avatar=createPlayer();scene.add(avatar);const player=new PlayerController(avatar,world),car=createSedan();scene.add(car);
const followCamera=new FollowCamera(camera,input);followCamera.update(.016,avatar,car,false);
const ui={title:document.querySelector('#title-screen'),pause:document.querySelector('#pause-screen'),hud:document.querySelector('#hud'),interaction:document.querySelector('#interaction'),interactionText:document.querySelector('#interaction-text'),driving:document.querySelector('#driving-hud'),speed:document.querySelector('#speed-value'),toast:document.querySelector('#toast'),street:document.querySelector('#street-name'),missionTitle:document.querySelector('#mission-title'),missionObjective:document.querySelector('#mission-objective'),dialogue:document.querySelector('#dialogue'),dialogueName:document.querySelector('#dialogue-name'),dialogueFa:document.querySelector('#dialogue-fa'),dialogueEn:document.querySelector('#dialogue-en'),dialogueNext:document.querySelector('#dialogue-next'),dialogueNextText:document.querySelector('#dialogue-next-text')};
const shopUI={screen:document.querySelector('#shop-screen'),name:document.querySelector('#shop-name'),category:document.querySelector('#shop-category'),balance:document.querySelector('#shop-balance'),status:document.querySelector('#shop-status'),close:document.querySelector('#shop-close'),offers:[...document.querySelectorAll('.shop-offer')]};
let state='menu',inCar=false,last=performance.now(),toastTimer=0;
function toast(text){ui.toast.textContent=text;ui.toast.classList.add('visible');toastTimer=3.1}
const mission=new MissionSystem(scene,ui);mission.onToast=toast;
const traffic=new TrafficSystem(scene,world,{count:6}),pedestrians=new PedestrianSystem(scene,world,{count:12}),dayNight=new DayNightCycle(scene,world,renderer,{cycleSeconds:180});
const trafficVehicles=traffic.vehicles.map(agent=>agent.mesh),parkedVehicles=traffic.parkedVehicles,allVehicles=[...trafficVehicles,...parkedVehicles],trafficObstacles=[car,...parkedVehicles],pedestrianObstacles=[...world.pedestrianObstacles,car,...allVehicles,...mission.people.map(person=>person.root)];
const shops=new ShopSystem(world.interactiveShops,shopUI);shops.onClose=()=>{if(state==='playing')input.lock()};
function begin(){state='playing';ui.title.classList.add('hidden');ui.pause.classList.add('hidden');ui.hud.classList.remove('hidden');input.lock();toast('WALK TO THE SEDAN · EXPLORE MEHRABAD');last=performance.now()}
function pause(){if(state!=='playing')return;state='paused';ui.pause.classList.remove('hidden');input.unlock()}
function resume(){if(state!=='paused')return;state='playing';ui.pause.classList.add('hidden');input.lock();last=performance.now()}
function restart(){if(shops.open)shops.close();inCar=false;avatar.visible=true;avatar.position.set(0,0,8);avatar.rotation.set(0,0,0);player.vertical=0;player.velocity.set(0,0,0);car.position.set(4,0,5);car.rotation.set(0,0,0);car.userData.speed=0;mission.reset();followCamera.current=false;ui.driving.classList.add('hidden');state='playing';ui.pause.classList.add('hidden');ui.title.classList.add('hidden');ui.hud.classList.remove('hidden');input.lock();toast('EVENING IN MEHRABAD · YOUR STORY STARTS HERE');last=performance.now()}
document.querySelector('#start-button').addEventListener('click',begin);document.querySelector('#resume-button').addEventListener('click',resume);document.querySelector('#restart-button').addEventListener('click',restart);
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){if(state==='playing'){if(shops.open)shops.close();else pause()}else if(state==='paused')resume();return}
 if(state!=='playing'||e.repeat)return;
 if(shops.open){if(e.code==='KeyE')shops.close();else if(e.code==='Digit1')shops.purchase(0);else if(e.code==='Digit2')shops.purchase(1);else if(e.code==='Digit3')shops.purchase(2);return}
 if(mission.dialogue&&(e.code==='KeyF'||e.code==='Enter')){e.preventDefault();mission.advanceDialogue();return}
 if(e.code==='KeyF'){const pos=inCar?car.position:avatar.position;if(mission.nearby(pos))mission.interact()}
 if(e.code==='KeyE'&&!mission.dialogue){const pos=inCar?car.position:avatar.position,shop=shops.nearest(pos);if(shop){shops.openAt(shop);input.unlock()}else toggleVehicle()}
});
document.addEventListener('pointerlockchange',()=>{if(state==='playing'&&!shops.open&&document.pointerLockElement!==canvas)pause()});
canvas.addEventListener('click',()=>{if(state==='playing'&&!shops.open&&document.pointerLockElement!==canvas)input.lock()});
function playerPositionBlocked(x,z){if(player.collides(x,z))return true;for(const vehicle of allVehicles){const dx=vehicle.position.x-x,dz=vehicle.position.z-z;if(dx*dx+dz*dz<7)return true}return false}
function toggleVehicle(){
 if(!inCar){if(!canEnterVehicle(avatar.position,car.position))return;inCar=true;avatar.visible=false;car.userData.speed=0;ui.driving.classList.remove('hidden');toast('PEYKAN ۵۴ · READY TO DRIVE')}
 else{const exit=findVehicleExit(car,playerPositionBlocked);if(!exit){toast('NO ROOM TO EXIT HERE');return}avatar.position.set(exit.x,0,exit.z);avatar.rotation.y=car.rotation.y;avatar.visible=true;inCar=false;ui.driving.classList.add('hidden');toast('BACK ON THE STREET')}
}
function collidesBuilding(x,z,yaw){const hx=car.userData.halfWidth*Math.abs(Math.cos(yaw))+car.userData.halfLength*Math.abs(Math.sin(yaw)),hz=car.userData.halfWidth*Math.abs(Math.sin(yaw))+car.userData.halfLength*Math.abs(Math.cos(yaw));for(const b of world.colliders)if(Math.abs(x-b.x)<b.w/2+hx&&Math.abs(z-b.z)<b.d/2+hz)return true;return false}
function drive(dt){
 const speed=car.userData.speed,forward=input.down('KeyW')||input.down('ArrowUp'),back=input.down('KeyS')||input.down('ArrowDown'),left=input.down('KeyA')||input.down('ArrowLeft'),right=input.down('KeyD')||input.down('ArrowRight');let next=speed;if(forward)next+=12*dt;if(back)next-=speed>1?19*dt:7*dt;if(!forward&&!back)next*=Math.pow(.24,dt);next=THREE.MathUtils.clamp(next,-7,24);
 const steering=(right?1:0)-(left?1:0),steerPower=THREE.MathUtils.clamp(Math.abs(next)/5,0,1);car.rotation.y+=steering*dt*1.12*steerPower*(next>=0?1:-1);const nx=car.position.x+Math.sin(car.rotation.y)*next*dt,nz=car.position.z+Math.cos(car.rotation.y)*next*dt;let blocked=collidesBuilding(nx,nz,car.rotation.y)||Math.abs(nx)>105||Math.abs(nz)>105;
 for(const vehicle of allVehicles){const dx=nx-vehicle.position.x,dz=nz-vehicle.position.z;if(dx*dx+dz*dz<17)blocked=true}
 if(!blocked){car.position.x=nx;car.position.z=nz;car.userData.speed=next}else car.userData.speed=0;
 for(const wheel of car.userData.wheels)wheel.rotation.x-=car.userData.speed*dt*1.8;ui.speed.textContent=String(Math.round(Math.abs(car.userData.speed)*3.6)).padStart(2,'0');
}
function updateLocation(){const x=inCar?car.position.x:avatar.position.x,z=inCar?car.position.z:avatar.position.z;if(Math.abs(x)<9&&Math.abs(z)<9)ui.street.textContent='میدان انقلاب';else if(Math.abs(z)<8)ui.street.textContent='خیابان آزادی';else if(Math.abs(x)<8)ui.street.textContent='کوچه فرهنگ';else if(x>16&&z>16)ui.street.textContent='پارک محله';else ui.street.textContent='خیابان مهرآباد'}
function updatePrompt(){const actor=inCar?car.position:avatar.position,npc=mission.nearby(actor),shop=shops.nearest(actor),carNear=!inCar&&(avatar.position.x-car.position.x)**2+(avatar.position.z-car.position.z)**2<3.35*3.35;let key='',text='';if(!shops.open&&!mission.dialogue){if(npc){key='F';text=`Talk to ${npc.name} · صحبت`}else if(shop){key='E';text=`Enter ${shop.name} · ورود`}else if(carNear){key='E';text='Enter Peykan · ۵۴'}}ui.interaction.classList.toggle('hidden',!text);if(text){ui.interaction.querySelector('kbd').textContent=key;ui.interactionText.textContent=text}}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.05);last=now;
 if(state==='playing'){
  if(inCar&&!shops.open&&!mission.dialogue)drive(dt);else if(!inCar&&!shops.open&&!mission.dialogue)player.update(dt,input,followCamera.yaw);
  followCamera.update(dt,avatar,car,inCar);traffic.update(dt,trafficObstacles);pedestrians.update(dt,pedestrianObstacles);mission.update(dt);dayNight.update(dt);updatePrompt();updateLocation();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.classList.remove('visible')}
 }
 renderer.render(scene,camera)
}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});
