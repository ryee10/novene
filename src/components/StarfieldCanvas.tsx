import React, { useEffect, useRef } from 'react';

interface StarfieldCanvasProps {
  theme: 'midnight' | 'parchment';
  burstSignal: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  warm: boolean;
}

export const StarfieldCanvas: React.FC<StarfieldCanvasProps> = ({ theme, burstSignal }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstRef = useRef(0);

  useEffect(() => {
    if (burstSignal > 0) {
      burstRef.current = 1;
    }
  }, [burstSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(72, Math.max(36, Math.floor((width * height) / 24000)));
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(Math.random() * 0.18 + 0.04),
      alpha: Math.random() * 0.55 + 0.18,
      phase: i * 0.7,
      warm: i % 3 === 0,
    }));

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      if (burstRef.current > 0.01) {
        burstRef.current *= 0.96;
      } else {
        burstRef.current = 0;
      }

      const boost = burstRef.current;

      for (const p of particles) {
        if (!reducedMotion) {
          p.x += p.vx * (1 + boost * 4);
          p.y += p.vy * (1 + boost * 5);
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0014 + p.phase);
        const opacity = Math.min(1, p.alpha * twinkle + boost * 0.35);

        if (theme === 'midnight') {
          ctx.fillStyle = p.warm
            ? `rgba(232, 165, 175, ${opacity * 0.72})`
            : `rgba(238, 206, 164, ${opacity * 0.78})`;
        } else {
          ctx.fillStyle = p.warm
            ? `rgba(176, 98, 114, ${opacity * 0.28})`
            : `rgba(184, 138, 92, ${opacity * 0.26})`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + boost * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="starfield-canvas" aria-hidden="true" />;
};
