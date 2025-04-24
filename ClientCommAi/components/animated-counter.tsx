'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface AnimatedCounterProps {
  value: number;
  label: string;
  duration?: number;
  prefix?: string;
  suffix?: string;
}

export function AnimatedCounter({
  value,
  label,
  duration = 2,
  prefix = '',
  suffix = ''
}: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (isInView && !hasAnimated) {
      let start = 0;
      const end = value;
      const totalFrames = Math.min(end, duration * 60); // 60fps for duration seconds
      const increment = end / totalFrames;

      const counter = setInterval(() => {
        start += increment;
        if (start >= end) {
          setCount(end);
          setHasAnimated(true);
          clearInterval(counter);
        } else {
          setCount(Math.floor(start));
        }
      }, 1000 / 60);

      return () => clearInterval(counter);
    }
  }, [isInView, value, duration, hasAnimated]);

  return (
    <motion.div
      ref={ref}
      className="text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
        animate={isInView ? { scale: [1, 1.2, 1] } : {}}
        transition={{ duration: 0.5, delay: duration }}
      >
        {prefix}{count.toLocaleString()}{suffix}
      </motion.div>
      <div className="text-sm sm:text-base text-muted-foreground">{label}</div>
    </motion.div>
  );
}

interface StatsRowProps {
  stats: {
    value: number;
    label: string;
    prefix?: string;
    suffix?: string;
  }[];
}

export function StatsRow({ stats }: StatsRowProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8 py-6 sm:py-8 md:py-12">
      {stats.map((stat, index) => (
        <AnimatedCounter
          key={index}
          value={stat.value}
          label={stat.label}
          prefix={stat.prefix}
          suffix={stat.suffix}
          duration={1.5 + index * 0.2}
        />
      ))}
    </div>
  );
}
