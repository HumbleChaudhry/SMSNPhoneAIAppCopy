'use client';

import React, { useState, useRef, ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface Card3DProps {
  children: ReactNode;
  className?: string;
  depth?: number;
  backgroundColor?: string;
  borderColor?: string;
  glareColor?: string;
  glareOpacity?: number;
}

export function Card3D({
  children,
  className = '',
  depth = 20,
  backgroundColor = 'rgba(30, 30, 30, 0.8)',
  borderColor = 'rgba(255, 255, 255, 0.1)',
  glareColor = '#ffffff',
  glareOpacity = 0.1
}: Card3DProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Check for mobile on client-side only
  React.useEffect(() => {
    setIsMobile(window.matchMedia('(max-width: 768px)').matches);

    // Add listener for screen size changes
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
    };

    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
      return () => mediaQuery.removeEventListener('change', handleMediaChange);
    }

    return undefined;
  }, []);

  // Motion values for tracking mouse position
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth out the mouse tracking with springs
  const springX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  // Transform mouse position into rotation values
  const rotateX = useTransform(springY, [-0.5, 0.5], [depth, -depth]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-depth, depth]);

  // Transform for the 3D content inside the card
  const contentTranslateZ = useTransform(
    springY,
    [-0.5, 0.5],
    [depth / 4, -depth / 4]
  );

  // Glare effect position
  const glareX = useTransform(mouseX, [-0.5, 0.5], ['30%', '70%']);
  const glareY = useTransform(mouseY, [-0.5, 0.5], ['30%', '70%']);

  // Handle mouse movement over the card
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isMobile) return; // Disable effect on mobile

    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Calculate normalized mouse position (-0.5 to 0.5)
    const normalizedX = (e.clientX - centerX) / rect.width;
    const normalizedY = (e.clientY - centerY) / rect.height;

    mouseX.set(normalizedX);
    mouseY.set(normalizedY);
  };

  return (
    <motion.div
      ref={cardRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        perspective: '1200px',
        transformStyle: 'preserve-3d',
        backgroundColor,
        borderRadius: '16px',
        border: `1px solid ${borderColor}`,
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => {
        if (!isMobile) setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        mouseX.set(0);
        mouseY.set(0);
      }}
      whileHover={{ scale: isMobile ? 1 : 1.02 }}
    >
      <motion.div
        className="relative z-10 w-full h-full"
        style={{
          rotateX: isHovered ? rotateX : 0,
          rotateY: isHovered ? rotateY : 0,
          transformStyle: 'preserve-3d',
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        {/* Card content with 3D effect */}
        <motion.div
          className="w-full h-full"
          style={{
            translateZ: isHovered ? contentTranslateZ : 0,
            transformStyle: 'preserve-3d',
          }}
        >
          {children}
        </motion.div>

        {/* Glare effect */}
        {isHovered && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${glareX}% ${glareY}%, ${glareColor} 0%, transparent 80%)`,
              opacity: glareOpacity,
              mixBlendMode: 'overlay',
            }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}
