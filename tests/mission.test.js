import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MissionSystem} from '../src/mission.js';

class MockElement {
  constructor(){this.textContent='';this.hidden=false;this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};}
  addEventListener(){}
}
function makeUI(){return {missionTitle:new MockElement(),missionObjective:new MockElement(),dialogue:new MockElement(),dialogueName:new MockElement(),dialogueFa:new MockElement(),dialogueEn:new MockElement(),dialogueNext:new MockElement(),dialogueNextText:new MockElement()};}

test('the Persian side mission advances from bakery meeting to delivery and can reset',()=>{
  const scene=new THREE.Scene(),ui=makeUI(),mission=new MissionSystem(scene,ui);
  assert.equal(mission.stage,'meet');
  assert.equal(mission.target().id,'niloofar');
  assert.equal(mission.nearby({x:-8.6,z:9.2}).id,'niloofar');
  assert.equal(mission.nearby({x:40,z:40}),null);
  assert.equal(mission.interact(),true);
  assert.match(ui.dialogueFa.textContent,/سامان/);
  mission.advanceDialogue();
  assert.match(ui.dialogueEn.textContent,/envelope/);
  mission.advanceDialogue();
  assert.equal(mission.stage,'deliver');
  assert.equal(mission.target().id,'reza');
  mission.interact();mission.advanceDialogue();mission.advanceDialogue();
  assert.equal(mission.stage,'complete');
  assert.equal(mission.target(),null);
  mission.reset();
  assert.equal(mission.stage,'meet');
  assert.equal(mission.target().id,'niloofar');
});
