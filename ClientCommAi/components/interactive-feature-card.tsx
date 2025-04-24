'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface InteractiveFeatureCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  link?: string;
  linkText?: string;
}

export function InteractiveFeatureCard({
  title,
  description,
  icon: Icon,
  color,
  link,
  linkText = 'Learn more'
}: InteractiveFeatureCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      className="relative rounded-xl overflow-hidden bg-card border border-border h-full"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      viewport={{ once: true, margin: "-100px" }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{
        y: -10,
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}
    >
      {/* Background gradient */}
      <motion.div
        className="absolute inset-0 opacity-20"
        style={{
          background: `radial-gradient(circle at center, ${color} 0%, transparent 70%)`,
        }}
        animate={{
          scale: isHovered ? 1.2 : 1,
        }}
        transition={{ duration: 0.6 }}
      />

      <div className="relative z-10 p-4 sm:p-6 flex flex-col h-full">
        {/* Icon */}
        <motion.div
          className="mb-3 sm:mb-4 p-2 sm:p-3 rounded-lg w-fit"
          style={{ backgroundColor: `${color}20` }}
          animate={{
            y: isHovered ? -5 : 0,
            rotate: isHovered ? 5 : 0
          }}
          transition={{ duration: 0.3 }}
        >
          <Icon className="h-6 w-6 sm:h-8 sm:w-8" style={{ color }} />
        </motion.div>

        {/* Content */}
        <motion.h3
          className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2"
          animate={{
            scale: isHovered ? 1.05 : 1,
          }}
          transition={{ duration: 0.3 }}
        >
          {title}
        </motion.h3>

        <motion.p
          className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6 flex-grow"
          animate={{
            opacity: isHovered ? 1 : 0.8,
          }}
          transition={{ duration: 0.3 }}
        >
          {description}
        </motion.p>

        {/* Link */}
        {link && (
          <motion.div
            animate={{
              y: isHovered ? 0 : 5,
              opacity: isHovered ? 1 : 0.8,
            }}
            transition={{ duration: 0.3 }}
          >
            <Button variant="link" className="p-0" style={{ color }} asChild>
              <Link href={link}>
                {linkText} →
              </Link>
            </Button>
          </motion.div>
        )}
      </div>

      {/* Corner accent */}
      <motion.div
        className="absolute top-0 right-0 w-16 h-16"
        style={{
          background: `linear-gradient(135deg, transparent 50%, ${color}20 50%)`,
        }}
        animate={{
          scale: isHovered ? 1.2 : 1,
        }}
        transition={{ duration: 0.4 }}
      />
    </motion.div>
  );
}
