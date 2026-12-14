'use client';

import React, {
  useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, forwardRef,
} from 'react';
import {
  geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects,
} from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import { cn } from '@/lib/utils';
import type { City, CountryInfo } from '@/lib/geo/countries';

export type CountryFeature = Feature<Geometry, { name: string }>;

export interface GlobeCountry {
  feature: CountryFeature;
  info?: CountryInfo;
}

export interface GlobeHandle {
  /** Spin the globe so a country faces the viewer and zoom to fit it. */
  focus: (feature: CountryFeature) => void;
  reset: () => void;
  zoomBy: (factor: number) => void;
}

interface GlobeProps {
  countries: GlobeCountry[];
  pins: City[];
  selectedId?: string | number;
  hoveredCode?: string;
  onHover: (country?: CountryInfo) => void;
  onSelect: (country: GlobeCountry) => void;
  onPin: (pin: City) => void;
  /** Spin fast at first, settling into the idle rotation (intro animation). */
  introSpin?: boolean;
  /** Countries (ISO alpha-2) to fill as visited. */
  highlightCodes?: string[];
  className?: string;
  ariaLabel: string;
  pinTitle: (pin: City) => string;
}

const SIZE = 600; // viewBox size; the SVG scales to its container
const R = SIZE / 2 - 8;
const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const IDLE_SPEED = 4; // degrees per second

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toDeg = 180 / Math.PI;

/** Angular radius (radians) that roughly encloses a country, for zoom-to-fit. */
function angularRadius(feature: CountryFeature, center: [number, number]) {
  const coords: number[][] = [];
  const walk = (c: unknown) => {
    if (Array.isArray(c) && typeof c[0] === 'number') coords.push(c as number[]);
    else if (Array.isArray(c)) c.forEach(walk);
  };
  walk((feature.geometry as { coordinates?: unknown }).coordinates);
  // Ignore far-flung territories (e.g. French Guiana) by using the 85th percentile.
  const distances = coords
    .map((p) => geoDistance(center, [p[0], p[1]]))
    .sort((a, b) => a - b);
  return distances[Math.floor(distances.length * 0.85)] ?? 0.2;
}

/**
 * Draggable, zoomable orthographic globe drawn in SVG. Rotation is applied by
 * writing path data directly each animation frame, so React only re-renders
 * when hover or selection changes.
 */
