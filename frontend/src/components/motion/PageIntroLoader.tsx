'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, MOTION, prefersReducedMotion } from '@/lib/motion/gsap';

const INTRO_SEEN_KEY = 'tnm_intro_seen_session';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function PageIntroLoader() {
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    try {
      if (window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1') {
        return;
      }
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      return;
    }

    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => setVisible(false),
      });

      tl.fromTo(
        nameRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, ease: MOTION.easeEditorial, force3D: true },
      )
        .fromTo(
          roleRef.current,
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, ease: MOTION.easeEditorial, force3D: true },
          '-=0.18',
        )
        .fromTo(
          lineRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.35, ease: MOTION.easeExpo, force3D: true },
          '-=0.2',
        )
        .to(
          overlayRef.current,
          {
            yPercent: -100,
            duration: 0.45,
            ease: MOTION.easeInOut,
            delay: 0.08,
            force3D: true,
          },
        );
    }, overlayRef);

    return () => ctx.revert();
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg-inverse text-fg-inverse"
    >
      <div className="w-full max-w-md px-8">
        <div className="overflow-hidden">
          <div
            ref={nameRef}
            className="font-display text-2xl font-medium tracking-tight md:text-3xl"
          >
            Trần Ngọc Minh
          </div>
        </div>
        <div className="mt-1 overflow-hidden">
          <div
            ref={roleRef}
            className="font-mono text-xs uppercase tracking-[0.18em] opacity-70"
          >
            Full-stack Web Developer
          </div>
        </div>
        <div className="mt-6 h-px w-full bg-fg-inverse/20">
          <div
            ref={lineRef}
            className="h-full w-full origin-left bg-fg-inverse"
          />
        </div>
      </div>
    </div>
  );
}
