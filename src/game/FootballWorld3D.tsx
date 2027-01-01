import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export type WorldPlayer = { id:number; side:'home'|'away'; x:number; y:number; height:number; number:number; speed:number; animation:number; skillStyle:number; facing:number; lean:number; intent:number; stamina:number; gaitPhase:number; mood:number; gesture:number; isGoalkeeper:boolean };
type Presentation = { mode:'live'|'celebration'|'replay'; subjectId:number|null; progress:number };
type Props = { players:WorldPlayer[]; ball:{x:number;y:number;height?:number;velocity:{x:number;y:number;z:number};spin:{x:number;y:number;z:number};rotation:[number,number,number,number];grounded:boolean}; running:boolean; presentation:Presentation };
type Rig = { root:THREE.Group; leftLeg:THREE.Group; rightLeg:THREE.Group; leftArm:THREE.Group; rightArm:THREE.Group };
type AnimatedRig = { root:THREE.Group; mixer:THREE.AnimationMixer; idle:THREE.AnimationAction; walk:THREE.AnimationAction; jog:THREE.AnimationAction; sprint:THREE.AnimationAction; actions:Map<string,THREE.AnimationAction>; activeAction:string|null };
type Runtime = { rigs:Map<number,Rig>; animated:Map<number,AnimatedRig>; ball:THREE.Mesh; ballShadow:THREE.Mesh; controls:OrbitControls; renderer:THREE.WebGLRenderer };

