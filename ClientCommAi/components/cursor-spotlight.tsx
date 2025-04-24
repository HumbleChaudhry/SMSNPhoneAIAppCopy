'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface CursorSpotlightProps {
  color?: string;
  size?: number;
  opacity?: number;
  blur?: number;
  enabled?: boolean;
}

export function CursorSpotlight({
  color = '#8F0B0B',
  size = 400,
  opacity = 0.15,
  blur = 100,
  enabled = true
}: CursorSpotlightProps) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    if (!enabled) return;
    
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);
    };
    
    const handleMouseLeave = () => {
      setIsVisible(false);
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    document.body.addEventListener('mouseleave', handleMouseLeave);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.body.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enabled, isVisible]);
  
  if (!enabled) return null;
  
  return (
    <motion.div
      className="fixed inset-0 pointer-events-none z-50"
      animate={{
        opacity: isVisible ? 1 : 0
      }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="absolute rounded-full"
        style={{
          left: mousePosition.x,
          top: mousePosition.y,
          width: size,
          height: size,
          backgroundColor: color,
          opacity,
          filter: `blur(${blur}px)`,
          transform: 'translate(-50%, -50%)'
        }}
        animate={{
          width: size,
          height: size
        }}
        transition={{ type: 'spring', stiffness: 100, damping: 30 }}
      />
    </motion.div>
  );
}
