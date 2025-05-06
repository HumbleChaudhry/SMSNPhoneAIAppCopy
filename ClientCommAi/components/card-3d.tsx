import React, { useState, useRef, ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface Card3DProps {
  children: ReactNode;
  /**
   * Tailwind / custom classes applied to the outer perspective wrapper
   */
  className?: string;
  /**
   * Tailwind / custom classes applied to the visible “face” (the part you actually see)
   */
  faceClassName?: string;
  /**
   * Max rotation in degrees along each axis when hovered
   * @default 20
   */
  depth?: number;
  /**
   * Fallback background‑colour for the wrapper (inline styles override classes).
   * If you prefer to style purely with classes, leave this **undefined** and set
   * `faceClassName` instead.
   */
  backgroundColor?: string;
  borderColor?: string;
  glareColor?: string;
  glareOpacity?: number;
}

export function Card3D({
  children,
  className = '',
  faceClassName = '',
  depth = 20,
  backgroundColor, // no default any more – lets Tailwind classes win
  borderColor = 'rgba(255, 255, 255, 0.1)',
  glareColor = '#ffffff',
  glareOpacity = 0.1,
}: Card3DProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Track if we're on the client side
  const [isClient, setIsClient] = React.useState(false);

  // Set isClient to true on mount
  React.useEffect(() => {
    setIsClient(true);
  }, []);

  // Check for mobile on client-side only
  React.useEffect(() => {
    if (!isClient) return;

    const mediaQuery = window.matchMedia('(max-width: 768px)');
    setIsMobile(mediaQuery.matches);

    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
      return () => mediaQuery.removeEventListener('change', handleMediaChange);
    }
  }, [isClient]);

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
  const contentTranslateZ = useTransform(springY, [-0.5, 0.5], [depth / 4, -depth / 4]);

  // Glare effect position
  const glareX = useTransform(mouseX, [-0.5, 0.5], ['30%', '70%']);
  const glareY = useTransform(mouseY, [-0.5, 0.5], ['30%', '70%']);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isMobile) return;

    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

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
        ...(backgroundColor ? { backgroundColor } : {}), // only apply if provided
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
        {/* Visible face */}
        <motion.div
          className={`w-full h-full ${faceClassName}`}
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