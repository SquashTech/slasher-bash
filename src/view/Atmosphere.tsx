import { useEffect, useRef } from 'react';

/** Animated TV static on a tiny canvas, scaled up. */
export function Static({ className, fps = 14 }: { className?: string; fps?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const img = g.createImageData(c.width, c.height);
    const id = window.setInterval(() => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }, 1000 / fps);
    return () => window.clearInterval(id);
  }, [fps]);
  return <canvas ref={ref} width={110} height={190} className={className} />;
}

export function Rain() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const resize = () => { c.width = c.clientWidth; c.height = c.clientHeight; };
    resize();
    window.addEventListener('resize', resize);
    const drops = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 }));
    let raf = 0;
    const draw = () => {
      g.clearRect(0, 0, c.width, c.height);
      g.strokeStyle = '#8fa0c040';
      g.lineWidth = 1;
      g.beginPath();
      for (const d of drops) {
        d.y += 0.012 * d.s;
        d.x -= 0.002 * d.s;
        if (d.y > 1) { d.y = -0.05; d.x = Math.random() * 1.1; }
        const x = d.x * c.width, y = d.y * c.height;
        g.moveTo(x, y);
        g.lineTo(x - 3 * d.s, y + 16 * d.s);
      }
      g.stroke();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="fx fx-rain" style={{ zIndex: 1 }} />;
}

/** The VHS layer every screen sits under: scanlines, grain, vignette and a rolling tracking band. */
export function Tape() {
  return (
    <>
      <div className="fx"><Static className="fx-grain" fps={10} /></div>
      <div className="fx fx-scan" />
      <div className="fx"><div className="fx-track" /></div>
      <div className="fx fx-vignette" />
    </>
  );
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      {muted ? <path d="m23 9-6 6M17 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
    </svg>
  );
}
