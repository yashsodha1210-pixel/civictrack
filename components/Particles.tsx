"use client";

import { useEffect, useRef } from "react";

// Lightweight canvas particles: ~30fps, paused in hidden tabs, still when motion is reduced.
export default function Particles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dots: { x: number; y: number; r: number; vx: number; vy: number; a: number }[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const still = () => media.matches || document.documentElement.dataset.motion === "reduced";

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const dot of dots) {
        context.beginPath();
        context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        context.fillStyle = `rgba(184, 232, 250, ${dot.a})`;
        context.fill();
      }
    };

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - last < 33) return;
      last = time;
      for (const dot of dots) {
        dot.x = (dot.x + dot.vx + width) % width;
        dot.y = (dot.y + dot.vy + height) % height;
      }
      draw();
    };

    const start = () => {
      cancelAnimationFrame(frame);
      draw();
      if (!still() && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(60, Math.round((width * height) / 24000));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.5 + 0.5,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -Math.random() * 0.2 - 0.03,
        a: Math.random() * 0.35 + 0.12,
      }));
      start();
    };

    const observer = new MutationObserver(start);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", start);
    media.addEventListener("change", start);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", start);
      media.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={ref} className="particles" aria-hidden="true" />;
}
