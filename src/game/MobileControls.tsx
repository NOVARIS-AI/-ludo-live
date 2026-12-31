import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

export type TouchInput = { moveX: number; moveZ: number; sprint: boolean };
export type SkillDirection = { x: number; y: number };
export type MatchAction = 'pass' | 'shoot' | 'header' | 'through' | 'lob' | 'tackle' | 'slide' | 'switch' | 'skill' | 'doubleTouch' | 'roulette' | 'marseille' | 'elastico' | 'rainbow';
type Props = {
  onInputChange: (input: TouchInput) => void;
  onAction: (action: MatchAction, direction?: SkillDirection) => void;
  leftHanded: boolean;
  onToggleHandedness: () => void;
};

export default function MobileControls({ onInputChange, onAction, leftHanded, onToggleHandedness }: Props) {
  const pad = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const movement = useRef({ moveX: 0, moveZ: 0 });
  const sprintHeld = useRef(false);
  const tapTimer = useRef<number | null>(null);
  const pendingTap = useRef<MatchAction | null>(null);
  const skillPointer = useRef<{ id: number; x: number; y: number; points: {x:number;y:number}[] } | null>(null);
  const skillTapTimer = useRef<number | null>(null);
  const [stick, setStick] = useState({ x: 0, y: 0 });

  useEffect(() => () => {
    if (tapTimer.current !== null) window.clearTimeout(tapTimer.current);
    if (skillTapTimer.current !== null) window.clearTimeout(skillTapTimer.current);
  }, []);

  const updateStick = (clientX: number, clientY: number) => {
    const rect = pad.current?.getBoundingClientRect();
    if (!rect) return;
    const radius = Math.min(rect.width, rect.height) * 0.34;
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    const x = (dx * scale) / radius;
    const y = (dy * scale) / radius;
    const deadZone = 0.12;
    const magnitude = Math.hypot(x, y);
    const factor = magnitude < deadZone ? 0 : (magnitude - deadZone) / (1 - deadZone);
    const normalized = magnitude ? factor / magnitude : 0;
    const moveX = Math.max(-1, Math.min(1, x * normalized));
    const moveZ = Math.max(-1, Math.min(1, y * normalized));
    setStick({ x, y });
    movement.current = { moveX, moveZ };
    onInputChange({ moveX, moveZ, sprint: sprintHeld.current });
  };

  const releaseStick = () => {
    pointer.current = null;
    setStick({ x: 0, y: 0 });
    movement.current = { moveX: 0, moveZ: 0 };
    onInputChange({ moveX: 0, moveZ: 0, sprint: sprintHeld.current });
  };

  const doubleTapAction = (single: MatchAction, double: MatchAction) => {
    if (tapTimer.current !== null && pendingTap.current === single) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = null;
      pendingTap.current = null;
      onAction(double);
      return;
    }
    if (tapTimer.current !== null && pendingTap.current) {
      window.clearTimeout(tapTimer.current);
      onAction(pendingTap.current);
    }
    pendingTap.current = single;
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = null;
      pendingTap.current = null;
      onAction(single);
    }, 230);
  };

  const finishSkillGesture = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const gesture = skillPointer.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    skillPointer.current = null;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    const distance = Math.hypot(dx, dy);

    if (distance < 20) {
      if (skillTapTimer.current !== null) {
        window.clearTimeout(skillTapTimer.current);
        skillTapTimer.current = null;
        onAction('rainbow');
      } else {
        skillTapTimer.current = window.setTimeout(() => {
          skillTapTimer.current = null;
          onAction('skill', { x: 0, y: 0 });
        }, 250);
      }
      return;
    }

    if (skillTapTimer.current !== null) {
      window.clearTimeout(skillTapTimer.current);
      skillTapTimer.current = null;
      onAction('skill', { x: 0, y: 0 });
    }

    const points = [...gesture.points, {x:event.clientX,y:event.clientY}];
    const center = points.reduce((sum,p)=>({x:sum.x+p.x/points.length,y:sum.y+p.y/points.length}),{x:0,y:0});
    let rotation = 0;
    let previous: number | null = null;
    let maxRadius = 0;
    for (const point of points) {
      const px = point.x-center.x, py = point.y-center.y;
      const radius = Math.hypot(px,py);
      maxRadius = Math.max(maxRadius,radius);
      if(radius<7) continue;
      const angle = Math.atan2(py,px);
      if(previous!==null){
        let delta=angle-previous;
        while(delta>Math.PI) delta-=Math.PI*2;
        while(delta< -Math.PI) delta+=Math.PI*2;
        rotation+=delta;
      }
      previous=angle;
    }
    if(maxRadius>12 && Math.abs(rotation)>Math.PI*1.2){
      onAction(rotation>0?'roulette':'marseille');
    } else if(Math.abs(dx)>Math.abs(dy)*1.35){
      onAction('doubleTouch',{x:Math.sign(dx),y:0});
    } else if(dy< -18 && Math.abs(dx)>12){
      onAction('elastico',{x:Math.sign(dx),y:-1});
    } else {
      const length=Math.max(1,distance);
      onAction('skill',{x:dx/length,y:dy/length});
    }
  };

  return (
    <section className={'touch-controls' + (leftHanded ? ' left-handed' : '')} aria-label="Touch match controls">
      <div
        className="joystick-zone"
        ref={pad}
        onPointerDown={(event) => {
          if (pointer.current !== null) return;
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          updateStick(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (pointer.current === event.pointerId) updateStick(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          if (pointer.current === event.pointerId) releaseStick();
        }}
        onPointerCancel={releaseStick}
        onLostPointerCapture={releaseStick}
      >
        <div className="joystick-ring"><div className="joystick-knob" style={{ transform: 'translate(' + (stick.x * 31) + 'px,' + (stick.y * 31) + 'px)' }} /></div>
        <span className="control-caption">MOVE</span>
      </div>
      <div className="touch-actions">
        <button className="touch-switch" onClick={() => onAction('switch')} aria-label="Switch player">SWITCH</button>
        <div className="touch-action-row">
          <button className="touch-pass" onClick={() => doubleTapAction('pass', 'lob')}>PASS · 2× LOB</button>
          <button className="touch-shoot" onClick={() => doubleTapAction('shoot', 'header')}>SHOOT · 2× HEADER</button>
        </div>
        <div className="touch-action-row">
          <button className="touch-through" onClick={() => onAction('through')}>THROUGH</button>
          <button className="touch-lob" onClick={() => onAction('lob')}>LOB PASS</button>
        </div>
        <div className="touch-action-row">
          <button className="touch-sprint" onPointerDown={() => { sprintHeld.current = true; onInputChange({ ...movement.current, sprint: true }); }} onPointerUp={() => { sprintHeld.current = false; onInputChange({ ...movement.current, sprint: false }); }} onPointerCancel={() => { sprintHeld.current = false; onInputChange({ ...movement.current, sprint: false }); }}>SPRINT</button>
          <button className="touch-tackle" onClick={() => onAction('tackle')}>TACKLE</button>
          <button className="touch-slide" onClick={() => onAction('slide')}>SLIDE</button>
        </div>
        <button
          className="touch-skill"
          onPointerDown={(event) => {
            skillPointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, points:[{x:event.clientX,y:event.clientY}] };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event)=>{const active=skillPointer.current;if(active&&active.id===event.pointerId&&active.points.length<32)active.points.push({x:event.clientX,y:event.clientY});}}
          onPointerUp={finishSkillGesture}
          onPointerCancel={() => { skillPointer.current = null; }}
          onLostPointerCapture={() => { skillPointer.current = null; }}
          aria-label="Skill moves: tap step-over, double tap rainbow, swipe double touch or elastico, circle for roulette or Marseille turn"
        >
          SKILL MOVES <small>TAP: STEP-OVER · 2×: RAINBOW · SWIPE: DOUBLE TOUCH / ELASTICO · CIRCLE: ROULETTE</small>
        </button>
      </div>
      <button className="handedness-toggle" onClick={onToggleHandedness}> {leftHanded ? 'LEFT' : 'RIGHT'}-HANDED </button>
    </section>
  );
}
