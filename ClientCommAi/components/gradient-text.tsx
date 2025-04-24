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
  duration = 10
}: GradientTextProps) {
  const controls = useAnimationControls();
  
  const gradientString = via 
    ? `linear-gradient(to right, ${from}, ${via}, ${to})`
    : `linear-gradient(to right, ${from}, ${to})`;
  
  React.useEffect(() => {
    if (animate) {
      controls.start({
        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
        transition: {
          duration,
          repeat: Infinity,
          ease: 'linear'
        }
      });
    }
  }, [animate, controls, duration]);
  
  return (
    <motion.span
      className={`text-transparent bg-clip-text inline-block ${className}`}
      style={{
        backgroundImage: gradientString,
        backgroundSize: '200% auto',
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
  duration = 3
}: ShimmerTextProps) {
  return (
    <div className={`relative inline-block ${className}`}>
      {/* Base text */}
      <span className="relative z-10" style={{ color: baseColor }}>
        {children}
      </span>
      
      {/* Shimmer overlay */}
      <motion.div
        className="absolute inset-0 overflow-hidden"
        initial={{ x: '-100%' }}
        animate={{ x: '100%' }}
        transition={{
          duration,
          repeat: Infinity,
          ease: 'linear',
          repeatDelay: 1
        }}
      >
        <span 
          className="text-transparent bg-clip-text absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${baseColor}00, ${shimmerColor}, ${baseColor}00)`,
            backgroundSize: '200% auto',
          }}
        >
          {children}
        </span>
      </motion.div>
    </div>
  );
}
