import React, { useRef, useState } from 'react';
import { Gamepad2, MousePointerClick, Move } from 'lucide-react';

export function MobileControls({ joystickRef, hideHints = false }) {
  const padRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [showPad, setShowPad] = useState(true);
  const pointerIdRef = useRef(null);

  const MAX_RADIUS = 26;

  const updateStick = (clientX, clientY) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    if (joystickRef?.current) {
      joystickRef.current.x = dx / MAX_RADIUS;
      joystickRef.current.y = dy / MAX_RADIUS;
    }
  };

  const resetStick = () => {
    setActive(false);
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    if (joystickRef?.current) {
      joystickRef.current.x = 0;
      joystickRef.current.y = 0;
    }
  };

  return (
    <>
      {/* Compact Virtual Joystick (Navy + Cream + Coral) */}
      <div className="pointer-events-auto fixed bottom-4 left-4 z-20 flex flex-col items-start gap-1.5">
        {showPad ? (
          <div className="flex flex-col items-center gap-1">
            <div
              ref={padRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                pointerIdRef.current = e.pointerId;
                setActive(true);
                updateStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!active || pointerIdRef.current !== e.pointerId) return;
                updateStick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (pointerIdRef.current === e.pointerId) resetStick();
              }}
              onPointerCancel={resetStick}
              className="w-20 h-20 rounded-full hotel-panel relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              aria-label="Virtual Movement Joystick"
            >
              <div className="w-12 h-12 rounded-full border border-dashed border-[#14213D]/25 pointer-events-none" />
              <div
                style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
                className="w-8 h-8 rounded-full bg-[#14213D] border-2 border-[#E06D53] shadow pointer-events-none transition-transform duration-75"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowPad(false)}
              className="text-[12px] text-[#525E75] hover:text-[#14213D] px-2 py-0.5 rounded-md bg-[#FAF6F0]/90 border border-[#14213D]/15 cursor-pointer"
            >
              Hide
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowPad(true)}
            className="hotel-pill px-3 py-1.5 rounded-lg text-[12px] text-[#14213D] flex items-center gap-1.5 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-[#E06D53]" />
            Joystick
          </button>
        )}
      </div>

      {/* Subtle Navigation Hints */}
      {!hideHints && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-10 hidden xl:flex items-center gap-3 hotel-pill rounded-lg px-3.5 py-1.5 text-[12px] text-[#525E75]">
          <span className="flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-[#E06D53]" />
            <span className="text-[#14213D] font-medium">WASD</span> / Joystick Move
          </span>
          <span className="text-[#E06D53]/60">•</span>
          <span className="flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-[#E06D53]" />
            <span className="text-[#14213D] font-medium">Drag</span> Look ·{' '}
            <span className="text-[#14213D] font-medium">Click Floor</span> Walk ·{' '}
            <span className="text-[#14213D] font-medium">Click Table/Chair</span> Reserve
          </span>
        </div>
      )}
    </>
  );
}
