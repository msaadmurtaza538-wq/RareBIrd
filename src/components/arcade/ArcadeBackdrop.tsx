import { useEffect, useRef, useState } from 'react';

export type SkyMood = 'home' | 'lobby' | 'countdown' | 'playing' | 'urgent' | 'reveal' | 'finished';

interface ArcadeBackdropProps {
  mood?: SkyMood;
}

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Drifter {
  x: number;
  y: number;
  vy: number;
  vx: number;
  rot: number;
  vRot: number;
  size: number;
  kind: 'feather-cyan' | 'feather-pink' | 'gem-gold' | 'spark';
  phase: number;
}

interface Firework {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface BokehOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  phase: number;
}

function getMoodPalette(mood: SkyMood) {
  switch (mood) {
    case 'urgent':
      return {
        auroraA: 'rgba(255, 61, 165, 0.28)',
        auroraB: 'rgba(255, 94, 77, 0.22)',
        auroraC: 'rgba(255, 200, 61, 0.16)',
        cloudRimA: '#FF3DA5',
        cloudRimB: '#FFC83D',
        cloudRimC: '#FF1766',
        speedMult: 2.8,
        bgGrad:
          'radial-gradient(ellipse 95% 60% at 50% -10%, rgba(168, 22, 92, 0.72) 0%, rgba(20, 11, 46, 0) 65%), radial-gradient(circle at 12% 30%, rgba(255, 61, 165, 0.28) 0%, transparent 45%), radial-gradient(circle at 88% 25%, rgba(255, 200, 61, 0.2) 0%, transparent 44%), linear-gradient(180deg, #2B0A3E 0%, #190933 55%, #0C041D 100%)',
      };
    case 'countdown':
      return {
        auroraA: 'rgba(34, 225, 255, 0.3)',
        auroraB: 'rgba(255, 61, 165, 0.28)',
        auroraC: 'rgba(255, 200, 61, 0.24)',
        cloudRimA: '#22E1FF',
        cloudRimB: '#FFC83D',
        cloudRimC: '#FF3DA5',
        speedMult: 3.4,
        bgGrad:
          'radial-gradient(circle at 50% 45%, rgba(110, 40, 210, 0.65) 0%, rgba(20, 11, 46, 0) 68%), radial-gradient(circle at 18% 20%, rgba(34, 225, 255, 0.28) 0%, transparent 42%), radial-gradient(circle at 82% 80%, rgba(255, 61, 165, 0.28) 0%, transparent 42%), linear-gradient(180deg, #1F0F52 0%, #140B2E 52%, #0B0520 100%)',
      };
    case 'reveal':
    case 'finished':
      return {
        auroraA: 'rgba(255, 200, 61, 0.24)',
        auroraB: 'rgba(34, 225, 255, 0.22)',
        auroraC: 'rgba(255, 61, 165, 0.22)',
        cloudRimA: '#FFC83D',
        cloudRimB: '#22E1FF',
        cloudRimC: '#FF66B8',
        speedMult: 1.5,
        bgGrad:
          'radial-gradient(ellipse 95% 58% at 50% -10%, rgba(124, 58, 237, 0.72) 0%, rgba(20, 11, 46, 0) 64%), radial-gradient(circle at 22% 24%, rgba(255, 200, 61, 0.22) 0%, transparent 42%), radial-gradient(circle at 82% 20%, rgba(34, 225, 255, 0.2) 0%, transparent 44%), linear-gradient(180deg, #211152 0%, #140B2E 52%, #0C0620 100%)',
      };
    case 'playing':
      return {
        auroraA: 'rgba(34, 225, 255, 0.24)',
        auroraB: 'rgba(139, 92, 246, 0.24)',
        auroraC: 'rgba(255, 61, 165, 0.18)',
        cloudRimA: '#22E1FF',
        cloudRimB: '#A78BFA',
        cloudRimC: '#FF3DA5',
        speedMult: 1.75,
        bgGrad:
          'radial-gradient(ellipse 95% 58% at 50% -10%, rgba(76, 40, 198, 0.76) 0%, rgba(20, 11, 46, 0) 64%), radial-gradient(circle at 12% 24%, rgba(34, 225, 255, 0.24) 0%, transparent 42%), radial-gradient(circle at 88% 20%, rgba(255, 61, 165, 0.22) 0%, transparent 44%), linear-gradient(180deg, #1B104B 0%, #130A2E 52%, #0B0520 100%)',
      };
    case 'lobby':
    case 'home':
    default:
      return {
        auroraA: 'rgba(34, 225, 255, 0.2)',
        auroraB: 'rgba(139, 92, 246, 0.22)',
        auroraC: 'rgba(255, 61, 165, 0.18)',
        cloudRimA: '#22E1FF',
        cloudRimB: '#C4B5FD',
        cloudRimC: '#FF3DA5',
        speedMult: 1,
        bgGrad:
          'radial-gradient(ellipse 95% 58% at 50% -10%, rgba(92, 42, 188, 0.8) 0%, rgba(20, 11, 46, 0) 64%), radial-gradient(circle at 12% 24%, rgba(34, 225, 255, 0.22) 0%, transparent 42%), radial-gradient(circle at 88% 20%, rgba(255, 61, 165, 0.24) 0%, transparent 44%), linear-gradient(180deg, #1E104A 0%, #140B2E 52%, #0C0620 100%)',
      };
  }
}

