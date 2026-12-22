'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';

let registered = false;

export function ensureGsapPlugins(): void {
  if (typeof window === 'undefined' || registered) return;
  gsap.registerPlugin(ScrollTrigger, Flip);
  gsap.config({ force3D: true, nullTargetWarn: false });
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 767px)').matches;
}

export const MOTION = {
  easeEditorial: 'power3.out',
  easeSmooth: 'power4.out',
  easeExpo: 'expo.out',
  easeInOut: 'power3.inOut',
  durationFast: 0.38,
  durationBase: 0.75,
  durationSlow: 1.05,
} as const;

export { gsap, ScrollTrigger, Flip };
