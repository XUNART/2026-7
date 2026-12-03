import React, { useEffect, useRef } from 'react';
import {
  CATEGORY_META,
  ElementData,
  getPhaseAtTemp,
} from '../data/elements';
import { ReactionRecipe } from '../data/reactions';

export type LabViewMode = 'matrix' | 'atom' | 'reaction' | 'codex';
export type AtomModelMode = 'quantum' | 'bohr' | 'phase';

interface ParticleCanvasProps {
  mode: LabViewMode;
  atomModel: AtomModelMode;
  selectedElement: ElementData;
  temperatureK: number;
  magneticField: boolean;
  activeReaction: ReactionRecipe | null;
  reactionReactants: [ElementData, ElementData];
  reactionTriggerId: number;
  hoverCoords: { x: number; y: number; color: string } | null;
  onPulseClick?: () => void;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  tx: number;
  ty: number;
  tz: number;
  size: number;
  alpha: number;
  hue: number;
  sat: number;
  light: number;
  role: 'nucleus-p' | 'nucleus-n' | 'cloud' | 'lattice' | 'ambient';
  seed: number;
  orbitalGroup: number;
}

interface TransientSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
  sat: number;
  light: number;
  trail: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

// Pre-render pinpoint micro-glow sprites by hue bucket for crisp 60fps additive drawing
function createGlowSprite(hue: number, sat: number, light: number): HTMLCanvasElement {
  const size = 32;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const half = size / 2;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `hsla(${hue}, ${sat}%, ${Math.min(98, light + 30)}%, 1)`);
    grad.addColorStop(0.14, `hsla(${hue}, ${sat}%, ${light}%, 0.78)`);
    grad.addColorStop(0.42, `hsla(${hue}, ${sat}%, ${light}%, 0.14)`);
    grad.addColorStop(1, `hsla(${hue}, ${sat}%, ${light}%, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({
  mode,
  atomModel,
  selectedElement,
  temperatureK,
  magneticField,
  activeReaction,
  reactionReactants,
  reactionTriggerId,
  hoverCoords,
  onPulseClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    mode,
    atomModel,
    selectedElement,
    temperatureK,
    magneticField,
    activeReaction,
    reactionReactants,
    hoverCoords,
  });
  stateRef.current = {
    mode,
    atomModel,
    selectedElement,
    temperatureK,
    magneticField,
    activeReaction,
    reactionReactants,
    hoverCoords,
  };

  const reactionPhaseRef = useRef<{
    active: boolean;
    elapsed: number;
    impacted: boolean;
    recipe: ReactionRecipe | null;
    reactants: [ElementData, ElementData];
  }>({
    active: false,
    elapsed: 0,
    impacted: false,
    recipe: null,
    reactants: reactionReactants,
  });

  const shockwavesRef = useRef<Shockwave[]>([]);
  const sparksRef = useRef<TransientSpark[]>([]);
  const cameraRef = useRef({
    rotX: 0.35,
    rotY: 0.4,
    targetRotX: 0.35,
    targetRotY: 0.4,
    zoom: 1,
    targetZoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  // Trigger reaction sequence whenever reactionTriggerId increments
  useEffect(() => {
    if (reactionTriggerId === 0) return;
    reactionPhaseRef.current = {
      active: true,
      elapsed: 0,
      impacted: false,
      recipe: stateRef.current.activeReaction,
      reactants: stateRef.current.reactionReactants,
    };
  }, [reactionTriggerId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spriteCache = new Map<string, HTMLCanvasElement>();
    const getSprite = (hue: number, sat: number, light: number) => {
      const hBucket = Math.round(hue / 15) * 15;
      const sBucket = Math.round(sat / 20) * 20;
      const lBucket = Math.round(light / 15) * 15;
      const key = `${hBucket}-${sBucket}-${lBucket}`;
      let spr = spriteCache.get(key);
      if (!spr) {
        spr = createGlowSprite(hBucket, sBucket, lBucket);
        spriteCache.set(key, spr);
      }
      return spr;
    };

    const TOTAL_PARTICLES = 1800;
    const particles: Particle[] = [];
    for (let i = 0; i < TOTAL_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 40 + Math.random() * 260;
      particles.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        z: (Math.random() - 0.5) * 240,
        vx: (Math.random() - 0.5) * 1.2,
        vy: (Math.random() - 0.5) * 1.2,
        vz: (Math.random() - 0.5) * 1.2,
        tx: 0,
        ty: 0,
        tz: 0,
        size: 0.75 + Math.random() * 0.9,
        alpha: 0.5 + Math.random() * 0.45,
        hue: 195,
        sat: 88,
        light: 64,
        role: i < 120 ? (i % 2 === 0 ? 'nucleus-p' : 'nucleus-n') : 'cloud',
        seed: Math.random() * Math.PI * 2,
        orbitalGroup: i % 6,
      });
    }

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      down: false,
    };

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawnBurst = (
      cx: number,
      cy: number,
      count: number,
      hue: number,
      secondaryHue: number,
      speedScale = 1,
      upwardBias = 0
    ) => {
      for (let i = 0; i < count; i++) {
        if (sparksRef.current.length > 900) break;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (2.5 + Math.random() * 9.5) * speedScale;
        const useSecondary = Math.random() > 0.55;
        sparksRef.current.push({
          x: cx,
          y: cy,
          z: (Math.random() - 0.5) * 80,
          vx: Math.sin(phi) * Math.cos(theta) * speed,
          vy: Math.sin(phi) * Math.sin(theta) * speed - upwardBias * (2 + Math.random() * 6),
          vz: Math.cos(phi) * speed * 0.7,
          life: 0,
          maxLife: 0.7 + Math.random() * 1.1,
          size: 0.9 + Math.random() * 1.4,
          hue: useSecondary ? secondaryHue : hue,
          sat: 92,
          light: 66,
          trail: true,
        });
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      pointer.x = px;
      pointer.y = py;
      pointer.active = true;
      pointer.down = true;
      cameraRef.current.dragging = true;
      cameraRef.current.lastX = px;
      cameraRef.current.lastY = py;

      const cur = stateRef.current;
      const catColor =
        cur.selectedElement.flameColor || CATEGORY_META[cur.selectedElement.category].color;
      shockwavesRef.current.push({
        x: px,
        y: py,
        radius: 6,
        maxRadius: 150,
        alpha: 0.55,
        color: catColor,
        lineWidth: 1.2,
      });

      const [h1, , ] = hexToHsl(catColor);
      if (cur.mode === 'atom') {
        spawnBurst(px - width / 2, py - height / 2, 26, h1, (h1 + 40) % 360, 0.55);
      }
      onPulseClick?.();
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      pointer.x = px;
      pointer.y = py;
      pointer.active = true;
      if (cameraRef.current.dragging) {
        const dx = px - cameraRef.current.lastX;
        const dy = py - cameraRef.current.lastY;
        cameraRef.current.targetRotY += dx * 0.008;
        cameraRef.current.targetRotX += dy * 0.008;
        cameraRef.current.lastX = px;
        cameraRef.current.lastY = py;
      }
    };

    const handlePointerUp = () => {
      pointer.down = false;
      cameraRef.current.dragging = false;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      pointer.down = false;
      cameraRef.current.dragging = false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (stateRef.current.mode !== 'atom') return;
      e.preventDefault();
      cameraRef.current.targetZoom = Math.max(
        0.55,
        Math.min(1.85, cameraRef.current.targetZoom - e.deltaY * 0.0009)
      );
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const {
        mode: curMode,
        atomModel: curAtomModel,
        selectedElement: el,
        temperatureK: tempK,
        magneticField: magOn,
        hoverCoords: hover,
      } = stateRef.current;

      const cam = cameraRef.current;
      if (!cam.dragging && curMode === 'atom') {
        cam.targetRotY += dt * 0.22;
      }
      cam.rotX += (cam.targetRotX - cam.rotX) * 0.1;
      cam.rotY += (cam.targetRotY - cam.rotY) * 0.1;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.12;

      const cosX = Math.cos(cam.rotX);
      const sinX = Math.sin(cam.rotX);
      const cosY = Math.cos(cam.rotY);
      const sinY = Math.sin(cam.rotY);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseScale = Math.min(width, height) * 0.34 * cam.zoom;

      const catHex = el.flameColor || CATEGORY_META[el.category].color;
      const [elHue, elSat, elLight] = hexToHsl(catHex);
      const specHue2 = el.spectralHues[1] ?? (elHue + 45) % 360;
      const phase = getPhaseAtTemp(el, tempK);
      const thermalRatio = Math.min(1.5, tempK / 4500);

      // Background fade with subtle trail persistence in atom/reaction modes
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = curMode === 'reaction' ? 'rgba(7, 9, 14, 0.26)' : 'rgba(7, 9, 14, 0.34)';
      ctx.fillRect(0, 0, width, height);

      // Subtle laboratory radial grid vignette
      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.65);
      bgGrad.addColorStop(0, `hsla(${elHue}, 70%, 45%, ${curMode === 'matrix' ? 0.05 : 0.1})`);
      bgGrad.addColorStop(1, 'rgba(7, 9, 14, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw subtle coordinate crosshairs in atom/reaction modes
      if (curMode === 'atom' || curMode === 'reaction') {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 260, cy);
        ctx.lineTo(cx + 260, cy);
        ctx.moveTo(cx, cy - 260);
        ctx.lineTo(cx, cy + 260);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(40, baseScale * 0.85), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Radioactive emitter
      if (curMode === 'atom' && el.radioactive && Math.random() < 0.28) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const isAlpha = Math.random() > 0.45;
        const spd = isAlpha ? 4.2 : 8.5;
        sparksRef.current.push({
          x: 0,
          y: 0,
          z: 0,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.sin(phi) * Math.sin(theta) * spd,
          vz: Math.cos(phi) * spd,
          life: 0,
          maxLife: isAlpha ? 1.2 : 0.75,
          size: isAlpha ? 1.8 : 1.0,
          hue: isAlpha ? 44 : 186,
          sat: 95,
          light: 68,
          trail: true,
        });
      }

      // Advance reaction simulation if active
      const rState = reactionPhaseRef.current;
      if (curMode === 'reaction' && rState.active) {
        rState.elapsed += dt;
        const rA = rState.reactants[0];
        const rB = rState.reactants[1];
        const colA = hexToHsl(rA.flameColor || CATEGORY_META[rA.category].color);
        const colB = hexToHsl(rB.flameColor || CATEGORY_META[rB.category].color);
        const rec = rState.recipe;
        const pHue = rec ? hexToHsl(rec.primaryColor)[0] : colA[0];
        const sHue = rec ? hexToHsl(rec.secondaryColor)[0] : colB[0];

        // Impact moment at t = 0.85s
        if (rState.elapsed >= 0.85 && !rState.impacted) {
          rState.impacted = true;
          shockwavesRef.current.push({
            x: cx,
            y: cy,
            radius: 8,
            maxRadius: Math.min(width, height) * 0.46,
            alpha: 0.95,
            color: rec?.primaryColor || '#38BDF8',
            lineWidth: 3.5,
          });
          shockwavesRef.current.push({
            x: cx,
            y: cy,
            radius: 4,
            maxRadius: Math.min(width, height) * 0.3,
            alpha: 0.85,
            color: rec?.secondaryColor || '#FACC15',
            lineWidth: 2,
          });

          const style = rec?.style || 'exothermic-burst';
          if (style === 'flame-fountain') {
            spawnBurst(0, 30, 260, pHue, sHue, 1.15, 0.95);
          } else if (style === 'nuclear-fission') {
            spawnBurst(0, 0, 320, 155, 190, 1.45, 0);
            setTimeout(() => {
              spawnBurst(-95, -45, 140, 165, 48, 1.1, 0);
              spawnBurst(95, 45, 140, 195, 48, 1.1, 0);
            }, 180);
          } else if (style === 'nuclear-fusion') {
            spawnBurst(0, 0, 360, 328, 46, 1.5, 0);
          } else {
            spawnBurst(0, 0, 280, pHue, sHue, 1.25, 0.1);
          }
        }

        // Continuous flame emission for flame-fountain
        if (
          rState.impacted &&
          rec?.style === 'flame-fountain' &&
          rState.elapsed < 6.5 &&
          Math.random() < 0.75
        ) {
          spawnBurst(
            (Math.random() - 0.5) * 30,
            60,
            8,
            pHue,
            sHue,
            0.7,
            1.15
          );
        }
      }

      // Compute nucleus count proportional to atomic number
      const nucleonCount = Math.min(180, Math.max(2, Math.round(el.number * 1.55)));
      const shellSum = el.shells.reduce((a, b) => a + b, 0);
      const valenceBlock = el.electronConfig.includes('f')
        ? 'f'
        : el.electronConfig.includes('d')
          ? 'd'
          : el.electronConfig.includes('p')
            ? 'p'
            : 's';

      // Update particle targets & velocities
      const latticeSide = Math.ceil(Math.cbrt(TOTAL_PARTICLES));
      const latticeSpacing = (baseScale * 1.15) / latticeSide;

      for (let i = 0; i < TOTAL_PARTICLES; i++) {
        const p = particles[i];

        if (curMode === 'matrix' || curMode === 'codex') {
          // Ambient shimmering cosmic field behind the periodic table
          const colWave = Math.sin(t * 0.45 + p.seed * 3 + i * 0.01);
          const rowWave = Math.cos(t * 0.35 + p.seed * 2 + i * 0.013);
          const gx = ((i % 45) / 44 - 0.5) * width * 0.96;
          const gy = (Math.floor(i / 45) / 33 - 0.5) * height * 0.92;
          p.tx = gx + colWave * (16 + thermalRatio * 48);
          p.ty = gy + rowWave * (16 + thermalRatio * 48);
          p.tz = Math.sin(t * 0.8 + p.seed) * 60;

          if (hover) {
            const hx = hover.x - cx;
            const hy = hover.y - cy;
            const dx = hx - p.x;
            const dy = hy - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 32000 && d2 > 4) {
              const pull = (1 - d2 / 32000) * 1.8;
              p.vx += (dx / Math.sqrt(d2)) * pull;
              p.vy += (dy / Math.sqrt(d2)) * pull;
              const [hh] = hexToHsl(hover.color);
              p.hue += (hh - p.hue) * 0.08;
            } else {
              p.hue += (elHue - p.hue) * 0.02;
            }
          } else {
            p.hue += ((i % 3 === 0 ? specHue2 : elHue) - p.hue) * 0.025;
          }

          p.vx += (p.tx - p.x) * (0.016 + thermalRatio * 0.01);
          p.vy += (p.ty - p.y) * (0.016 + thermalRatio * 0.01);
          p.vz += (p.tz - p.z) * 0.02;
          p.vx *= 0.88;
          p.vy *= 0.88;
          p.vz *= 0.88;
          p.x += p.vx;
          p.y += p.vy;
          p.z += p.vz;
          p.size = 0.65 + (i % 5 === 0 ? 0.55 : 0.15);
          p.alpha = curMode === 'codex' ? 0.18 : 0.28;
        } else if (curMode === 'atom') {
          if (curAtomModel === 'phase') {
            // Phase-driven physical simulation
            if (phase === 'solid') {
              const ix = i % latticeSide;
              const iy = Math.floor(i / latticeSide) % latticeSide;
              const iz = Math.floor(i / (latticeSide * latticeSide)) % latticeSide;
              const halfL = (latticeSide - 1) * 0.5;
              const vib = 1.5 + (tempK / Math.max(100, el.melt ?? 1400)) * 7.5;
              p.tx = (ix - halfL) * latticeSpacing + Math.sin(t * 14 + p.seed * 10) * vib;
              p.ty = (iy - halfL) * latticeSpacing + Math.cos(t * 13 + p.seed * 7) * vib;
              p.tz = (iz - halfL) * latticeSpacing + Math.sin(t * 11 + p.seed * 13) * vib;
              p.vx += (p.tx - p.x) * 0.14;
              p.vy += (p.ty - p.y) * 0.14;
              p.vz += (p.tz - p.z) * 0.14;
              p.vx *= 0.72;
              p.vy *= 0.72;
              p.vz *= 0.72;
              p.hue += (elHue - p.hue) * 0.06;
              p.light = 62;
            } else if (phase === 'liquid') {
              // Cohesive droplet convection
              const angle = p.seed * 6.28 + t * (1.2 + thermalRatio);
              const r = baseScale * (0.25 + 0.55 * ((i % 97) / 97));
              const swirlY = Math.sin(t * 2.2 + p.seed * 4) * baseScale * 0.42;
              p.tx = Math.cos(angle) * r * (0.85 + 0.2 * Math.sin(t + i));
              p.ty = swirlY + Math.sin(angle * 0.7) * 28;
              p.tz = Math.sin(angle) * r;
              p.vx += (p.tx - p.x) * 0.045;
              p.vy += (p.ty - p.y) * 0.045;
              p.vz += (p.tz - p.z) * 0.045;
              p.vx *= 0.86;
              p.vy *= 0.86;
              p.vz *= 0.86;
              p.hue += ((i % 4 === 0 ? specHue2 : elHue) - p.hue) * 0.06;
              p.light = 64;
            } else if (phase === 'gas') {
              // High-speed ballistic gas inside bounds
              const spdBoost = 1.6 + thermalRatio * 2.8;
              if (Math.hypot(p.vx, p.vy, p.vz) < 1.2) {
                p.vx = (Math.random() - 0.5) * 6 * spdBoost;
                p.vy = (Math.random() - 0.5) * 6 * spdBoost;
                p.vz = (Math.random() - 0.5) * 6 * spdBoost;
              }
              const bx = width * 0.44;
              const by = height * 0.42;
              const bz = 220;
              if (p.x > bx || p.x < -bx) p.vx *= -1;
              if (p.y > by || p.y < -by) p.vy *= -1;
              if (p.z > bz || p.z < -bz) p.vz *= -1;
              p.x = Math.max(-bx, Math.min(bx, p.x));
              p.y = Math.max(-by, Math.min(by, p.y));
              p.z = Math.max(-bz, Math.min(bz, p.z));
              p.hue += (elHue - p.hue) * 0.05;
              p.light = 66;
            } else {
              // Plasma state: ionized roaring streams & magnetic containment ring
              const theta = p.seed * 6.28 + t * (3.6 + (p.orbitalGroup % 3));
              const torusR = baseScale * (0.65 + (p.orbitalGroup / 6) * 0.35);
              const tubeR = baseScale * 0.24 * Math.sin(t * 4 + i * 0.1);
              p.tx = (torusR + tubeR * Math.cos(theta * 3)) * Math.cos(theta);
              p.ty = tubeR * Math.sin(theta * 3) + Math.sin(t * 6 + p.seed) * 18;
              p.tz = (torusR + tubeR * Math.cos(theta * 3)) * Math.sin(theta);
              p.vx += (p.tx - p.x) * 0.09;
              p.vy += (p.ty - p.y) * 0.09;
              p.vz += (p.tz - p.z) * 0.09;
              p.vx *= 0.85;
              p.vy *= 0.85;
              p.vz *= 0.85;
              const plasmaHue = i % 3 === 0 ? 190 : i % 3 === 1 ? 310 : elHue;
              p.hue += (plasmaHue - p.hue) * 0.08;
              p.light = 74;
            }
            p.x += p.vx;
            p.y += p.vy;
            p.z += p.vz;
            p.size = phase === 'plasma' ? 1.35 : 1.15;
            p.alpha = 0.85;
          } else {
            // Quantum cloud or Bohr shells
            const isNucleus = i < nucleonCount;
            if (isNucleus) {
              // Compact vibrating proton/neutron cluster
              const nucR = Math.min(26, 6 + Math.cbrt(el.number) * 3.5);
              const fib = (i + 0.5) / nucleonCount;
              const phi = Math.acos(1 - 2 * fib);
              const theta = Math.PI * (1 + Math.sqrt(5)) * i + t * 0.9;
              const r = nucR * Math.pow((i % 7) / 7, 0.33);
              const jitter = (1 + thermalRatio * 2.5) * 1.1;
              p.tx = r * Math.sin(phi) * Math.cos(theta) + Math.sin(t * 16 + i) * jitter;
              p.ty = r * Math.sin(phi) * Math.sin(theta) + Math.cos(t * 15 + i) * jitter;
              p.tz = r * Math.cos(phi);
              p.hue = i % 2 === 0 ? 14 : 204; // Coral protons, azure neutrons
              p.sat = 90;
              p.light = 66;
              p.size = 1.85;
              p.alpha = 0.95;
            } else if (curAtomModel === 'bohr') {
              // Assign particles along exact Bohr shells
              const shellIdx = (i - nucleonCount) % el.shells.length;
              const shellR = baseScale * (0.28 + (shellIdx / Math.max(1, el.shells.length - 1)) * 0.72);
              const tiltX = (shellIdx * 0.55) % Math.PI;
              const tiltZ = (shellIdx * 0.9) % Math.PI;
              const speed = (1.6 - shellIdx * 0.16) * (1 + thermalRatio * 0.8);
              const ang = (i * 0.37) + t * speed;
              const ox = Math.cos(ang) * shellR;
              const oy = Math.sin(ang) * shellR * Math.cos(tiltX);
              const oz = Math.sin(ang) * shellR * Math.sin(tiltX);
              p.tx = ox * Math.cos(tiltZ) - oy * Math.sin(tiltZ);
              p.ty = ox * Math.sin(tiltZ) + oy * Math.cos(tiltZ);
              p.tz = oz;
              p.hue += ((shellIdx === el.shells.length - 1 ? elHue : specHue2) - p.hue) * 0.08;
              p.sat = 88;
              p.light = 66;
              p.size = i - nucleonCount < shellSum ? 2.5 : 0.85;
              p.alpha = i - nucleonCount < shellSum ? 0.98 : 0.42;
            } else {
              // Quantum orbital lobes (s, p, d, f spherical harmonics approximation)
              const k = i - nucleonCount;
              const shellIdx = k % el.shells.length;
              const shellNorm = 0.28 + (shellIdx / Math.max(1, el.shells.length - 1)) * 0.74;
              const baseR = baseScale * shellNorm;
              const u = ((k * 0.6180339887) % 1) * Math.PI * 2 + t * (0.65 - shellIdx * 0.06);
              const v = Math.acos(1 - 2 * (((k * 0.381966) % 1) * 0.98 + 0.01));

              let lobeFactor = 1;
              if (valenceBlock === 'p' && shellIdx >= el.shells.length - 2) {
                const axis = k % 3;
                const dir =
                  axis === 0
                    ? Math.sin(v) * Math.cos(u)
                    : axis === 1
                      ? Math.sin(v) * Math.sin(u)
                      : Math.cos(v);
                lobeFactor = 0.35 + Math.abs(dir) * 1.15;
              } else if (valenceBlock === 'd' && shellIdx >= el.shells.length - 2) {
                lobeFactor = 0.3 + Math.abs(Math.sin(2 * v) * Math.cos(2 * u)) * 1.35;
              } else if (valenceBlock === 'f' && shellIdx >= el.shells.length - 2) {
                lobeFactor = 0.28 + Math.abs(Math.sin(3 * v) * Math.sin(2 * u)) * 1.45;
              } else {
                lobeFactor = 0.75 + 0.35 * Math.sin(u * 2 + t);
              }

              const r = baseR * lobeFactor * (0.88 + 0.16 * Math.sin(t * 2 + p.seed));
              p.tx = r * Math.sin(v) * Math.cos(u);
              p.ty = r * Math.sin(v) * Math.sin(u);
              p.tz = r * Math.cos(v);

              const targetHue = k % 5 === 0 ? specHue2 : elHue;
              p.hue += (targetHue - p.hue) * 0.08;
              p.sat = 90;
              p.light = 66;
              p.size = k < shellSum ? 2.3 : 0.95;
              p.alpha = k < shellSum ? 0.98 : 0.65;
            }

            // Magnetic field helical Lorentz pull
            if (magOn && !isNucleus) {
              p.ty += Math.sin(t * 4 + p.x * 0.03) * 18;
              p.tx *= 0.88;
              p.tz *= 0.88;
            }

            p.vx += (p.tx - p.x) * 0.095;
            p.vy += (p.ty - p.y) * 0.095;
            p.vz += (p.tz - p.z) * 0.095;
            p.vx *= 0.8;
            p.vy *= 0.8;
            p.vz *= 0.8;
            p.x += p.vx;
            p.y += p.vy;
            p.z += p.vz;
          }

          // Pointer electromagnetic disturbance
          if (pointer.active && !cameraRef.current.dragging) {
            const mx = pointer.x - cx;
            const my = pointer.y - cy;
            const dx = p.x - mx;
            const dy = p.y - my;
            const d2 = dx * dx + dy * dy;
            if (d2 < 14000 && d2 > 4) {
              const force = (1 - d2 / 14000) * (pointer.down ? 7.5 : 2.6);
              const dist = Math.sqrt(d2);
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }
        } else if (curMode === 'reaction') {
          const rA = rState.reactants[0];
          const rB = rState.reactants[1];
          const [hA] = hexToHsl(rA.flameColor || CATEGORY_META[rA.category].color);
          const [hB] = hexToHsl(rB.flameColor || CATEGORY_META[rB.category].color);
          const rec = rState.recipe;
          const isLeft = i % 2 === 0;

          if (!rState.active) {
            // Pre-launch twin reactant orbital clouds on left and right poles
            const sideX = isLeft ? -width * 0.22 : width * 0.22;
            const ang = p.seed * 6.28 + t * (isLeft ? 2.1 : -2.1);
            const r = 40 + (i % 65);
            p.tx = sideX + Math.cos(ang) * r;
            p.ty = Math.sin(ang) * r * 0.75;
            p.tz = Math.sin(ang * 1.7) * 50;
            p.hue += ((isLeft ? hA : hB) - p.hue) * 0.1;
            p.size = 1.25;
            p.alpha = 0.85;
            p.vx += (p.tx - p.x) * 0.08;
            p.vy += (p.ty - p.y) * 0.08;
            p.vz += (p.tz - p.z) * 0.08;
            p.vx *= 0.84;
            p.vy *= 0.84;
            p.vz *= 0.84;
          } else if (rState.elapsed < 0.85) {
            // Acceleration & convergence phase
            const prog = rState.elapsed / 0.85;
            const ease = prog * prog;
            const startX = isLeft ? -width * 0.25 : width * 0.25;
            const centerX = startX * (1 - ease);
            const r = (1 - ease * 0.72) * (35 + (i % 55));
            const ang = p.seed * 6.28 + t * (4 + prog * 10);
            p.tx = centerX + Math.cos(ang) * r;
            p.ty = Math.sin(ang) * r * 0.7;
            p.tz = Math.sin(ang * 2) * 40;
            p.hue += ((isLeft ? hA : hB) - p.hue) * 0.15;
            p.size = 1.4;
            p.alpha = 0.95;
            p.vx += (p.tx - p.x) * 0.22;
            p.vy += (p.ty - p.y) * 0.22;
            p.vz += (p.tz - p.z) * 0.22;
            p.vx *= 0.78;
            p.vy *= 0.78;
            p.vz *= 0.78;
          } else {
            // Post-impact product state
            const postT = rState.elapsed - 0.85;
            const pHue = rec ? hexToHsl(rec.primaryColor)[0] : hA;
            const sHue = rec ? hexToHsl(rec.secondaryColor)[0] : hB;
            const style = rec?.style || 'exothermic-burst';

            if (style === 'ionic-lattice' || style === 'crystal-press') {
              // Snap into a rotating 3D crystalline cube/diamond lattice
              const side = Math.ceil(Math.cbrt(TOTAL_PARTICLES));
              const sp = (baseScale * 0.95) / side;
              const ix = i % side;
              const iy = Math.floor(i / side) % side;
              const iz = Math.floor(i / (side * side)) % side;
              const halfL = (side - 1) * 0.5;
              const lx = (ix - halfL) * sp;
              const ly = (iy - halfL) * sp;
              const lz = (iz - halfL) * sp;
              const rot = postT * 0.55;
              p.tx = lx * Math.cos(rot) - lz * Math.sin(rot);
              p.ty = ly;
              p.tz = lx * Math.sin(rot) + lz * Math.cos(rot);
              p.hue += (((ix + iy + iz) % 2 === 0 ? pHue : sHue) - p.hue) * 0.12;
              p.size = 1.3;
              p.alpha = 0.92;
            } else if (style === 'flame-fountain') {
              // Ascending plasma flame cone
              const hNorm = (i % 100) / 100;
              const rise = ((hNorm + postT * 0.9) % 1);
              const spread = 24 + rise * 135;
              const ang = p.seed * 6.28 + postT * 3.5;
              p.tx = Math.cos(ang) * spread * (0.4 + 0.6 * Math.sin(p.seed * 9));
              p.ty = 110 - rise * Math.min(height * 0.68, 360);
              p.tz = Math.sin(ang) * spread * 0.6;
              p.hue += ((rise < 0.45 ? pHue : sHue) - p.hue) * 0.15;
              p.size = 1.65 * (1 - rise * 0.45);
              p.alpha = 1 - rise * 0.65;
            } else if (style === 'nuclear-fission') {
              // Dual fission lobes + fast chain orbitals
              const lobe = i % 3;
              const centerShift = lobe === 0 ? -120 : lobe === 1 ? 120 : 0;
              const r = lobe === 2 ? baseScale * 1.05 : 65;
              const ang = p.seed * 6.28 + postT * (lobe === 2 ? 5.5 : 2.8);
              p.tx = centerShift + Math.cos(ang) * r;
              p.ty = Math.sin(ang * 1.3) * r * 0.7;
              p.tz = Math.sin(ang) * 70;
              p.hue += ((lobe === 2 ? 48 : lobe === 0 ? pHue : sHue) - p.hue) * 0.12;
              p.size = 1.4;
              p.alpha = 0.92;
            } else {
              // Swirling harmonized compound core (H2O, AuHg, Fusion)
              const ang = p.seed * 6.28 + postT * (style === 'nuclear-fusion' ? 4.2 : 1.8);
              const r = (45 + (i % 125)) * (style === 'nuclear-fusion' ? 1.15 : 0.95);
              p.tx = Math.cos(ang) * r;
              p.ty = Math.sin(ang) * r * 0.68 + Math.sin(ang * 2 + postT) * 28;
              p.tz = Math.sin(ang * 1.5) * 80;
              p.hue += ((isLeft ? pHue : sHue) - p.hue) * 0.1;
              p.size = 1.35;
              p.alpha = 0.9;
            }

            p.vx += (p.tx - p.x) * 0.085;
            p.vy += (p.ty - p.y) * 0.085;
            p.vz += (p.tz - p.z) * 0.085;
            p.vx *= 0.84;
            p.vy *= 0.84;
            p.vz *= 0.84;
          }

          p.x += p.vx;
          p.y += p.vy;
          p.z += p.vz;
        }
      }

      // Draw additive particles
      ctx.globalCompositeOperation = 'lighter';
      const focal = 680;

      // In Bohr mode, draw subtle crisp 3D orbital rings first
      if (curMode === 'atom' && curAtomModel === 'bohr') {
        el.shells.forEach((_, idx) => {
          const shellR = baseScale * (0.28 + (idx / Math.max(1, el.shells.length - 1)) * 0.72);
          const tiltX = (idx * 0.55) % Math.PI;
          const tiltZ = (idx * 0.9) % Math.PI;
          ctx.beginPath();
          const steps = 64;
          for (let s = 0; s <= steps; s++) {
            const ang = (s / steps) * Math.PI * 2;
            const ox = Math.cos(ang) * shellR;
            const oy = Math.sin(ang) * shellR * Math.cos(tiltX);
            const oz = Math.sin(ang) * shellR * Math.sin(tiltX);
            const rx = ox * Math.cos(tiltZ) - oy * Math.sin(tiltZ);
            const ry = ox * Math.sin(tiltZ) + oy * Math.cos(tiltZ);
            const rz = oz;

            // Camera rotation
            const y1 = ry * cosX - rz * sinX;
            const z1 = ry * sinX + rz * cosX;
            const x2 = rx * cosY + z1 * sinY;
            const z2 = -rx * sinY + z1 * cosY;

            const scale = focal / (focal + z2 + 240);
            const sx = cx + x2 * scale;
            const sy = cy + y1 * scale;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle =
            idx === el.shells.length - 1
              ? `hsla(${elHue}, 85%, 65%, 0.24)`
              : 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      for (let i = 0; i < TOTAL_PARTICLES; i++) {
        const p = particles[i];
        let sx: number;
        let sy: number;
        let drawR: number;

        if (curMode === 'atom') {
          const y1 = p.y * cosX - p.z * sinX;
          const z1 = p.y * sinX + p.z * cosX;
          const x2 = p.x * cosY + z1 * sinY;
          const z2 = -p.x * sinY + z1 * cosY;
          const persp = focal / Math.max(120, focal + z2 + 240);
          sx = cx + x2 * persp;
          sy = cy + y1 * persp;
          drawR = p.size * persp * 1.55;
        } else {
          const persp = focal / Math.max(120, focal + p.z + 200);
          sx = cx + p.x * persp;
          sy = cy + p.y * persp;
          drawR = p.size * persp * 1.5;
        }

        if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
        const spr = getSprite(p.hue, p.sat, p.light);
        ctx.globalAlpha = Math.max(0.08, Math.min(1, p.alpha));
        ctx.drawImage(spr, sx - drawR, sy - drawR, drawR * 2, drawR * 2);
      }

      // Update & draw transient sparks (radioactive rays, bursts, flame plumes)
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        const prevX = sp.x;
        const prevY = sp.y;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.z += sp.vz;
        sp.vx *= 0.97;
        sp.vy *= 0.97;
        sp.vz *= 0.97;

        const lifeRatio = 1 - sp.life / sp.maxLife;
        const persp = focal / Math.max(120, focal + sp.z + 200);
        const sx = cx + sp.x * persp;
        const sy = cy + sp.y * persp;
        const px = cx + prevX * persp;
        const py = cy + prevY * persp;

        if (sp.trail) {
          ctx.globalAlpha = lifeRatio * 0.65;
          ctx.strokeStyle = `hsl(${sp.hue}, ${sp.sat}%, ${sp.light}%)`;
          ctx.lineWidth = Math.max(0.6, sp.size * 0.35 * persp);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }

        const spr = getSprite(sp.hue, sp.sat, sp.light);
        const r = sp.size * persp * (1.0 + lifeRatio * 0.8);
        ctx.globalAlpha = lifeRatio;
        ctx.drawImage(spr, sx - r, sy - r, r * 2, r * 2);
      }

      // Update & draw shockwaves
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.radius += (sw.maxRadius - sw.radius) * 0.14;
        sw.alpha *= 0.92;
        if (sw.alpha < 0.02) {
          shockwavesRef.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.lineWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [onPulseClick]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 h-full w-full block ${
        mode === 'atom' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
      }`}
      aria-label="三维粒子元素模拟画布"
    />
  );
};
