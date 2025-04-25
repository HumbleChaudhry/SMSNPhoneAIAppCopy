'use client';

import React, { useState, useEffect } from 'react';
import { motion, useAnimationControls } from 'framer-motion';

interface TypingAnimationProps {
  texts: string[];
  typingSpeed?: number;
  deleteSpeed?: number;
  delayBetweenTexts?: number;
  className?: string;
  cursorColor?: string;
  loop?: boolean;
}

export function TypingAnimation({
  texts,
  typingSpeed = 40, // Faster typing speed (was 100)
  deleteSpeed = 20, // Faster deletion speed (was 50)
  delayBetweenTexts = 800, // Shorter delay between texts (was 1500)
  className = '',
  cursorColor = '#8F0B0B',
  loop = true,
}: TypingAnimationProps) {
  const [displayText, setDisplayText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const cursorControls = useAnimationControls();

  useEffect(() => {
    cursorControls.start({
      opacity: [1, 0, 1],
      transition: {
        duration: 0.8,
        repeat: Infinity,
        ease: 'linear',
      },
    });
  }, [cursorControls]);

  useEffect(() => {
    if (!texts.length) return;

    const currentText = texts[currentIndex];

    if (isPaused) {
      const pauseTimeout = setTimeout(() => {
        setIsPaused(false);
        setIsDeleting(true);
      }, delayBetweenTexts);

      return () => clearTimeout(pauseTimeout);
    }

    if (isTyping && !isDeleting) {
      if (displayText.length < currentText.length) {
        const timeout = setTimeout(() => {
          setDisplayText(currentText.substring(0, displayText.length + 1));
        }, typingSpeed);

        return () => clearTimeout(timeout);
      } else {
        setIsTyping(false);
        setIsPaused(true);
      }
    }

    if (isDeleting) {
      if (displayText.length > 0) {
        const timeout = setTimeout(() => {
          setDisplayText(displayText.substring(0, displayText.length - 1));
        }, deleteSpeed);

        return () => clearTimeout(timeout);
      } else {
        setIsDeleting(false);
        setIsTyping(true);

        if (loop || currentIndex < texts.length - 1) {
          setCurrentIndex((currentIndex + 1) % texts.length);
        }
      }
    }
  }, [
    texts,
    currentIndex,
    displayText,
    isTyping,
    isDeleting,
    isPaused,
    typingSpeed,
    deleteSpeed,
    delayBetweenTexts,
    loop,
  ]);

  return (
    <div className={`inline-flex items-center ${className}`}>
      <span className="break-words">{displayText}</span>
      <motion.span
        animate={cursorControls}
        style={{
          width: '2px',
          height: '1em',
          display: 'inline-block',
          marginLeft: '2px',
          backgroundColor: cursorColor,
        }}
      />
    </div>
  );
}
