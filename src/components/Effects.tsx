import React, { useEffect, useRef, useState } from 'react';

/**
 * Desktop-only smooth custom cursor glow + precision pointer ring.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    setActive(true);
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let hoverInteractive = false;
    let pressed = false;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      const target = e.target as HTMLElement | null;
      hoverInteractive = Boolean(target?.closest('a, button, input, select, textarea, [data-magnetic]'));
    };

    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };

    const tick = () => {
      rx += (mx - rx) * 0.22;
      ry += (my - ry) * 0.22;
      if (ringRef.current) {
        const scale = pressed ? 0.78 : hoverInteractive ? 1.55 : 1;
        ringRef.current.style.transform = `translate3d(${rx - 14}px, ${ry - 14}px, 0) scale(${scale})`;
        ringRef.current.style.borderColor = hoverInteractive
          ? 'rgba(185, 255, 121, 0.75)'
          : 'rgba(53, 214, 161, 0.42)';
      }
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${rx - 150}px, ${ry - 150}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      cancelAnimationFrame(rafId);
    };
  }, []);

  if (!active) return null;

  return (
    <>
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-30 h-[300px] w-[300px] rounded-full opacity-55 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle, rgba(53, 214, 161, 0.11) 0%, rgba(185, 255, 121, 0.04) 40%, transparent 72%)',
        }}
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[100] h-7 w-7 rounded-full border transition-[border-color] duration-150 will-change-transform"
      />
    </>
  );
}

/**
 * Magnetic CTA button with cursor attraction + specular sheen sweep.
 */
interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'mint' | 'gold' | 'ghost';
  children: React.ReactNode;
}

export function MagneticButton({
  variant = 'mint',
  className = '',
  children,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    if (btnRef.current) {
      btnRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  const base =
    variant === 'mint'
      ? 'nt-btn-mint nt-sheen font-semibold'
      : variant === 'gold'
      ? 'nt-btn-gold nt-sheen font-semibold'
      : 'border border-[#274b3e] bg-[#0a1a1f]/80 text-[#d7efe4] hover:border-[#35d6a1]/60 hover:bg-[#0e242b] transition-all duration-200';

  return (
    <button
      ref={btnRef}
      data-magnetic="true"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm whitespace-nowrap shrink-0 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35d6a1] ${base} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * Interactive card with subtle mouse-tracked surface spotlight & lift.
 */
export function SpotlightCard({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={onMove}
      onClick={onClick}
      className={`group relative overflow-hidden rounded-[20px] border border-[#193330] bg-[#0a181c]/90 transition-transform duration-200 hover:-translate-y-1 hover:border-[#35d6a1]/40 ${className}`}
      style={{
        backgroundImage:
          'radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(53, 214, 161, 0.075), transparent 65%)',
      }}
    >
      {children}
    </div>
  );
}

/**
 * GPU-composited scroll-reveal wrapper.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`nt-reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/**
 * Live countdown display for global Black Friday / offer end datetime.
 */
export function CountdownTimer({
  endsAt,
  compact = false,
}: {
  endsAt: string;
  compact?: boolean;
}) {
  const [parts, setParts] = useState({ d: '06', h: '23', m: '59', s: '59', active: true });

  useEffect(() => {
    const compute = () => {
      if (!endsAt) {
        setParts({ d: '06', h: '23', m: '59', s: '59', active: true });
        return;
      }
      const diff = Date.parse(endsAt) - Date.now();
      if (Number.isNaN(diff) || diff <= 0) {
        setParts({ d: '00', h: '00', m: '00', s: '00', active: false });
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setParts({
        d: String(d).padStart(2, '0'),
        h: String(h).padStart(2, '0'),
        m: String(m).padStart(2, '0'),
        s: String(s).padStart(2, '0'),
        active: true,
      });
    };
    compute();
    const id = window.setInterval(compute, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  if (!parts.active) return null;

  if (compact) {
    return (
      <span className="font-mono-num inline-flex items-center rounded-md border border-[#e6b65a]/30 bg-[#1a1407] px-2 py-0.5 text-xs font-semibold text-[#ffd479]">
        {parts.d}d {parts.h}:{parts.m}:{parts.s}
      </span>
    );
  }

  const boxes = [
    { val: parts.d, label: 'DAYS' },
    { val: parts.h, label: 'HOURS' },
    { val: parts.m, label: 'MIN' },
    { val: parts.s, label: 'SEC' },
  ];

  return (
    <div className="flex items-center gap-2.5">
      {boxes.map((b) => (
        <div
          key={b.label}
          className="flex min-w-[58px] flex-col items-center rounded-xl border border-[#2a3f38] bg-[#081518]/90 px-2.5 py-2"
        >
          <span className="font-mono-num text-xl font-bold text-[#ffd479]">{b.val}</span>
          <span className="text-[10px] font-medium tracking-wider text-[#88a398]">{b.label}</span>
        </div>
      ))}
    </div>
  );
}
