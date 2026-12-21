import React, { useEffect, useRef, useState } from 'react';
import lottie from 'lottie-web/build/player/lottie_light';
import type { AnimationItem } from 'lottie-web';
import { cn } from '@/lib/utils';

interface EvTaxiLottieProps {
  className?: string;
}

const ANIMATION_PATH = '/Man%20waiting%20car.json';
const REDUCED_MOTION_HERO_FRAME = 48;

export default function EvTaxiLottie({ className }: EvTaxiLottieProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const anim = lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop: true,
      autoplay: !prefersReduced,
      path: ANIMATION_PATH,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
        progressiveLoad: true,
      },
    });
    animRef.current = anim;

    const handleDomLoaded = () => {
      setReady(true);
      if (prefersReduced) {
        anim.goToAndStop(REDUCED_MOTION_HERO_FRAME, true);
      }
    };
    anim.addEventListener('DOMLoaded', handleDomLoaded);

    const handleVisibility = () => {
      if (!animRef.current || prefersReduced) return;
      if (document.hidden) animRef.current.pause();
      else animRef.current.play();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!animRef.current || prefersReduced) return;
          if (!entry.isIntersecting) animRef.current.pause();
          else if (!document.hidden) animRef.current.play();
        },
        { threshold: 0.1 },
      );
      observer.observe(container);
    }

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      anim.removeEventListener('DOMLoaded', handleDomLoaded);
      anim.destroy();
      animRef.current = null;
    };
  }, []);

  return (
    <div className={cn('relative aspect-video w-full overflow-hidden bg-transparent mix-blend-multiply', className)}>
      <div
        ref={containerRef}
        role="img"
        aria-label="Animated illustration of a passenger waiting for a BUKTRAMCO electric taxi"
        className={cn(
          'h-full w-full transition-opacity duration-300',
          ready ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  );
}
