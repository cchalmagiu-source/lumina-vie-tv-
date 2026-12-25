import React, { useEffect, useRef, useState } from 'react';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: 'up' | 'fade' | 'image';
  as?: 'div' | 'section' | 'article' | 'li';
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'up',
  as = 'div',
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (prefersReducedMotion()) return true;
    if (!('IntersectionObserver' in window)) return true;
    return false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -32px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const variantClass =
    variant === 'fade' ? 'reveal-fade' : variant === 'image' ? 'reveal-image' : '';

  const style: React.CSSProperties | undefined =
    delay > 0 && !visible ? { transitionDelay: `${delay}ms` } : delay > 0 ? { transitionDelay: `${delay}ms` } : undefined;

  const Component = as as React.ElementType;

  return (
    <Component
      ref={ref}
      style={style}
      className={`reveal ${variantClass} ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </Component>
  );
}
