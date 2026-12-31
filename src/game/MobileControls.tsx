import { useRef, useState } from 'react';

export type TouchInput = { moveX: number; moveZ: number; sprint: boolean };
type Props = {
  onInputChange: (input: TouchInput) => void;
  onAction: (action: 'pass' | 'shoot' | 'tackle' | 'switch') => void;
  leftHanded: boolean;
  onToggleHandedness: () => void;
};

export default function MobileControls({ onInputChange, onAction, leftHanded, onToggleHandedness }: Props) {
  const pad = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const movement = useRef({ moveX: 0, moveZ: 0 });
  const sprintHeld = useRef(false);
  const [stick, setStick] = useState({ x: 0, y: 0 });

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
          <button className="touch-pass" onClick={() => onAction('pass')}>PASS</button>
          <button className="touch-shoot" onClick={() => onAction('shoot')}>SHOOT</button>
        </div>
        <div className="touch-action-row">
          <button className="touch-sprint" onPointerDown={() => { sprintHeld.current = true; onInputChange({ ...movement.current, sprint: true }); }} onPointerUp={() => { sprintHeld.current = false; onInputChange({ ...movement.current, sprint: false }); }} onPointerCancel={() => { sprintHeld.current = false; onInputChange({ ...movement.current, sprint: false }); }}>SPRINT</button>
          <button className="touch-tackle" onClick={() => onAction('tackle')}>TACKLE</button>
        </div>
      </div>
      <button className="handedness-toggle" onClick={onToggleHandedness}> {leftHanded ? 'LEFT' : 'RIGHT'}-HANDED </button>
    </section>
  );
}
