'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Calendar, Zap, Users, Brain, Bell } from 'lucide-react';

interface FloatingElement {
  id: number;
  icon: React.ReactNode;
  x: number;
  y: number;
  size: number;
  rotation: number;
  delay: number;
  duration: number;
}

export function FloatingElements() {
  const [elements, setElements] = useState<FloatingElement[]>([]);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isClient, setIsClient] = useState(false);

  // Set isClient to true on mount to avoid hydration mismatch
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Only run on client side
    if (!isClient) return;

    // Generate random elements
    const icons = [
      <MessageSquare key="message" className="text-primary" />,
      <Calendar key="calendar" className="text-primary" />,
      <Zap key="zap" className="text-primary" />,
      <Users key="users" className="text-primary" />,
      <Brain key="brain" className="text-primary" />,
      <Bell key="bell" className="text-primary" />
    ];

    const newElements: FloatingElement[] = [];

    // Check if we're on mobile
    const isMobile = window.innerWidth < 768;
    const elementCount = isMobile ? 6 : 12; // Fewer elements on mobile

    for (let i = 0; i < elementCount; i++) {
      newElements.push({
        id: i,
        icon: icons[i % icons.length],
        x: Math.random() * 80 + 10, // 10-90% of screen width
        y: Math.random() * 80 + 10, // 10-90% of screen height
        size: isMobile ? (Math.random() * 15 + 15) : (Math.random() * 20 + 20), // Smaller on mobile
        rotation: Math.random() * 360,
        delay: Math.random() * 5,
        duration: Math.random() * 10 + 15 // 15-25s
      });
    }

    setElements(newElements);

    // Mouse move handler
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100
      });
    };

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [isClient]);

  // Only render on client side to avoid hydration mismatch
  if (!isClient) {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 max-w-[100vw]">
      {elements.map((element) => (
        <motion.div
          key={element.id}
          className="absolute"
          style={{
            left: `${element.x}%`,
            top: `${element.y}%`,
            width: `${element.size}px`,
            height: `${element.size}px`,
            maxWidth: '100vw',
          }}
          initial={{
            opacity: 0,
            scale: 0,
            rotate: element.rotation
          }}
          animate={{
            opacity: [0, 0.7, 0.5, 0.7, 0],
            scale: [0, 1, 1.2, 1, 0],
            rotate: [element.rotation, element.rotation + 360],
            x: [0, 20, -20, 10, 0],
            y: [0, -20, 20, -10, 0]
          }}
          transition={{
            repeat: Infinity,
            duration: element.duration,
            delay: element.delay,
            ease: "easeInOut"
          }}
        >
          {React.cloneElement(element.icon as React.ReactElement, {
            size: element.size,
            style: {
              filter: 'drop-shadow(0 0 8px rgba(143, 11, 11, 0.3))'
            }
          })}
        </motion.div>
      ))}
    </div>
  );
}
