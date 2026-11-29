import * as THREE from 'three';

const surface=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
function makeNpc(scene,{id,name,x,z,coat,scarf}){
  const root=new THREE.Group();root.position.set(x,0,z);root.name=name;
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.65,4,8),surface(coat));body.position.y=1.12;body.castShadow=true;body.receiveShadow=true;root.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),surface('#bd8969'));head.position.y=1.69;head.castShadow=true;root.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8,0,Math.PI*2,0,Math.PI*.55),surface('#302924'));hair.position.y=1.78;root.add(hair);
  const scarfMesh=new THREE.Mesh(new THREE.BoxGeometry(.49,.16,.34),surface(scarf));scarfMesh.position.set(0,1.49,.015);root.add(scarfMesh);
  const trousers=surface('#343737');for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.49,3,7),trousers);leg.position.set(side*.14,.48,0);root.add(leg);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.48,3,7),surface(coat));arm.position.set(side*.31,1.22,0);arm.rotation.z=side*.13;root.add(arm)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.64,.035,8,32),new THREE.MeshBasicMaterial({color:'#e6b773',transparent:true,opacity:.84}));ring.rotation.x=Math.PI/2;ring.position.y=.06;root.add(ring);
  const halo=new THREE.Mesh(new THREE.OctahedronGeometry(.17,0),new THREE.MeshBasicMaterial({color:'#f0c587'}));halo.position.y=2.48;root.add(halo);
  scene.add(root);return {id,name,root,ring,halo,position:new THREE.Vector3(x,0,z)};
}

const chapters={
  meet:{speaker:'نیلوفر · NILOOfar',lines:[
    {fa:'سامان؟ فکر کردم دیرتر برسی.',en:'Saman? I thought you would be later.'},
    {fa:'این پاکت باید امشب به رضا توی تعمیرگاه برسه. خودش می‌فهمه.',en:'This envelope has to reach Reza at the garage tonight. He will understand.'}
  ]},
  deliver:{speaker:'رضا · REZA',lines:[
    {fa:'بالاخره رسید. همه‌چی سر جاشه؟',en:'You made it. Is everything in place?'},
    {fa:'آره. فردا صبح می‌ریم. اینو از من داشته باش.',en:'Yeah. We leave at dawn. Take this for the road.'}
  ]}
};

export class MissionSystem{
  constructor(scene,ui){
    this.ui=ui;this.people=[makeNpc(scene,{id:'niloofar',name:'Niloofar',x:-8.6,z:9.2,coat:'#455557',scarf:'#bd7654'}),makeNpc(scene,{id:'reza',name:'Reza',x:8.6,z:-9.2,coat:'#66533f',scarf:'#82917d'})];
    this.stage='meet';this.dialogue=null;this.line=0;this.clock=0;this.onToast=()=>{};this.updateObjective();
    ui.dialogueNext.addEventListener('click',()=>this.advanceDialogue());
  }
  updateObjective(){
    if(this.stage==='meet'){this.ui.missionTitle.textContent='A NOTE AT DUSK · یادداشت غروب';this.ui.missionObjective.textContent='Talk to Niloofar at the bakery · با نیلوفر صحبت کن';}
    else if(this.stage==='deliver'){this.ui.missionTitle.textContent='A NOTE AT DUSK · یادداشت غروب';this.ui.missionObjective.textContent='Take the note to Reza at the garage · پاکت را به رضا برسان';}
    else {this.ui.missionTitle.textContent='A NOTE AT DUSK · یادداشت غروب';this.ui.missionObjective.textContent='Complete · تمام شد — Mehrabad remembers';}
  }
  target(){if(this.stage==='meet')return this.people[0];if(this.stage==='deliver')return this.people[1];return null;}
  nearby(position,radius=3.25){const target=this.target();if(!target)return null;const dx=target.position.x-position.x,dz=target.position.z-position.z;return dx*dx+dz*dz<radius*radius?target:null;}
  interact(){if(this.dialogue||this.stage==='complete')return false;const target=this.target();this.line=0;this.dialogue=chapters[this.stage];this.ui.dialogueName.textContent=this.dialogue.speaker;this.ui.dialogue.classList.remove('hidden');this.renderLine();return true;}
  renderLine(){const line=this.dialogue.lines[this.line];this.ui.dialogueFa.textContent=line.fa;this.ui.dialogueEn.textContent=line.en;this.ui.dialogueNextText.textContent=this.line===this.dialogue.lines.length-1?'CONTINUE  ›':'NEXT  ›';}
  advanceDialogue(){if(!this.dialogue)return;if(this.line<this.dialogue.lines.length-1){this.line++;this.renderLine();return}this.dialogue=null;this.ui.dialogue.classList.add('hidden');if(this.stage==='meet'){this.stage='deliver';this.onToast('NOTE RECEIVED · FIND REZA AT THE GARAGE');}else{this.stage='complete';this.onToast('MESSAGE DELIVERED · MISSION COMPLETE');}this.updateObjective();}
  update(dt){this.clock+=dt;const activeTarget=this.target(),haloY=2.48+Math.sin(this.clock*2.4)*.1;for(const person of this.people){const active=activeTarget===person;person.halo.visible=active;person.ring.visible=active;person.halo.rotation.y=this.clock*.8;person.halo.position.y=haloY;}}
  reset(){this.stage='meet';this.dialogue=null;this.ui.dialogue.classList.add('hidden');this.updateObjective();}
}
