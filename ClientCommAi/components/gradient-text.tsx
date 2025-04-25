'use client';

import React, { ReactNode } from 'react';
import { motion, useAnimationControls } from 'framer-motion';

interface GradientTextProps {
  children: ReactNode;
  from?: string;
  to?: string;
  via?: string;
  animate?: boolean;
  className?: string;
  duration?: number;
}

export function GradientText({
  children,
  from = '#8F0B0B',
  to = '#FF5757',
  via,
  animate = true,
  className = '',
  duration = 10,
}: GradientTextProps) {
  const controls = useAnimationControls();

  const gradientString = via
    ? `linear-gradient(to right, ${from}, ${via}, ${to})`
    : `linear-gradient(to right, ${from}, ${to})`;

  React.useEffect(() => {
    if (animate) {
      controls.start({
        opacity: [0.85, 1, 0.85],
        transition: {
          opacity: {
            duration: duration / 2,
            repeat: Infinity,
            ease: 'easeInOut',
          },
        },
      });
    }
  }, [animate, controls, duration]);

  return (
    <motion.span
      className={`text-transparent bg-clip-text inline-block ${className}`}
      style={{
        backgroundImage: gradientString,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
      }}
      animate={controls}
    >
      {children}
    </motion.span>
  );
}

interface ShimmerTextProps {
  children: ReactNode;
  baseColor?: string;
  shimmerColor?: string;
  className?: string;
  duration?: number;
}

export function ShimmerText({
  children,
  baseColor = '#8F0B0B',
  shimmerColor = '#FF5757',
  className = '',
  duration = 3,
}: ShimmerTextProps) {
  return (
    <div className={`relative inline-block ${className}`}>
      {/* Base text */}
      <span className="relative z-10" style={{ color: baseColor }}>
        {children}
      </span>

      {/* Shimmer overlay - using a contained animation that doesn't go off screen */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.span
          className="text-transparent bg-clip-text absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${baseColor}00, ${shimmerColor}, ${baseColor}00)`,
            backgroundSize: '200% 100%',
            backgroundPosition: 'left center',
          }}
          animate={{
            backgroundPosition: ['right center', 'left center'],
          }}
          transition={{
            duration,
            repeat: Infinity,
            repeatType: 'reverse',
            ease: 'easeInOut',
            repeatDelay: 0.5,
          }}
        >
          {children}
        </motion.span>
      </div>
    </div>
  );
}
