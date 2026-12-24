import { useEffect, useRef } from 'react';

interface CircularLightningProps {
  /** Outer diameter in CSS pixels */
  size?: number;
  /** Primary palette variant */
  variant?: 'hero' | 'gold';
  className?: string;
}

/**
 * Smooth 60fps rotating circular electric lightning ring rendered on a high-DPI canvas.
 * Places continuous orbiting plasma arcs, glowing bolts, and charge sparks around the bird mascot.
 */
export function CircularLightning({
  size = 240,
  variant = 'hero',
  className = '',
}: CircularLightningProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const baseR = size * 0.37;

    const colors =
      variant === 'gold'
        ? {
            ringA: '#FFC83D',
            ringB: '#FFF2A6',
            ringC: '#22E1FF',
            halo: 'rgba(255, 200, 61, 0.24)',
          }
        : {
            ringA: '#22E1FF',
            ringB: '#FF3DA5',
            ringC: '#FFC83D',
            halo: 'rgba(34, 225, 255, 0.22)',
          };

    const drawLightningArc = (
      startAngle: number,
      arcSpan: number,
      radius: number,
      color: string,
      time: number,
      seed: number,
      width: number,
      alpha: number
    ) => {
      const segments = 22;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const angle = startAngle + u * arcSpan;
        // Smooth organic electric wave + fast high-frequency crackle envelope (0 at endpoints)
        const env = Math.sin(u * Math.PI);
        const jitter =
          Math.sin(u * 18 + time * 11.5 + seed * 3.1) * 4.5 +
          Math.cos(u * 31 - time * 16.2 + seed * 5.7) * 2.6 +
          Math.sin(u * 47 + time * 21.0 + seed) * 1.4;
        const r = radius + jitter * env * (size / 240);
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // Outer neon glow stroke
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 16 * (size / 240);
      ctx.stroke();

      // Mid colored energy stroke
      ctx.globalAlpha = alpha * 0.92;
      ctx.lineWidth = width * 1.5;
      ctx.stroke();

      // Hot white electric core
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FFFFFF';
      ctx.shadowBlur = 6;
      ctx.lineWidth = Math.max(1, width * 0.65);
      ctx.stroke();
      ctx.restore();
    };

    const drawOrbitNode = (angle: number, radius: number, color: string, rDot: number) => {
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, rDot, 0, Math.PI * 2);
      ctx.fill();

      // Subtle trailing halo ring
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(x, y, rDot * 2.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    let rafId = 0;
    let last = performance.now();
    let t = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!prefersReduced) {
        t += dt;
      }

      ctx.clearRect(0, 0, size, size);

      // Soft pulsing ambient radial aura
      const pulse = 0.85 + 0.15 * Math.sin(t * 2.6);
      const grad = ctx.createRadialGradient(cx, cy, baseR * 0.45, cx, cy, baseR * 1.38);
      grad.addColorStop(0, colors.halo);
      grad.addColorStop(0.55, variant === 'gold' ? 'rgba(255, 160, 20, 0.10)' : 'rgba(255, 61, 165, 0.12)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.38 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inner precision energy ring
      ctx.save();
      ctx.strokeStyle = variant === 'gold' ? 'rgba(255, 224, 122, 0.32)' : 'rgba(34, 225, 255, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Primary smooth circular orbiting lightning arcs (60fps continuous rotation)
      const scale = size / 240;
      const rot1 = t * 1.55;
      const rot2 = -t * 1.12;
      const rot3 = t * 2.25;

      drawLightningArc(rot1, Math.PI * 0.72, baseR, colors.ringA, t, 1.0, 2.2 * scale, 0.96);
      drawLightningArc(rot1 + Math.PI, Math.PI * 0.68, baseR, colors.ringB, t, 2.4, 2.2 * scale, 0.94);

      drawLightningArc(rot2 + 0.6, Math.PI * 0.56, baseR * 1.09, colors.ringB, t, 3.7, 1.6 * scale, 0.78);
      drawLightningArc(rot2 + Math.PI + 0.6, Math.PI * 0.5, baseR * 1.09, colors.ringC, t, 5.1, 1.6 * scale, 0.75);

      // Inner fast electric whip arc
      drawLightningArc(rot3, Math.PI * 0.38, baseR * 0.92, colors.ringC, t, 7.2, 1.35 * scale, 0.85);
      drawLightningArc(rot3 + Math.PI * 1.05, Math.PI * 0.3, baseR * 0.92, colors.ringA, t, 8.8, 1.25 * scale, 0.8);

      // Orbiting bright charge heads on the leading edge of main arcs
      drawOrbitNode(rot1 + Math.PI * 0.72, baseR, colors.ringA, 2.8 * scale);
      drawOrbitNode(rot1 + Math.PI * 1.68, baseR, colors.ringB, 2.6 * scale);
      drawOrbitNode(rot2 + 0.6, baseR * 1.09, colors.ringC, 2.2 * scale);

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [size, variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
