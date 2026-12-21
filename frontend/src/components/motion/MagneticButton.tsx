'use client';

import React, { useEffect, useRef } from 'react';
import { gsap, isCompactViewport, prefersReducedMotion } from '@/lib/motion/gsap';
import { cn } from '@/lib/cn';

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({
  children,
  className,
  strength = 0.2,
}: MagneticButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || prefersReducedMotion() || isCompactViewport()) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out', force3D: true });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out', force3D: true });

    let centerX = 0;
    let centerY = 0;

    const handleEnter = () => {
      const rect = el.getBoundingClientRect();
      const currentX = Number(gsap.getProperty(el, 'x')) || 0;
      const currentY = Number(gsap.getProperty(el, 'y')) || 0;
      centerX = rect.left - currentX + rect.width / 2;
      centerY = rect.top - currentY + rect.height / 2;
    };

    const handleMove = (e: MouseEvent) => {
      if (centerX === 0 && centerY === 0) {
        handleEnter();
      }
      xTo((e.clientX - centerX) * strength);
      yTo((e.clientY - centerY) * strength);
    };

    const handleLeave = () => {
      centerX = 0;
      centerY = 0;
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mouseenter', handleEnter);
    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);

    return () => {
      el.removeEventListener('mouseenter', handleEnter);
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
    };
  }, [strength]);

  return (
    <div ref={wrapperRef} className={cn('inline-block', className)}>
      {children}
    </div>
  );
}