const Globe = forwardRef<GlobeHandle, GlobeProps>(({
  countries, pins, selectedId, hoveredCode, onHover, onSelect, onPin, introSpin = false,
  className, ariaLabel, pinTitle, highlightCodes,
}, ref) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const countryRefs = useRef(new Map<string, SVGPathElement>());
  const graticuleRef = useRef<SVGPathElement>(null);
  const pinRefs = useRef<(SVGGElement | null)[]>([]);
  const discRefs = useRef<(SVGCircleElement | null)[]>([]);

  // Mutable view state, read by the animation loop.
  const view = useRef({
    rotate: [-120, -20] as [number, number],
    zoom: 1,
    velocity: [introSpin ? 220 : 0, 0] as [number, number], // degrees per second
    target: null as null | { rotate: [number, number]; zoom: number },
    dragging: false,
    idle: true,
  });
  const [dragging, setDragging] = useState(false);
  const highlightSet = useMemo(() => new Set(highlightCodes ?? []), [highlightCodes]);

  const projection = useMemo(
    () => geoOrthographic().translate([SIZE / 2, SIZE / 2]).clipAngle(90).precision(0.6),
    [],
  );
  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const graticule = useMemo(() => geoGraticule10(), []);

  const draw = useCallback(() => {
    const { rotate, zoom } = view.current;
    projection.rotate([rotate[0], rotate[1], 0]).scale(R * zoom);
    countries.forEach(({ feature }) => {
      const el = countryRefs.current.get(String(feature.id ?? feature.properties.name));
      if (el) el.setAttribute('d', pathGen(feature) ?? '');
    });
    graticuleRef.current?.setAttribute('d', pathGen(graticule as GeoPermissibleObjects) ?? '');
    const center: [number, number] = [-rotate[0], -rotate[1]];
    pins.forEach((pin, i) => {
      const g = pinRefs.current[i];
      if (!g) return;
      const visible = geoDistance(center, [pin.lng, pin.lat]) < Math.PI / 2 - 0.05;
      const p = projection([pin.lng, pin.lat]);
      if (!visible || !p) { g.setAttribute('visibility', 'hidden'); return; }
      g.setAttribute('visibility', 'visible');
      g.setAttribute('transform', `translate(${p[0]},${p[1]})`);
    });
    // Ocean, highlight and atmosphere follow the zoom (index 0 is the atmosphere).
    discRefs.current.forEach((el, i) => el?.setAttribute('r', String(R * zoom * (i === 0 ? 1.14 : 1))));
  }, [countries, pins, pathGen, graticule, projection]);

  // Animation loop: idle spin, inertia after a drag, and eased moves to a target.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const v = view.current;
      if (v.target) {
        const ease = 1 - 0.0008 ** dt; // frame-rate independent easing
        const dLon = ((v.target.rotate[0] - v.rotate[0] + 540) % 360) - 180;
        const dLat = v.target.rotate[1] - v.rotate[1];
        v.rotate = [v.rotate[0] + dLon * ease, v.rotate[1] + dLat * ease];
        v.zoom += (v.target.zoom - v.zoom) * ease;
        if (Math.abs(dLon) < 0.05 && Math.abs(v.target.zoom - v.zoom) < 0.002) v.target = null;
      } else if (!v.dragging) {
        const speed = Math.hypot(v.velocity[0], v.velocity[1]);
        if (speed > 0.5) {
          v.rotate = [
            v.rotate[0] + v.velocity[0] * dt,
            clamp(v.rotate[1] + v.velocity[1] * dt, -80, 80),
          ];
          const decay = 0.12 ** dt;
          v.velocity = [v.velocity[0] * decay, v.velocity[1] * decay];
        } else if (v.idle) {
          v.rotate = [v.rotate[0] + IDLE_SPEED * dt, v.rotate[1]];
        }
      }
      draw();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [draw]);

  useImperativeHandle(ref, () => ({
    focus(feature) {
      const [lon, lat] = geoCentroid(feature);
      const radius = angularRadius(feature, [lon, lat]);
      const zoom = clamp(0.42 / Math.sin(Math.min(radius, 1.3)), MIN_ZOOM, 4);
      view.current.idle = false;
      view.current.velocity = [0, 0];
      view.current.target = { rotate: [-lon, clamp(-lat, -80, 80)], zoom };
    },
    reset() {
      view.current.idle = true;
      view.current.target = { rotate: [view.current.rotate[0], -20], zoom: 1 };
    },
    zoomBy(factor) {
      const v = view.current;
      const zoom = clamp(v.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      v.target = { rotate: [...v.rotate] as [number, number], zoom };
    },
  }), []);

  // Pointer handling: one pointer drags, two pointers pinch-zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({
    startX: 0, startY: 0, moved: 0, lastX: 0, lastY: 0, lastT: 0, pinch: 0,
  });

  function svgScale() {
    const rect = svgRef.current?.getBoundingClientRect();
    return rect ? SIZE / rect.width : 1;
  }

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = view.current;
    v.dragging = true;
    v.target = null;
    v.velocity = [0, 0];
    v.idle = false;
    setDragging(true);
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      moved: 0,
      lastX: e.clientX,
      lastY: e.clientY,
      lastT: performance.now(),
      pinch: 0,
    };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = view.current;
    const d = drag.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (d.pinch) v.zoom = clamp(v.zoom * (dist / d.pinch), MIN_ZOOM, MAX_ZOOM);
      d.pinch = dist;
      d.moved += 10;
      return;
    }
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    // Degrees per screen pixel so the surface tracks the pointer.
    const k = (svgScale() / (R * v.zoom)) * toDeg;
    v.rotate = [v.rotate[0] + dx * k, clamp(v.rotate[1] - dy * k, -80, 80)];
    const now = performance.now();
    const elapsed = Math.max(1, now - d.lastT) / 1000;
    v.velocity = [(dx * k) / elapsed, (-dy * k) / elapsed];
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.lastT = now;
  }

  function onPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) return;
    const v = view.current;
    v.dragging = false;
    setDragging(false);
    // Stale velocity (the pointer stopped before release) should not fling the globe.
    if (performance.now() - drag.current.lastT > 80) v.velocity = [0, 0];
    if (drag.current.moved < 6) {
      v.velocity = [0, 0];
      const el = document.elementFromPoint(e.clientX, e.clientY) as SVGElement | null;
      const pinIndex = el?.closest('[data-pin]')?.getAttribute('data-pin');
      if (pinIndex) { onPin(pins[Number(pinIndex)]); return; }
      const key = el?.getAttribute('data-country');
      const hit = countries.find(
        ({ feature }) => String(feature.id ?? feature.properties.name) === key,
      );
      if (hit?.info) onSelect(hit);
    }
  }

  // Wheel zooms; once fully zoomed out, scrolling down falls through to the page.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const onWheel = (e: WheelEvent) => {
      const v = view.current;
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      const next = clamp(v.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (next === v.zoom) return; // at a limit: let the page scroll
      e.preventDefault();
      v.target = null;
      v.zoom = next;
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={ariaLabel}
      className={cn('block touch-none select-none overflow-visible', dragging ? 'cursor-grabbing' : 'cursor-grab', className)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => onHover(undefined)}
    >
      <defs>
        <radialGradient id="globe-ocean" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="color-mix(in srgb, var(--holo-a) 34%, var(--globe-ocean-base))" />
          <stop offset="0.65" stopColor="color-mix(in srgb, var(--holo-b) 28%, var(--globe-ocean-base))" />
          <stop offset="1" stopColor="color-mix(in srgb, var(--holo-b) 50%, var(--background))" />
        </radialGradient>
        <radialGradient id="globe-shine" cx="32%" cy="26%" r="60%">
          <stop offset="0" stopColor="white" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="white" stopOpacity="0.05" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="globe-atmosphere" cx="50%" cy="50%" r="50%">
          <stop offset="0.82" stopColor="var(--holo-b)" stopOpacity="0" />
          <stop offset="0.9" stopColor="var(--holo-a)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--holo-c)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="globe-holo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--holo-a)" />
          <stop offset="0.5" stopColor="var(--holo-b)" />
          <stop offset="1" stopColor="var(--holo-c)" />
        </linearGradient>
        <filter id="globe-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Atmosphere halo and ocean */}
      <circle
        ref={(el) => { discRefs.current[0] = el; }}
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={R * 1.14}
        fill="url(#globe-atmosphere)"
      />
      <circle
        ref={(el) => { discRefs.current[1] = el; }}
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={R}
        fill="url(#globe-ocean)"
        stroke="color-mix(in srgb, var(--holo-b) 40%, transparent)"
        strokeWidth="1"
      />
      <path ref={graticuleRef} fill="none" stroke="var(--border)" strokeWidth="0.6" opacity="0.7" />

      {countries.map(({ feature, info }) => {
        const key = String(feature.id ?? feature.properties.name);
        const isSelected = selectedId !== undefined && feature.id === selectedId;
        const isHovered = !!info && info.code === hoveredCode;
        return (
          <path
            key={key}
            ref={(el) => {
              if (el) countryRefs.current.set(key, el);
              else countryRefs.current.delete(key);
            }}
            data-country={key}
            fill={isSelected || isHovered || (info && highlightSet.has(info.code))
              ? 'url(#globe-holo)'
              : 'var(--globe-land)'}
            stroke={isSelected ? 'white' : 'var(--globe-land-stroke)'}
            strokeWidth={isSelected ? 1.4 : 0.5}
            filter={isSelected ? 'url(#globe-glow)' : undefined}
            className={cn(
              'transition-[fill,opacity] duration-200',
              selectedId !== undefined && !isSelected && 'opacity-70',
            )}
            onPointerEnter={() => onHover(info)}
          />
        );
      })}

      {pins.map((pin, i) => (
        <g
          key={pin.name}
          ref={(el) => { pinRefs.current[i] = el; }}
          data-pin={i}
          className="cursor-pointer"
          visibility="hidden"
        >
          <title>{pinTitle(pin)}</title>
          <circle r="11" fill="var(--holo-c)" opacity="0.25">
            <animate attributeName="r" values="4;13;4" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.5;0;0.5" dur="2.4s" repeatCount="indefinite" />
          </circle>
          <circle r="4.5" fill="var(--holo-c)" stroke="white" strokeWidth="1.4" />
        </g>
      ))}

      {/* Specular highlight on top */}
      <circle
        ref={(el) => { discRefs.current[2] = el; }}
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={R}
        fill="url(#globe-shine)"
        pointerEvents="none"
      />
    </svg>
  );
});
Globe.displayName = 'Globe';

export default Globe;
