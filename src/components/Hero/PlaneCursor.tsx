'use client';

import React, {
  useEffect, useRef, useState, type RefObject,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface Shot {
  id: number;
  x: number;
  y: number;
  angle: number;
}

function PaperPlane({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="cursor-plane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--holo-a)" />
          <stop offset="0.5" stopColor="var(--holo-b)" />
          <stop offset="1" stopColor="var(--holo-c)" />
        </linearGradient>
      </defs>
      {/* Nose points right (0°) so rotation follows the movement angle. */}
      <path d="M22 12 L2 3 L6 12 L2 21 Z" fill="url(#cursor-plane)" stroke="white" strokeWidth="1" strokeLinejoin="round" />
      <path d="M6 12 L22 12" stroke="white" strokeOpacity="0.8" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Replaces the pointer with a paper plane that banks toward where it is heading
 * while over `areaRef`; clicking launches a plane in that direction.
 * Disabled for touch input and reduced-motion users.
 */
export default function PlaneCursor({ areaRef }: { areaRef: RefObject<HTMLElement | null> }) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const state = useRef({
    x: 0, y: 0, angle: -30, targetAngle: -30, lastX: 0, lastY: 0,
  });

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return undefined;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return undefined;

    let frame = 0;
    const render = () => {
      const s = state.current;
      // Ease the heading so the plane banks smoothly instead of snapping.
      const delta = ((s.targetAngle - s.angle + 540) % 360) - 180;
      s.angle += delta * 0.18;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate(${s.x - 13}px, ${s.y - 13}px) rotate(${s.angle}deg)`;
      }
      frame = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const s = state.current;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      if (Math.hypot(dx, dy) > 3) {
        s.targetAngle = Math.atan2(dy, dx) * (180 / Math.PI);
        s.lastX = e.clientX;
        s.lastY = e.clientY;
      }
      s.x = e.clientX;
      s.y = e.clientY;
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      Object.assign(state.current, {
        x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY,
      });
      setActive(true);
    };
    const onLeave = () => setActive(false);
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const s = state.current;
      const id = performance.now();
      setShots((list) => [...list.slice(-5), {
        id, x: s.x, y: s.y, angle: s.angle,
      }]);
    };

    area.addEventListener('pointermove', onMove);
    area.addEventListener('pointerenter', onEnter);
    area.addEventListener('pointerleave', onLeave);
    area.addEventListener('pointerdown', onDown);
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener('pointermove', onMove);
      area.removeEventListener('pointerenter', onEnter);
      area.removeEventListener('pointerleave', onLeave);
      area.removeEventListener('pointerdown', onDown);
    };
  }, [areaRef]);

  return (
    <>
      {active && (
        <style>{'[data-plane-cursor], [data-plane-cursor] * { cursor: none !important; }'}</style>
      )}
      <div
        ref={cursorRef}
        className="pointer-events-none fixed left-[0] top-[0] z-[3000] drop-shadow-[0_2px_6px_rgb(0_0_0/0.3)]"
        style={{ opacity: active ? 1 : 0, transition: 'opacity 0.15s' }}
      >
        <PaperPlane />
      </div>
      <AnimatePresence>
        {shots.map((shot) => {
          const rad = (shot.angle * Math.PI) / 180;
          const distance = 220;
          return (
            <React.Fragment key={shot.id}>
              {/* The launched plane flies off along the current heading. */}
              <motion.div
                className="pointer-events-none fixed left-[0] top-[0] z-[2999]"
                initial={{
                  x: shot.x - 11, y: shot.y - 11, rotate: shot.angle, opacity: 1, scale: 0.9,
                }}
                animate={{
                  x: shot.x - 11 + Math.cos(rad) * distance,
                  y: shot.y - 11 + Math.sin(rad) * distance,
                  opacity: 0,
                  scale: 0.5,
                }}
                transition={{ duration: 0.7, ease: [0.2, 0.7, 0.3, 1] }}
                onAnimationComplete={() => setShots((list) => list.filter((s) => s.id !== shot.id))}
              >
                <PaperPlane size={22} />
              </motion.div>
              {/* Ripple where it was launched. */}
              <motion.span
                className="pointer-events-none fixed z-[2998] rounded-full border-2 border-solid border-[var(--holo-b)]"
                style={{
                  left: shot.x - 20, top: shot.y - 20, width: 40, height: 40,
                }}
                initial={{ scale: 0.2, opacity: 0.9 }}
                animate={{ scale: 1.6, opacity: 0 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              />
            </React.Fragment>
          );
        })}
      </AnimatePresence>
    </>
  );
}
