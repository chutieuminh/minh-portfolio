'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import {
  gsap,
  isCompactViewport,
  MOTION,
  prefersReducedMotion,
} from '@/lib/motion/gsap';
import { cn } from '@/lib/cn';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type RevealVariant = 'slide-up' | 'slide-left' | 'scale' | 'clip-reveal' | 'stagger';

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

    const compact = isCompactViewport();
    const distance = compact ? 14 : 24;
    const targets: gsap.TweenTarget =
      variant === 'stagger'
        ? (() => {
            const items = el.querySelectorAll(staggerSelector);
            return items.length > 0 ? items : el;
          })()
        : el;

    const fromVars: gsap.TweenVars =
      variant === 'clip-reveal'
        ? { y: compact ? 14 : 22, opacity: 0, scale: 0.985 }
        : variant === 'scale'
          ? { scale: 0.97, opacity: 0 }
          : variant === 'slide-left'
            ? { x: compact ? 14 : 28, opacity: 0 }
            : { y: distance, opacity: 0 };

    const toVars: gsap.TweenVars =
      variant === 'stagger'
        ? {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: compact ? 0.04 : 0.06,
            delay,
            ease: MOTION.easeEditorial,
            force3D: true,
            clearProps: 'transform,opacity',
          }
        : variant === 'clip-reveal'
          ? {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.55,
              delay,
              ease: MOTION.easeExpo,
              force3D: true,
              clearProps: 'transform,opacity',
            }
          : variant === 'scale'
            ? {
                scale: 1,
                opacity: 1,
                duration: 0.55,
                delay,
                ease: MOTION.easeEditorial,
                force3D: true,
                clearProps: 'transform,opacity',
              }
            : variant === 'slide-left'
              ? {
                  x: 0,
                  opacity: 1,
                  duration: 0.55,
                  delay,
                  ease: MOTION.easeEditorial,
                  force3D: true,
                  clearProps: 'transform,opacity',
                }
              : {
                  y: 0,
                  opacity: 1,
                  duration: 0.55,
                  delay,
                  ease: MOTION.easeEditorial,
                  force3D: true,
                  clearProps: 'transform,opacity',
                };

    let revealed = false;
    const ctx = gsap.context(() => {
      gsap.set(targets, fromVars);
    }, sectionRef);

    const play = () => {
      if (revealed) return;
      revealed = true;
      ctx.add(() => {
        gsap.to(targets, toVars);
      });
    };

    // If already in or above the viewport on mount, reveal right away
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.94) {
      play();
      return () => ctx.revert();
    }

    if (typeof IntersectionObserver === 'undefined') {
      play();
      return () => ctx.revert();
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
      { rootMargin: '0px 0px -6% 0px', threshold: 0.01 },
    );

    observer.observe(el);

    return () => {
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
