import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './aurora-fc.css';

type Actor = { root: THREE.Group; team: 0 | 1; speed: number; homeX: number; homeZ: number };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function makePlayer(team: 0 | 1, number: number): THREE.Group {
  const group = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: team === 0 ? 0x16a6d9 : 0xe34b54, roughness: .78 });
  const shorts = new THREE.MeshStandardMaterial({ color: team === 0 ? 0x102c4c : 0x24242b, roughness: .85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb77c55, roughness: .9 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.28, .48, 4, 8), shirt);
  torso.position.y = .82; group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), skin);
  head.position.y = 1.48; group.add(head);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(.42, .28, .3), shorts);
  legs.position.y = .43; group.add(legs);
  const marker = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .025, 20), new THREE.MeshBasicMaterial({ color: team === 0 ? 0x56d9ff : 0xff777e }));
  marker.position.y = .025; group.add(marker);
  group.userData.number = number;
  return group;
}

export default function AuroraFC({ onBack }: { onBack: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const keys = useRef(new Set<string>());
  const kickRef = useRef(false);
  const [score, setScore] = useState([0, 0]);
  const [clock, setClock] = useState(0);
  const [help, setHelp] = useState(true);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071522);
    scene.fog = new THREE.Fog(0x071522, 34, 70);
    const camera = new THREE.PerspectiveCamera(48, 1, .1, 120);
    camera.position.set(0, 25, 27);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xc9eaff, 0x19351f, 2.0));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(-10, 22, 8); sun.castShadow = true; scene.add(sun);

    const grass = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), new THREE.MeshStandardMaterial({ color: 0x176a42, roughness: 1 }));
    grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x278052, transparent: true, opacity: .55 });
    for (let i = 0; i < 10; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 30), stripeMat);
      stripe.rotation.x = -Math.PI / 2; stripe.position.set(-20.7 + i * 4.6, .012, 0); scene.add(stripe);
    }
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xeaf8ef });
    const line = (w: number, h: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lineMat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, .035, z); scene.add(m);
    };
    line(46, .09, 0, -15); line(46, .09, 0, 15); line(.09, 30, -23, 0); line(.09, 30, 23, 0); line(.08, 30, 0, 0);
    const circle = new THREE.Mesh(new THREE.RingGeometry(4.45, 4.55, 64), lineMat);
    circle.rotation.x = -Math.PI / 2; circle.position.y = .04; scene.add(circle);
    const box = (x: number, z: number, w: number, h: number) => { line(w, .08, x, z - h / 2); line(w, .08, x, z + h / 2); line(.08, h, x - w / 2, z); line(.08, h, x + w / 2, z); };
    box(-17.5, 0, 11, 20); box(17.5, 0, 11, 20);
    const goalMat = new THREE.MeshStandardMaterial({ color: 0xeaf4ff, metalness: .2, roughness: .45 });
    for (const x of [-23.2, 23.2]) {
      for (const z of [-3.7, 3.7]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 2.3, 8), goalMat);
        post.position.set(x, 1.15, z); scene.add(post);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, 7.4), goalMat);
      cross.position.set(x, 2.3, 0); scene.add(cross);
    }

    const actors: Actor[] = [];
    for (let team = 0 as 0 | 1; team < 2; team = (team + 1) as 0 | 1) {
      for (let i = 0; i < 11; i++) {
        const row = i === 0 ? 0 : Math.floor((i - 1) / 3) + 1;
        const col = i === 0 ? 0 : ((i - 1) % 3) - 1;
        const x = (team === 0 ? -1 : 1) * (i === 0 ? 19 : 5 + row * 3.3);
        const z = col * (i === 0 ? 0 : 5.2) + (i === 0 ? 0 : (i % 2 ? .7 : -.7));
        const root = makePlayer(team, i + 1);
        root.position.set(x, 0, z); root.rotation.y = team === 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(root); actors.push({ root, team, speed: i === 0 ? 3.5 : 4.2, homeX: x, homeZ: z });
      }
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 16), new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: .42 }));
    ball.position.set(0, .35, 0); ball.castShadow = true; scene.add(ball);
    const ballVelocity = new THREE.Vector3();
    const active = actors[5];
    let last = performance.now(), elapsed = 0, frame = 0, disposed = false;
    const resize = () => { const w = mount.clientWidth, h = mount.clientHeight; if (!w || !h) return; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); };
    const observer = new ResizeObserver(resize); observer.observe(mount); resize();
    const down = (e: KeyboardEvent) => { keys.current.add(e.code); if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault(); };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 1000, .04); last = now; elapsed += dt; frame++;
      const xAxis = Number(keys.current.has('KeyD') || keys.current.has('ArrowRight')) - Number(keys.current.has('KeyA') || keys.current.has('ArrowLeft'));
      const zAxis = Number(keys.current.has('KeyS') || keys.current.has('ArrowDown')) - Number(keys.current.has('KeyW') || keys.current.has('ArrowUp'));
      const direction = new THREE.Vector3(xAxis, 0, zAxis);
      if (direction.lengthSq()) direction.normalize();
      active.root.position.x = clamp(active.root.position.x + direction.x * 6 * dt, -21.5, 21.5);
      active.root.position.z = clamp(active.root.position.z + direction.z * 6 * dt, -13.5, 13.5);
      if (direction.lengthSq()) active.root.rotation.y = Math.atan2(direction.x, direction.z);
      for (const actor of actors) {
        if (actor === active) continue;
        const chase = actor.team === 0 ? ball.position.clone() : new THREE.Vector3(-ball.position.x, ball.position.y, ball.position.z);
        const target = actor.team === 0 ? chase : chase;
        const dx = target.x - actor.root.position.x, dz = target.z - actor.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.6) {
          const pace = actor.speed * dt * (actor.team === 0 ? .55 : .48);
          actor.root.position.x += dx / dist * pace; actor.root.position.z += dz / dist * pace;
          actor.root.position.x = clamp(actor.root.position.x, -21.5, 21.5); actor.root.position.z = clamp(actor.root.position.z, -13.5, 13.5);
          actor.root.rotation.y = Math.atan2(dx, dz);
        }
        actor.root.position.y = Math.abs(Math.sin(elapsed * 7 + actor.root.userData.number)) * .035;
      }
      const near = active.root.position.distanceTo(ball.position);
      if ((kickRef.current || keys.current.has('Space')) && near < 2.1) {
        const aim = new THREE.Vector3(active.root.position.x < 0 ? 1 : -1, .13, (ball.position.z * -.12));
        ballVelocity.add(aim.normalize().multiplyScalar(17)); kickRef.current = false;
      }
      ball.position.addScaledVector(ballVelocity, dt);
      ballVelocity.multiplyScalar(Math.pow(.986, dt * 60));
      if (Math.abs(ball.position.z) > 14.4) { ball.position.z = clamp(ball.position.z, -14.4, 14.4); ballVelocity.z *= -.62; }
      if (Math.abs(ball.position.x) > 22.4 && Math.abs(ball.position.z) < 3.5) {
        const scoringTeam = ball.position.x > 0 ? 0 : 1;
        setScore(s => scoringTeam === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]);
        ball.position.set(0, .35, 0); ballVelocity.set(0, 0, 0);
        actors.forEach(a => a.root.position.set(a.homeX, 0, a.homeZ));
      } else if (Math.abs(ball.position.x) > 22.4) { ball.position.x = clamp(ball.position.x, -22.4, 22.4); ballVelocity.x *= -.65; }
      ball.position.y = .34 + Math.abs(Math.sin(elapsed * 8)) * Math.min(.2, ballVelocity.length() * .008);
      if (frame % 60 === 0) setClock(Math.floor(elapsed));
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    const id = requestAnimationFrame(animate);
    return () => { disposed = true; cancelAnimationFrame(id); observer.disconnect(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); renderer.dispose(); mount.removeChild(renderer.domElement); };
  }, []);

  return <section className="aurora-fc">
    <header className="afc-header"><button onClick={onBack} className="afc-back">← Ludo Live</button><div><span className="afc-kicker">NOVARIS SPORTS LAB</span><h1>AURORA <b>FC</b></h1></div><span className="afc-live">● EXHIBITION</span></header>
    <div className="afc-score"><span>BLUE XI</span><strong>{score[0]} : {score[1]}</strong><span>RED XI</span><small>{Math.floor(clock / 60).toString().padStart(2,'0')}:{(clock % 60).toString().padStart(2,'0')}</small></div>
    <div className="afc-stage"><div ref={mountRef} className="afc-canvas" /><div className="afc-overlay"><span>11 vs 11 · PROCEDURAL 3D PROTOTYPE</span><button onClick={() => setHelp(v => !v)}>{help ? 'Hide controls' : 'Controls'}</button></div></div>
    {help ? <div className="afc-help"><span>Move: WASD / Arrow keys</span><span>Kick: SPACE or tap KICK near ball</span><span>Mobile: use directional pad</span></div> : null}
    <div className="afc-mobile"><div className="afc-pad"><button onPointerDown={() => keys.current.add('KeyW')} onPointerUp={() => keys.current.delete('KeyW')} onPointerLeave={() => keys.current.delete('KeyW')}>↑</button><div><button onPointerDown={() => keys.current.add('KeyA')} onPointerUp={() => keys.current.delete('KeyA')} onPointerLeave={() => keys.current.delete('KeyA')}>←</button><button onPointerDown={() => keys.current.add('KeyS')} onPointerUp={() => keys.current.delete('KeyS')} onPointerLeave={() => keys.current.delete('KeyS')}>↓</button><button onPointerDown={() => keys.current.add('KeyD')} onPointerUp={() => keys.current.delete('KeyD')} onPointerLeave={() => keys.current.delete('KeyD')}>→</button></div></div><button className="afc-kick" onPointerDown={() => { kickRef.current = true; }}>KICK</button></div>
  </section>;
}