export function ArcadeBackdrop({ mood = 'home' }: ArcadeBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moodRef = useRef<SkyMood>(mood);
  moodRef.current = mood;

  const palette = getMoodPalette(mood);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isLowEnd =
      (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 4) <= 2) ||
      width < 640;

    const starPalette = ['#FFFFFF', '#B9F5FF', '#FFD1EA', '#FFE594', '#D8B4FE'];
    const starCount = isLowEnd ? 48 : 95;
    const stars: Star[] = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0.25 + Math.random() * 0.85,
      r: i % 8 === 0 ? 2.4 : i % 4 === 0 ? 1.7 : 1.1,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 1.1 + Math.random() * 2.2,
      color: starPalette[i % starPalette.length],
    }));

    const drifterCount = isLowEnd ? 7 : 15;
    const kinds: Drifter['kind'][] = ['feather-cyan', 'feather-pink', 'gem-gold', 'spark'];
    const drifters: Drifter[] = Array.from({ length: drifterCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 14 + Math.random() * 24,
      vx: (Math.random() - 0.5) * 14,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.9,
      size: kinds[i % kinds.length] === 'spark' ? 5 : kinds[i % kinds.length] === 'gem-gold' ? 9 : 14,
      kind: kinds[i % kinds.length],
      phase: Math.random() * Math.PI * 2,
    }));

    const bokehCount = isLowEnd ? 6 : 11;
    const bokehColors = ['#22E1FF', '#FF3DA5', '#8B5CF6', '#FFC83D'];
    const bokehOrbs: BokehOrb[] = Array.from({ length: bokehCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.85,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 10,
      r: 55 + Math.random() * (isLowEnd ? 55 : 105),
      color: bokehColors[i % bokehColors.length],
      alpha: 0.06 + Math.random() * 0.07,
      phase: Math.random() * Math.PI * 2,
    }));

    const shootingStars: ShootingStar[] = [];
    const fireworks: Firework[] = [];

    let lastTime = performance.now();
    let elapsed = 0;
    let rafId = 0;
    let nextShootAt = 2.0;
    let nextBurstAt = 0.6;

    const spawnShootingStar = (currentMood: SkyMood) => {
      const color =
        currentMood === 'urgent'
          ? '#FF3DA5'
          : currentMood === 'finished' || currentMood === 'reveal'
            ? '#FFC83D'
            : Math.random() > 0.45
              ? '#22E1FF'
              : '#FF9BD1';
      shootingStars.push({
        x: Math.random() * width * 0.85,
        y: Math.random() * height * 0.38,
        vx: 420 + Math.random() * 280,
        vy: 150 + Math.random() * 140,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.4,
        color,
      });
    };

    const spawnFirework = () => {
      const cx = width * (0.12 + Math.random() * 0.76);
      const cy = height * (0.12 + Math.random() * 0.42);
      const colors = ['#FFC83D', '#22E1FF', '#FF3DA5', '#34F5B5', '#B06BFF'];
      const baseColor = colors[Math.floor(Math.random() * colors.length)];
      const count = isLowEnd ? 18 : 30;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = 75 + Math.random() * 140;
        fireworks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.65,
          color: i % 3 === 0 ? '#FFFFFF' : baseColor,
          size: 2.2 + Math.random() * 2.5,
        });
      }
    };

    const drawAurora = (t: number, pal: ReturnType<typeof getMoodPalette>) => {
      const ribbons = [
        { yBase: height * 0.24, amp: 48, freq: 0.0028, speed: 0.42, color: pal.auroraA, h: 165 },
        { yBase: height * 0.36, amp: 60, freq: 0.0021, speed: -0.34, color: pal.auroraB, h: 190 },
        { yBase: height * 0.48, amp: 42, freq: 0.0033, speed: 0.28, color: pal.auroraC, h: 145 },
      ];
      for (const r of ribbons) {
        ctx.save();
        ctx.beginPath();
        const step = 48;
        ctx.moveTo(-20, r.yBase + r.h);
        for (let x = -20; x <= width + 60; x += step) {
          const y =
            r.yBase +
            Math.sin(x * r.freq + t * r.speed) * r.amp +
            Math.cos(x * r.freq * 1.7 - t * r.speed * 0.8) * (r.amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width + 60, r.yBase + r.h + 80);
        ctx.lineTo(-20, r.yBase + r.h + 80);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, r.yBase - r.amp, 0, r.yBase + r.h);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.35, r.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }
    };

    const drawFeather = (x: number, y: number, size: number, rot: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(size, -size * 0.8);
      ctx.quadraticCurveTo(0, -size * 0.5, -size, size * 0.9);
      ctx.quadraticCurveTo(size * 0.25, size * 0.5, size, -size * 0.8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-size * 0.9, size * 0.8);
      ctx.lineTo(size * 0.95, -size * 0.72);
      ctx.stroke();
      ctx.restore();
    };

    const drawGem = (x: number, y: number, size: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.65;
      ctx.shadowColor = '#FFC83D';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#FFC83D';
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.78, -size * 0.2);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.78, -size * 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFF6C8';
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.78, -size * 0.2);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const curMood = moodRef.current;
      const pal = getMoodPalette(curMood);
      if (!prefersReduced) {
        elapsed += dt * pal.speedMult;
      }

      ctx.clearRect(0, 0, width, height);

      // 0. Continuously sweeping volumetric sky light beams
      if (!prefersReduced) {
        ctx.save();
        for (let b = 0; b < 3; b++) {
          const sweepX = ((elapsed * (46 + b * 18) + b * width * 0.42) % (width + 460)) - 230;
          const beamW = 140 + b * 45;
          const beamGrad = ctx.createLinearGradient(sweepX, 0, sweepX + beamW, height * 0.78);
          const beamColor =
            curMood === 'urgent'
              ? b % 2 === 0
                ? 'rgba(255, 61, 165, 0.09)'
                : 'rgba(255, 200, 61, 0.06)'
              : curMood === 'finished' || curMood === 'reveal'
                ? b % 2 === 0
                  ? 'rgba(255, 200, 61, 0.08)'
                  : 'rgba(34, 225, 255, 0.07)'
                : b === 0
                  ? 'rgba(34, 225, 255, 0.06)'
                  : b === 1
                    ? 'rgba(255, 61, 165, 0.055)'
                    : 'rgba(139, 92, 246, 0.06)';
          beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
          beamGrad.addColorStop(0.5, beamColor);
          beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(sweepX, 0);
          ctx.lineTo(sweepX + beamW, 0);
          ctx.lineTo(sweepX + beamW - 190, height);
          ctx.lineTo(sweepX - 190, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 0b. Soft drifting nebula bokeh clouds
      for (const orb of bokehOrbs) {
        if (!prefersReduced) {
          orb.x += orb.vx * dt * (curMood === 'urgent' ? 1.8 : 1);
          orb.y += (orb.vy + Math.sin(elapsed * 0.55 + orb.phase) * 7) * dt;
          if (orb.x < -orb.r) orb.x = width + orb.r;
          if (orb.x > width + orb.r) orb.x = -orb.r;
          if (orb.y < -orb.r) orb.y = height * 0.85 + orb.r;
          if (orb.y > height + orb.r) orb.y = -orb.r;
        }
        const pulseA = orb.alpha * (0.78 + 0.22 * Math.sin(elapsed * 0.9 + orb.phase));
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        g.addColorStop(0, orb.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = pulseA;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 1. Flowing neon aurora ribbons
      drawAurora(elapsed, pal);

      // 2. Warp speed rays during countdown & urgent moments
      if (!prefersReduced && (curMood === 'countdown' || curMood === 'urgent')) {
        const cx = width / 2;
        const cy = height / 2;
        const rayCount = isLowEnd ? 14 : 26;
        ctx.save();
        for (let i = 0; i < rayCount; i++) {
          const angle = (Math.PI * 2 * i) / rayCount + elapsed * (curMood === 'countdown' ? 0.35 : 0.16);
          const dist = ((elapsed * (curMood === 'countdown' ? 520 : 380) + i * 97) % (Math.max(width, height) * 0.75)) + 90;
          const len = curMood === 'countdown' ? 110 : 85;
          const alpha = Math.max(0, Math.min(0.45, (1 - dist / (Math.max(width, height) * 0.8)) * 0.55));
          ctx.strokeStyle =
            curMood === 'urgent'
              ? i % 2 === 0
                ? `rgba(255, 61, 165, ${alpha})`
                : `rgba(255, 200, 61, ${alpha * 0.75})`
              : i % 3 === 0
                ? `rgba(34, 225, 255, ${alpha})`
                : i % 3 === 1
                  ? `rgba(255, 61, 165, ${alpha})`
                  : `rgba(255, 200, 61, ${alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist);
          ctx.lineTo(cx + Math.cos(angle) * (dist + len), cy + Math.sin(angle) * (dist + len));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Multi-depth twinkling parallax starfield
      for (const s of stars) {
        if (!prefersReduced) {
          s.y += dt * (4 + s.z * 14) * pal.speedMult;
          if (s.y > height + 8) {
            s.y = -8;
            s.x = Math.random() * width;
          }
        }
        const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.twinkleSpeed + s.twinklePhase);
        ctx.save();
        ctx.globalAlpha = twinkle * (0.45 + s.z * 0.5);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = s.r * 5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 4-point star cross on larger stars
        if (s.r >= 1.9 && twinkle > 0.65) {
          const arm = s.r * 3.4 * twinkle;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Occasional shooting stars
      if (!prefersReduced) {
        nextShootAt -= dt;
        if (nextShootAt <= 0) {
          spawnShootingStar(curMood);
          nextShootAt =
            curMood === 'urgent' ? 1.1 + Math.random() * 1.4 : 2.6 + Math.random() * 3.4;
        }
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.life += dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        const progress = st.life / st.maxLife;
        if (progress >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(progress * Math.PI);
        const tailX = st.x - st.vx * 0.16;
        const tailY = st.y - st.vy * 0.16;
        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
        grad.addColorStop(0.3, st.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Drifting feathers, gems & ambient glow sparks
      for (const d of drifters) {
        if (!prefersReduced) {
          d.y += d.vy * dt * (curMood === 'urgent' ? 1.6 : 1);
          d.x += (d.vx + Math.sin(elapsed * 0.9 + d.phase) * 16) * dt;
          d.rot += d.vRot * dt;
          if (d.y > height + 30) {
            d.y = -30;
            d.x = Math.random() * width;
          }
          if (d.x < -30) d.x = width + 30;
          if (d.x > width + 30) d.x = -30;
        }
        if (d.kind === 'feather-cyan') drawFeather(d.x, d.y, d.size, d.rot, '#22E1FF');
        else if (d.kind === 'feather-pink') drawFeather(d.x, d.y, d.size, d.rot, '#FF3DA5');
        else if (d.kind === 'gem-gold') drawGem(d.x, d.y, d.size, d.rot);
        else {
          ctx.save();
          ctx.globalAlpha = 0.45 + 0.35 * Math.sin(elapsed * 2.5 + d.phase);
          ctx.fillStyle = '#FFC83D';
          ctx.shadowColor = '#FFC83D';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 6. Celebratory sky fireworks on Winner / Reveal screens
      if (!prefersReduced && (curMood === 'finished' || curMood === 'reveal')) {
        nextBurstAt -= dt;
        if (nextBurstAt <= 0) {
          spawnFirework();
          nextBurstAt = curMood === 'finished' ? 0.95 + Math.random() * 0.8 : 2.6 + Math.random() * 1.4;
        }
      }
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const p = fireworks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          fireworks.splice(i, 1);
          continue;
        }
        p.vy += 120 * dt;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Subtle urgent red-pink vignette pulse when timer is almost up
      if (curMood === 'urgent') {
        const pulse = 0.14 + 0.14 * (0.5 + 0.5 * Math.sin(now * 0.012));
        const vig = ctx.createRadialGradient(
          width / 2,
          height / 2,
          Math.min(width, height) * 0.25,
          width / 2,
          height / 2,
          Math.max(width, height) * 0.72
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(255, 36, 122, ${pulse})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none transition-[background] duration-700"
      style={{ background: palette.bgGrad }}
    >
      {/* Live 60fps high-graphics sky canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Back neon cloud layer */}
      <svg
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className="absolute bottom-24 left-[-4%] w-[108%] h-52 sm:h-72 opacity-75"
        style={{ animation: 'rg-drift-cloud 18s ease-in-out infinite' }}
      >
        <defs>
          <linearGradient id="rb-cloud-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mood === 'urgent' ? '#BE185D' : '#7C3AED'} stopOpacity="0.58" />
            <stop offset="100%" stopColor="#1E1148" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        <path
          d="M0 190 Q110 95 230 145 Q350 70 490 135 Q640 85 780 145 Q930 65 1080 125 Q1230 75 1360 135 Q1410 120 1440 135 L1440 280 L0 280 Z"
          fill="url(#rb-cloud-back)"
        />
      </svg>

      {/* Mid glowing cyan/pink/gold cloud layer */}
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-[-6%] w-[112%] h-44 sm:h-64 opacity-92"
        style={{ animation: 'rg-drift-cloud 14s ease-in-out -4s infinite reverse' }}
      >
        <defs>
          <linearGradient id="rb-cloud-mid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={palette.cloudRimA} stopOpacity="0.34" />
            <stop offset="50%" stopColor={mood === 'urgent' ? '#9D174D' : '#6D28D9'} stopOpacity="0.55" />
            <stop offset="100%" stopColor={palette.cloudRimC} stopOpacity="0.38" />
          </linearGradient>
          <linearGradient id="rb-cloud-rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={palette.cloudRimA} stopOpacity="0.95" />
            <stop offset="50%" stopColor={palette.cloudRimB} stopOpacity="0.65" />
            <stop offset="100%" stopColor={palette.cloudRimC} stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path
          d="M0 185 Q120 110 260 155 Q410 85 570 145 Q720 100 880 150 Q1050 90 1210 145 Q1340 105 1440 145 L1440 260 L0 260 Z"
          fill="url(#rb-cloud-mid)"
        />
        <path
          d="M0 185 Q120 110 260 155 Q410 85 570 145 Q720 100 880 150 Q1050 90 1210 145 Q1340 105 1440 145"
          fill="none"
          stroke="url(#rb-cloud-rim)"
          strokeWidth="3.2"
        />
      </svg>

      {/* Foreground deep dusk cloud horizon */}
      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-24 sm:h-32 opacity-92"
      >
        <path
          d="M0 110 Q180 48 360 95 Q540 35 720 88 Q900 40 1080 92 Q1260 44 1440 88 L1440 160 L0 160 Z"
          fill="#100729"
        />
      </svg>
    </div>
  );
}

/**
 * Non-blocking feather swipe transition between screens.
 * Uses pure GPU transform + opacity and pointer-events-none so typing and timers are never delayed.
 */
export function FeatherSwipeTransition({ phaseKey }: { phaseKey: string }) {
  const [visibleKey, setVisibleKey] = useState<string | null>(null);

  useEffect(() => {
    setVisibleKey(phaseKey);
    const id = window.setTimeout(() => setVisibleKey(null), 540);
    return () => window.clearTimeout(id);
  }, [phaseKey]);

  if (!visibleKey) return null;

  return (
    <div
      key={visibleKey}
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
    >
      <div
        className="absolute inset-y-0 -inset-x-1/4"
        style={{
          background:
            'linear-gradient(105deg, transparent 10%, rgba(34,225,255,0.34) 38%, rgba(255,61,165,0.4) 55%, rgba(255,200,61,0.3) 68%, transparent 90%)',
          animation: 'rg-feather-swipe 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      />
    </div>
  );
}