export default function FootballWorld3D({players,ball,running,presentation}:Props){
 const host=useRef<HTMLDivElement>(null);
 const runtime=useRef<Runtime|null>(null);
 const latest=useRef({players,ball,running,presentation});
 useEffect(()=>{latest.current={players,ball,running,presentation};},[players,ball,running,presentation]);

 useEffect(()=>{
  const root=host.current;if(!root)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#09150f');scene.fog=new THREE.Fog('#09150f',48,100);
  const camera=new THREE.PerspectiveCamera(43,1,.1,140);camera.position.set(0,29,34);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,0);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=20;controls.maxDistance=58;controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.2;controls.enablePan=false;controls.update();
  scene.add(new THREE.HemisphereLight('#dff5e4','#14291b',2.1));
  const flood=new THREE.DirectionalLight('#fff1d5',3.2);flood.position.set(-14,28,15);flood.castShadow=true;flood.shadow.mapSize.set(1024,1024);flood.shadow.camera.left=-25;flood.shadow.camera.right=25;flood.shadow.camera.top=30;flood.shadow.camera.bottom=-30;scene.add(flood);
  const fill=new THREE.DirectionalLight('#b4d8ff',1.1);fill.position.set(15,15,-18);scene.add(fill);
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(24,38),new THREE.MeshStandardMaterial({color:'#24653c',roughness:1}));grass.rotation.x=-Math.PI/2;grass.receiveShadow=true;scene.add(grass);
  for(let i=0;i<8;i++){const stripe=new THREE.Mesh(new THREE.PlaneGeometry(24,4.75),new THREE.MeshStandardMaterial({color:i%2?'#205a35':'#286b41',roughness:1}));stripe.rotation.x=-Math.PI/2;stripe.position.set(0,.012,-16.625+i*4.75);scene.add(stripe);}
  const white=new THREE.MeshBasicMaterial({color:'#e7f4e8'});
  const line=(w:number,d:number,x:number,z:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.035,d),white);m.position.set(x,.045,z);scene.add(m);};
  line(24,.09,0,-19);line(24,.09,0,19);line(.09,38,-12,0);line(.09,38,12,0);line(24,.07,0,0);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(3.25,.045,7,64),white);ring.rotation.x=Math.PI/2;ring.position.y=.06;scene.add(ring);
  const spot=new THREE.Mesh(new THREE.CircleGeometry(.11,16),white);spot.rotation.x=-Math.PI/2;spot.position.y=.06;scene.add(spot);
  for(const end of [-1,1]){
   const box=new THREE.Mesh(new THREE.BoxGeometry(11,.04,5.5),white);box.position.set(0,.06,end*16.25);scene.add(box);
   const six=new THREE.Mesh(new THREE.BoxGeometry(5,.04,2.3),white);six.position.set(0,.065,end*17.85);scene.add(six);
   const goal=new THREE.Group();const postMat=new THREE.MeshStandardMaterial({color:'#f4f6ee',metalness:.2,roughness:.4});
   for(const x of [-2.8,2.8]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,2.35,10),postMat);post.position.set(x,1.18,end*19);goal.add(post);}
   const bar=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,5.6,10),postMat);bar.rotation.z=Math.PI/2;bar.position.set(0,2.35,end*19);goal.add(bar);
   const net=new THREE.Mesh(new THREE.BoxGeometry(5.6,2.3,1.1),new THREE.MeshBasicMaterial({color:'#eaf2e9',wireframe:true,transparent:true,opacity:.32}));net.position.set(0,1.15,end*19.5);goal.add(net);scene.add(goal);
  }
  const standMat=new THREE.MeshStandardMaterial({color:'#182d22',roughness:.92});
  for(const side of [-1,1]){const stand=new THREE.Mesh(new THREE.BoxGeometry(27,5,6),standMat);stand.position.set(0,2.5,side*23);stand.castShadow=true;scene.add(stand);const sideStand=new THREE.Mesh(new THREE.BoxGeometry(6,5,42),standMat);sideStand.position.set(side*16,2.5,0);scene.add(sideStand);}
  const crowd=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.22,.22),new THREE.MeshStandardMaterial({color:'#9aa994'}),420);const dummy=new THREE.Object3D();
  for(let i=0;i<420;i++){const edge=i%4;const t=(i/4)/105;const x=edge===0?-12.8:edge===1?12.8:(t-.5)*26;const z=edge===2?-20.3:edge===3?20.3:(t-.5)*40;dummy.position.set(x,4.8+Math.sin(i*3)*.25,z);dummy.rotation.y=(i%7)*.4;dummy.updateMatrix();crowd.setMatrixAt(i,dummy.matrix);}scene.add(crowd);
  crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(const x of [-13,13])for(const z of [-19,19]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,13,8),new THREE.MeshStandardMaterial({color:'#26362c'}));pole.position.set(x,6.5,z);scene.add(pole);const lamp=new THREE.PointLight('#e7f5ff',90,28,2);lamp.position.set(x,13,z);scene.add(lamp);const panel=new THREE.Mesh(new THREE.BoxGeometry(2,.25,.8),new THREE.MeshBasicMaterial({color:'#fff7d9'}));panel.position.copy(lamp.position);scene.add(panel);}
  const rigs=new Map<number,Rig>();
  const animated=new Map<number,AnimatedRig>();
  let disposed=false;
  const playerAsset=new URL('../../vendor/open-clutch-xi/public/assets/player.glb',import.meta.url).href;
  const animationAsset=new URL('../../vendor/open-clutch-xi/public/assets/anims.glb',import.meta.url).href;
  const characterLoader=new GLTFLoader();
  characterLoader.setMeshoptDecoder(MeshoptDecoder);
  Promise.all([characterLoader.loadAsync(playerAsset),characterLoader.loadAsync(animationAsset)]).then(([body,animationLibrary])=>{
   if(disposed)return;
   const idleClip=animationLibrary.animations.find(clip=>clip.name==='Idle_Loop')??animationLibrary.animations[0];
   const walkClip=animationLibrary.animations.find(clip=>clip.name==='Walk_Loop')??idleClip;
   const jogClip=animationLibrary.animations.find(clip=>clip.name==='Jog_Fwd_Loop')??walkClip;
   const sprintClip=animationLibrary.animations.find(clip=>clip.name==='Sprint_Loop')??jogClip;
   if(!idleClip||!jogClip||!walkClip||!sprintClip)throw new Error('The CC0 character animation library contains no usable locomotion clips.');
   for(const player of latest.current.players){
    const model=SkeletonUtils.clone(body.scene);
    model.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;object.frustumCulled=false;}});
    const bounds=new THREE.Box3().setFromObject(model);
    const height=Math.max(.01,bounds.max.y-bounds.min.y);
    const scale=1.82/height;
    model.scale.setScalar(scale);
    model.position.y=-bounds.min.y*scale;
    const characterRoot=new THREE.Group();
    characterRoot.add(model);
    const mixer=new THREE.AnimationMixer(model);
    const idle=mixer.clipAction(idleClip);
    const walk=mixer.clipAction(walkClip);
    const jog=mixer.clipAction(jogClip);
    const sprint=mixer.clipAction(sprintClip);
    const actionNames=['Slide_Start','Slide_Loop','Slide_Exit','Roll','OverhandThrow','Yes','Dance_Loop','Crouch_Idle_Loop','Hit_Knockback','LayToIdle','Death01','Jump_Start'];
    const actions=new Map<string,THREE.AnimationAction>();
    for(const name of actionNames){const clip=animationLibrary.animations.find(item=>item.name===name);if(clip){const action=mixer.clipAction(clip);action.setEffectiveWeight(0);action.play();actions.set(name,action);}}
    idle.setEffectiveWeight(1);walk.setEffectiveWeight(0);jog.setEffectiveWeight(0);sprint.setEffectiveWeight(0);
    idle.play();if(walk!==idle)walk.play();if(jog!==walk)jog.play();if(sprint!==jog)sprint.play();
    model.updateMatrixWorld(true);
    const attachToBone=(mesh:THREE.Mesh,boneName:string)=>{
      characterRoot.add(mesh);
      const bone=model.getObjectByName(boneName);
      if(bone)bone.attach(mesh);
    };
    const home=player.side==='home';
    const shirt=document.createElement('canvas');shirt.width=512;shirt.height=512;
    const ctx=shirt.getContext('2d');
    if(ctx){
      const primary=home?'#a9df65':'#d84c4c',secondary=home?'#173d2a':'#f0e9d8',trim=home?'#f2f1d8':'#1d2d4d';
      ctx.fillStyle=primary;ctx.fillRect(0,0,512,512);
      for(let x=0;x<512;x+=72){ctx.fillStyle=secondary;ctx.globalAlpha=.88;ctx.fillRect(x,0,30,512);}
      ctx.globalAlpha=1;ctx.fillStyle=trim;ctx.fillRect(0,0,512,30);ctx.fillRect(0,482,512,30);
      ctx.fillStyle=secondary;ctx.font='900 150px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle=trim;ctx.lineWidth=12;ctx.strokeText(String(player.number),256,265);ctx.fillText(String(player.number),256,265);
      ctx.font='bold 34px Arial';ctx.fillStyle=trim;ctx.fillText(home?'NOVARIS':'RIVALS',256,425);
    }
    const kitTexture=new THREE.CanvasTexture(shirt);kitTexture.colorSpace=THREE.SRGBColorSpace;kitTexture.anisotropy=4;
    const jerseyMat=new THREE.MeshStandardMaterial({map:kitTexture,roughness:.78});
    const shortsMat=new THREE.MeshStandardMaterial({color:home?'#183b2a':'#1c2945',roughness:.8});
    const sockMat=new THREE.MeshStandardMaterial({color:home?'#e8eee2':'#f0e7dc',roughness:.8});
    const bootMat=new THREE.MeshStandardMaterial({color:'#171b20',roughness:.55});
    const jersey=new THREE.Mesh(new THREE.CapsuleGeometry(.355,.52,5,12),jerseyMat);jersey.position.set(0,1.16,0);jersey.scale.set(1,.94,.78);attachToBone(jersey,'spine_02');
    const shorts=new THREE.Mesh(new THREE.BoxGeometry(.54,.27,.39),shortsMat);shorts.position.set(0,.73,0);attachToBone(shorts,'pelvis');
    for(const x of [-.19,.19]){
      const left=x<0;
      const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.135,.15,.34,12),jerseyMat);sleeve.position.set(x*1.7,1.35,0);sleeve.rotation.z=left?-.22:.22;attachToBone(sleeve,left?'upperarm_l':'upperarm_r');
      const sock=new THREE.Mesh(new THREE.CylinderGeometry(.09,.105,.42,10),sockMat);sock.position.set(x,.32,0);attachToBone(sock,left?'calf_l':'calf_r');
      const boot=new THREE.Mesh(new THREE.BoxGeometry(.18,.105,.34),bootMat);boot.position.set(x,.085,.075);attachToBone(boot,left?'foot_l':'foot_r');
    }
    characterRoot.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
    const previous=rigs.get(player.id);
    if(previous){scene.remove(previous.root);rigs.delete(player.id);}
    scene.add(characterRoot);
    animated.set(player.id,{root:characterRoot,mixer,idle,walk,jog,sprint,actions,activeAction:null});
   }
  }).catch(error=>console.warn('CC0 skinned player assets could not be loaded; procedural player rigs remain active.',error));
  const createRig=(id:number)=>{const home=id<11;const rootRig=new THREE.Group();const shirtMat=new THREE.MeshStandardMaterial({color:home?'#a7e36d':'#e17d6d',roughness:.65});const shortsMat=new THREE.MeshStandardMaterial({color:home?'#18321e':'#202d48'});const skin=new THREE.MeshStandardMaterial({color:'#ad8062'});const socks=new THREE.MeshStandardMaterial({color:home?'#e9eee4':'#f4e8e4'});
   const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.55,4,9),shirtMat);torso.position.y=1.12;torso.castShadow=true;rootRig.add(torso);
   const head=new THREE.Mesh(new THREE.SphereGeometry(.205,14,12),skin);head.position.y=1.78;head.castShadow=true;rootRig.add(head);
   const shorts=new THREE.Mesh(new THREE.BoxGeometry(.52,.25,.34),shortsMat);shorts.position.y=.72;rootRig.add(shorts);
   const leg=(x:number)=>{const pivot=new THREE.Group();pivot.position.set(x,.68,0);const upper=new THREE.Mesh(new THREE.CylinderGeometry(.105,.13,.38,9),shortsMat);upper.position.y=-.19;pivot.add(upper);const lower=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.37,9),socks);lower.position.y=-.55;pivot.add(lower);const boot=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.3),new THREE.MeshStandardMaterial({color:'#171b19'}));boot.position.set(0,-.76,-.07);pivot.add(boot);rootRig.add(pivot);return pivot;};
   const arm=(x:number)=>{const pivot=new THREE.Group();pivot.position.set(x,1.42,0);const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.105,.13,.38,9),shirtMat);sleeve.position.y=-.18;pivot.add(sleeve);const fore=new THREE.Mesh(new THREE.CylinderGeometry(.07,.085,.34,8),skin);fore.position.y=-.53;pivot.add(fore);rootRig.add(pivot);return pivot;};
   const rig={root:rootRig,leftLeg:leg(-.18),rightLeg:leg(.18),leftArm:arm(-.4),rightArm:arm(.4)};rootRig.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true;});scene.add(rootRig);rigs.set(id,rig);
  };
  for(let i=0;i<22;i++)createRig(i);
  const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(.23,24,18),new THREE.MeshStandardMaterial({color:'#f8f8ed',roughness:.38}));ballMesh.position.y=.24;ballMesh.castShadow=true;scene.add(ballMesh);
  const ballShadow=new THREE.Mesh(new THREE.CircleGeometry(.27,24),new THREE.MeshBasicMaterial({color:'#07130b',transparent:true,opacity:.28,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;ballShadow.position.y=.055;scene.add(ballShadow);
  const resize=()=>{const w=root.clientWidth||640,h=root.clientHeight||360;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(root);resize();
  const clock=new THREE.Clock();let raf=0;let frame=0;let previousPresentation:Presentation['mode']='live';let cinematicElapsed=0;const cinematicPosition=new THREE.Vector3();const cinematicLookAt=new THREE.Vector3();const animate=()=>{raf=requestAnimationFrame(animate);frame++;const dt=Math.min(clock.getDelta(),.05);const state=latest.current;if(frame%4===0){for(let i=0;i<420;i++){const edge=i%4;const t=(i/4)/105;const x=edge===0?-12.8:edge===1?12.8:(t-.5)*26;const z=edge===2?-20.3:edge===3?20.3:(t-.5)*40;dummy.position.set(x,4.8+Math.sin(i*3)*.25+Math.sin(clock.elapsedTime*2.1+i*.17)*.055,z);dummy.rotation.y=(i%7)*.4+Math.sin(clock.elapsedTime*1.4+i)*.025;dummy.updateMatrix();crowd.setMatrixAt(i,dummy.matrix);}crowd.instanceMatrix.needsUpdate=true;}for(const p of state.players){
   const skinned=animated.get(p.id);
   if(skinned){
    skinned.root.position.set((p.x-50)*.22,p.height,(p.y-50)*.34);const skillPhase=p.animation===11?Math.sin(clock.elapsedTime*18+p.id):0;const skillTurn=p.animation===11&&p.skillStyle===2?skillPhase*.62:p.animation===11&&p.skillStyle===3?-skillPhase*.62:0;const facing=p.facing+(p.side==='home'?Math.PI:0);const fatigueLean=(1-Math.max(0,Math.min(1,p.stamina)))*.055;skinned.root.rotation.y=facing+(p.animation===11?Math.sin(clock.elapsedTime*25+p.id)*.16:0)+skillTurn;skinned.root.rotation.z=THREE.MathUtils.clamp(-p.lean*.075-fatigueLean+(p.animation===11?(p.skillStyle===4?skillPhase*.18:p.skillStyle===1?skillPhase*.12:skillPhase*.08):p.animation===10?-.13:0),-.32,.32);
    const speed=Math.max(0,p.speed);
    const actionByState:Record<number,string>={3:'Slide_Start',4:'Slide_Loop',5:'Hit_Knockback',6:'Roll',8:'OverhandThrow',9:'Dance_Loop',10:'Jump_Start',12:'Crouch_Idle_Loop',13:'Crouch_Idle_Loop',14:'LayToIdle'};
    const stateAction=actionByState[p.animation]??null;const gestureActions:Record<number,string|null>={1:'Yes',2:'Yes',3:'Dance_Loop',4:'Dance_Loop',5:null,6:'Yes',7:'Dance_Loop',10:'Crouch_Idle_Loop',11:'Yes',12:'Crouch_Idle_Loop',13:'Yes'};const hasGesture=p.gesture>0;const gestureAction=hasGesture?(gestureActions[p.gesture]??null):null;const wanted=stateAction??(hasGesture?gestureAction:(p.mood===1?'Dance_Loop':p.mood===2?'Crouch_Idle_Loop':null));
    if(wanted!==skinned.activeAction){const previous=skinned.activeAction?skinned.actions.get(skinned.activeAction):undefined;previous?.fadeOut(.12);skinned.activeAction=wanted;const action=wanted?skinned.actions.get(wanted):undefined;if(action){action.reset();action.enabled=true;action.setEffectiveTimeScale(wanted==='Dance_Loop'&&p.gesture>0?1.05:1);action.setEffectiveWeight(0);action.fadeIn(.12);action.play();}}
    const active=wanted?skinned.actions.get(wanted):undefined;
    const actionWeight=active?active.getEffectiveWeight():0;
    const clamp01=(value:number)=>Math.max(0,Math.min(1,value));
    const fatigue=Math.max(0,Math.min(1,p.stamina));let idleW=clamp01(1-speed/.45),walkW=clamp01((speed-.15)/1.35)*(1-clamp01((speed-1.5)/1.2)),jogW=clamp01((speed-1.1)/1.7)*(1-clamp01((speed-2.8)/1.2)),sprintW=clamp01((speed-2.6)/1.4);
    const total=Math.max(.001,idleW+walkW+jogW+sprintW);idleW/=total;walkW/=total;jogW/=total;sprintW/=total;
    skinned.idle.setEffectiveWeight(idleW*(1-actionWeight));skinned.walk.setEffectiveWeight(walkW*(1-actionWeight));skinned.jog.setEffectiveWeight(jogW*(1-actionWeight));skinned.sprint.setEffectiveWeight(sprintW*(1-actionWeight));const roleTempo=p.isGoalkeeper ? 0.88 : 1;skinned.walk.setEffectiveTimeScale(roleTempo*(.9+fatigue*.12));skinned.jog.setEffectiveTimeScale(roleTempo*(.92+fatigue*.12));skinned.sprint.setEffectiveTimeScale(roleTempo*(.9+fatigue*.14));
    skinned.mixer.update(dt);continue;
   }
   const rig=rigs.get(p.id);if(!rig)continue;rig.root.position.set((p.x-50)*.22,p.height,(p.y-50)*.34);const skillPhase=p.animation===11?Math.sin(clock.elapsedTime*18+p.id):0;const skillTurn=p.animation===11&&(p.skillStyle===2||p.skillStyle===3)?skillPhase*.62:0;rig.root.rotation.y=p.facing+(p.side==='home'?Math.PI:0)+(p.animation===11?Math.sin(clock.elapsedTime*25+p.id)*.16:0)+skillTurn;rig.root.rotation.z=THREE.MathUtils.clamp(-p.lean*.075+(1-Math.max(0,Math.min(1,p.stamina)))*.055+(p.animation===11?(p.skillStyle===4?skillPhase*.18:p.skillStyle===1?skillPhase*.12:skillPhase*.08):p.animation===10?-.13:0),-.32,.32);const phase=frame*.16+p.id*1.7;const fatigue=Math.max(0,Math.min(1,p.stamina));const swing=state.running?Math.sin(p.gaitPhase||phase)*(.38+fatigue*.2):Math.sin(phase*.35)*.025;rig.leftLeg.rotation.x=swing;rig.rightLeg.rotation.x=-swing;rig.leftArm.rotation.x=-swing*.6;rig.rightArm.rotation.x=swing*.6;rig.root.position.y=state.running?Math.abs(Math.sin(phase*2))*.035:0;}
   const ballHeight=Math.max(0,state.ball.height??0);ballMesh.position.set((state.ball.x-50)*.22,.24+ballHeight,(state.ball.y-50)*.34);
   // The upstream simulation owns the ball quaternion; remap its axes into the pitch renderer.
   const [qx,qy,qz,qw]=state.ball.rotation;ballMesh.quaternion.set(qz,qy,-qx,qw);
   const shadowScale=1+Math.min(2.5,ballHeight*.42);ballShadow.position.set(ballMesh.position.x,.055,ballMesh.position.z);ballShadow.scale.setScalar(shadowScale);(ballShadow.material as THREE.MeshBasicMaterial).opacity=Math.max(.07,.3-ballHeight*.065);
   const presentationMode=state.presentation.mode;
   if(presentationMode!==previousPresentation){previousPresentation=presentationMode;cinematicElapsed=0;controls.enabled=presentationMode==='live';if(presentationMode==='live'){controls.target.copy(cinematicLookAt);controls.update();}}
   if(presentationMode==='live'){controls.enabled=true;controls.update();}
   else{
    controls.enabled=false;cinematicElapsed+=dt;
    if(presentationMode==='celebration'){
     const subject=state.players.find(player=>player.id===state.presentation.subjectId);
     const sx=subject?(subject.x-50)*.22:ballMesh.position.x;const sz=subject?(subject.y-50)*.34:ballMesh.position.z;
     cinematicLookAt.set(sx,subject?1.15:ballMesh.position.y+.4,sz);
     const orbit=cinematicElapsed*.52+.65;cinematicPosition.set(sx+Math.sin(orbit)*7.4,4.3+Math.sin(cinematicElapsed*1.2)*.35,sz+Math.cos(orbit)*7.4);
    }else{
     const progress=Math.max(0,Math.min(1,state.presentation.progress));const angle=.45+progress*Math.PI*1.15;const radius=progress<.42?12:9;
     cinematicLookAt.set(ballMesh.position.x,ballMesh.position.y+.25,ballMesh.position.z);
     cinematicPosition.set(ballMesh.position.x+Math.sin(angle)*radius,5.2+Math.sin(progress*Math.PI)*1.2,ballMesh.position.z+Math.cos(angle)*radius);
    }
    camera.position.lerp(cinematicPosition,1-Math.exp(-dt*4.2));camera.lookAt(cinematicLookAt);
   }
   renderer.render(scene,camera);};animate();
  runtime.current={rigs,animated,ball:ballMesh,ballShadow,controls,renderer};
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();controls.dispose();for(const character of animated.values())character.mixer.stopAllAction();renderer.dispose();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];for(const material of materials){for(const value of Object.values(material)){if(value instanceof THREE.Texture)value.dispose();}material.dispose();}}});if(root.contains(renderer.domElement))root.removeChild(renderer.domElement);runtime.current=null;};
 },[]);
 return <section className="world3d"><div className="world3d-head"><span>3D MATCH WORLD</span><small>DRAG TO ORBIT · PINCH TO ZOOM</small></div><div className="world3d-canvas" ref={host}/><p>Original football simulation · CC0 skinned player models and locomotion clips · interactive camera.</p></section>;
}
