import React, { useRef, useState } from 'react';
import { Hand, Sparkles, Wind } from 'lucide-react';

interface MobileControlsProps {
  canInteract: boolean;
  onJoystick: (x: number, y: number) => void;
  onSprint: (active: boolean) => void;
  onInteract: () => void;
  onWave: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  canInteract,
  onJoystick,
  onSprint,
  onInteract,
  onWave,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintOn, setSprintOn] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setKnob({ x: kx, y: ky });
    onJoystick(kx / maxR, ky / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <div className="absolute inset-x-0 bottom-3 px-3 flex items-end justify-between pointer-events-none [@media(pointer:fine)]:hidden z-10">
      {/* Left Virtual Joystick */}
      <div
        ref={baseRef}
        className="w-20 h-20 rounded-full border relative pointer-events-auto touch-none-zone flex items-center justify-center"
        style={{
          backgroundColor: 'rgba(11, 18, 32, 0.52)',
          borderColor: 'rgba(233, 185, 110, 0.35)',
        }}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
      >
        <div
          className="w-7 h-7 rounded-full bg-[#e9b96e]/85 border-2 border-[#141c2c]"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Touch Action Buttons */}
      <div className="flex items-end gap-1.5 pointer-events-auto">
        <button
          type="button"
          aria-label="Wave"
          onClick={onWave}
          className="w-9 h-9 rounded-full border flex items-center justify-center text-[#f7f1e7]"
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.72)',
            borderColor: 'rgba(233, 185, 110, 0.35)',
          }}
        >
          <Hand className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Sprint"
          aria-pressed={sprintOn}
          onClick={() => {
            const next = !sprintOn;
            setSprintOn(next);
            onSprint(next);
          }}
          className={`w-9 h-9 rounded-full border flex items-center justify-center ${
            sprintOn
              ? 'bg-[#e9b96e] text-[#141c2c] border-[#e9b96e]'
              : 'text-[#f7f1e7] border-[#e9b96e]/35'
          }`}
          style={sprintOn ? undefined : { backgroundColor: 'rgba(11, 18, 32, 0.72)' }}
        >
          <Wind className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Interact"
          onClick={onInteract}
          className={`w-11 h-11 rounded-full border flex items-center justify-center font-semibold text-xs ${
            canInteract
              ? 'bg-[#e9b96e] text-[#141c2c] border-[#f4d498]'
              : 'text-[#f7f1e7] border-[#e9b96e]/35'
          }`}
          style={canInteract ? undefined : { backgroundColor: 'rgba(11, 18, 32, 0.72)' }}
        >
          <Sparkles className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
