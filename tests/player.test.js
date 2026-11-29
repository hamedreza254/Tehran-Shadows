import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer,PlayerController} from '../src/player.js';

const controls=(...pressed)=>({down:code=>pressed.includes(code)});

test('player movement respects building collision bounds',()=>{
  const actor=createPlayer();actor.position.set(0,0,0);
  const world={colliders:[{x:0,z:2,w:4,d:1}]};
  const controller=new PlayerController(actor,world);
  for(let i=0;i<5;i++)controller.update(.2,controls('KeyW'),0);
  assert.ok(actor.position.z>0,'player should move forward');
  assert.ok(actor.position.z<=1.08,`player penetrated wall: z=${actor.position.z}`);
});

test('sprint moves faster and jump raises the player',()=>{
  const actor=createPlayer();actor.position.set(0,0,0);
  const controller=new PlayerController(actor,{colliders:[]});
  controller.update(.1,controls('KeyW'),0);
  const walk=actor.position.z;
  actor.position.set(0,0,0);controller.velocity.set(0,0,0);
  controller.update(.1,controls('KeyW','ShiftLeft'),0);
  assert.ok(actor.position.z>walk);
  controller.update(.1,controls('Space'),0);
  assert.ok(actor.position.y>0);
});
