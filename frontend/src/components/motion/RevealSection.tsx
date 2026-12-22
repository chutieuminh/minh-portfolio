'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import {
  ensureGsapPlugins,
  gsap,
  isCompactViewport,
  MOTION,
  prefersReducedMotion,
} from '@/lib/motion/gsap';
import { cn } from '@/lib/cn';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type RevealVariant = 'slide-up' | 'slide-left' | 'scale' | 'clip-reveal' | 'stagger' | 'fade';

interface RevealSectionProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  className?: string;
  staggerSelector?: string;
  delay?: number;
}

export function RevealSection({
  children,
  variant = 'slide-up',
  className,
  staggerSelector = '[data-reveal-item]',
  delay = 0,
}: RevealSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion()) return;

    ensureGsapPlugins();

    const compact = isCompactViewport();
    const distance = compact ? 18 : 32;
    const targets: gsap.TweenTarget =
      variant === 'stagger'
        ? (() => {
            const items = el.querySelectorAll(staggerSelector);
            return items.length > 0 ? items : el;
          })()
        : el;

    const fromVars: gsap.TweenVars =
      variant === 'fade'
        ? { opacity: 0, willChange: 'opacity' }
        : variant === 'clip-reveal'
          ? { y: compact ? 18 : 28, opacity: 0, scale: 0.98, willChange: 'transform, opacity' }
          : variant === 'scale'
            ? { y: compact ? 12 : 18, scale: 0.96, opacity: 0, willChange: 'transform, opacity' }
            : variant === 'slide-left'
              ? { x: compact ? 16 : 32, opacity: 0, willChange: 'transform, opacity' }
              : { y: distance, opacity: 0, willChange: 'transform, opacity' };

    const toVars: gsap.TweenVars =
      variant === 'fade'
        ? {
            opacity: 1,
            duration: 0.65,
            delay,
            ease: MOTION.easeEditorial,
            clearProps: 'opacity,willChange',
          }
        : variant === 'stagger'
          ? {
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: compact ? 0.05 : 0.075,
              delay,
              ease: MOTION.easeSmooth,
              force3D: true,
              clearProps: 'transform,opacity,willChange',
            }
          : variant === 'clip-reveal'
            ? {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: 0.78,
                delay,
                ease: MOTION.easeExpo,
                force3D: true,
                clearProps: 'transform,opacity,willChange',
              }
            : variant === 'scale'
              ? {
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  duration: 0.72,
                  delay,
                  ease: MOTION.easeSmooth,
                  force3D: true,
                  clearProps: 'transform,opacity,willChange',
                }
              : variant === 'slide-left'
                ? {
                    x: 0,
                    opacity: 1,
                    duration: 0.72,
                    delay,
                    ease: MOTION.easeSmooth,
                    force3D: true,
                    clearProps: 'transform,opacity,willChange',
                  }
                : {
                    y: 0,
                    opacity: 1,
                    duration: 0.72,
                    delay,
                    ease: MOTION.easeSmooth,
                    force3D: true,
                    clearProps: 'transform,opacity,willChange',
                  };

    let revealed = false;
    let rafId = 0;

    const ctx = gsap.context(() => {
      gsap.set(targets, fromVars);
    }, sectionRef);

    const play = () => {
      if (revealed) return;
      revealed = true;
      rafId = window.requestAnimationFrame(() => {
        ctx.add(() => {
          gsap.to(targets, toVars);
        });
      });
    };

    // If already visible in viewport on mount, play smoothly on next frame
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.92) {
      play();
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        ctx.revert();
      };
    }

    if (typeof IntersectionObserver === 'undefined') {
      play();
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        ctx.revert();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            play();
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
    );

    observer.observe(el);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      ctx.revert();
    };
  }, [variant, staggerSelector, delay]);

  return (
    <div ref={sectionRef} className={cn(className)}>
      {children}
    </div>
  );
}
