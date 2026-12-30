import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type WorldPlayer = { id:number; side:'home'|'away'; x:number; y:number; number:number };
type Props = { players:WorldPlayer[]; ball:{x:number;y:number}; running:boolean };

export default function FootballWorld3D({players,ball,running}:Props){
 const host=useRef<HTMLDivElement>(null);
 const sceneState=useRef<{renderer:THREE.WebGLRenderer;scene:THREE.Scene;camera:THREE.PerspectiveCamera;figures:Map<number,THREE.Group>;ball:THREE.Mesh}|null>(null);
 useEffect(()=>{
  const root=host.current;if(!root)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0a1710');scene.fog=new THREE.Fog('#0a1710',34,75);
  const camera=new THREE.PerspectiveCamera(42,1,.1,120);camera.position.set(0,25,31);camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#d9f2df','#183522',2));
  const sun=new THREE.DirectionalLight('#fff3d8',3);sun.position.set(-12,24,12);sun.castShadow=true;scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(23,36),new THREE.MeshStandardMaterial({color:'#24623b',roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  for(let i=0;i<8;i++){const strip=new THREE.Mesh(new THREE.PlaneGeometry(23,4.5),new THREE.MeshStandardMaterial({color:i%2?'#205b36':'#286a40',roughness:1}));strip.rotation.x=-Math.PI/2;strip.position.set(0,.012,-15.75+i*4.5);scene.add(strip);}
  const lineMat=new THREE.MeshBasicMaterial({color:'#e5f2dc'});const line=(w:number,h:number,x:number,z:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.025,h),lineMat);m.position.set(x,.04,z);scene.add(m);};
  line(23,.07,0,0);line(.07,36,0,0);line(23,.07,0,-18);line(23,.07,0,18);line(23,.07,0,0);
  const circle=new THREE.Mesh(new THREE.TorusGeometry(3.2,.035,6,64),lineMat);circle.rotation.x=Math.PI/2;circle.position.y=.05;scene.add(circle);
  for(const z of [-13.5,13.5]){const box=new THREE.Mesh(new THREE.BoxGeometry(11,.025,5),lineMat);box.position.set(0,.04,z);scene.add(box);const six=new THREE.Mesh(new THREE.BoxGeometry(5,.025,2),lineMat);six.position.set(0,.05,z+(z<0?2.5:-2.5));scene.add(six);}
  const standsMat=new THREE.MeshStandardMaterial({color:'#182c22',roughness:.9});
  for(const side of [-1,1]){const stand=new THREE.Mesh(new THREE.BoxGeometry(26,4,5),standsMat);stand.position.set(0,2,side*22);scene.add(stand);const sideStand=new THREE.Mesh(new THREE.BoxGeometry(5,4,40),standsMat);sideStand.position.set(side*14.5,2,0);scene.add(sideStand);}
  const figures=new Map<number,THREE.Group>();
  for(let i=0;i<22;i++){const g=new THREE.Group();const home=i<11;const color=home?'#a7e36d':'#e17d6d';const shirt=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.65,4,8),new THREE.MeshStandardMaterial({color,roughness:.68}));shirt.position.y=.88;shirt.castShadow=true;g.add(shirt);const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),new THREE.MeshStandardMaterial({color:'#c99b79'}));head.position.y=1.55;head.castShadow=true;g.add(head);const legMat=new THREE.MeshStandardMaterial({color:'#17231b'});for(const dx of [-.17,.17]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,.55,8),legMat);leg.position.set(dx,.28,0);g.add(leg);}scene.add(g);figures.set(i,g);}
  const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(.22,18,14),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.45}));ballMesh.position.y=.24;ballMesh.castShadow=true;scene.add(ballMesh);
  const resize=()=>{const w=root.clientWidth||600,h=root.clientHeight||340;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(root);resize();
  let frame=0;let raf=0;const animate=()=>{frame++;if(running){figures.forEach((g,id)=>{g.position.y=.025+Math.sin(frame*.09+id)*.025;});ballMesh.position.y=.24+Math.abs(Math.sin(frame*.12))*.12;}renderer.render(scene,camera);raf=requestAnimationFrame(animate);};animate();
  sceneState.current={renderer,scene,camera,figures,ball:ballMesh};
  return()=>{cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(v=>v.dispose());else m.dispose();}});root.removeChild(renderer.domElement);sceneState.current=null;};
 },[running]);
 useEffect(()=>{const s=sceneState.current;if(!s)return;for(const p of players){const g=s.figures.get(p.id);if(g){g.position.x=(p.x-50)*.22;g.position.z=(p.y-50)*.34;g.rotation.y=p.side==='home'?Math.PI:0;}}s.ball.position.x=(ball.x-50)*.22;s.ball.position.z=(ball.y-50)*.34;},[players,ball]);
 return <section className="world3d"><div className="world3d-head"><span>3D MATCH WORLD</span><small>PROCEDURAL STADIUM · LIVE SCENE</small></div><div className="world3d-canvas" ref={host}/><p>3D scene preview · procedural player placeholders and stadium geometry.</p></section>;
}
