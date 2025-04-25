'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface SmartphoneFrameProps {
  imageSrc: string;
  alt: string;
  className?: string;
}

export function SmartphoneFrame({
  imageSrc,
  alt,
  className,
}: SmartphoneFrameProps) {
  return (
    <motion.div
      className={cn('relative mx-auto', className)}
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
    >
      {/* Phone frame */}
      <div className="relative w-[340px] h-[680px] md:w-[400px] md:h-[750px] lg:w-[450px] lg:h-[800px] mx-auto">
        {/* Phone body */}
        <div className="absolute inset-0 bg-[#111] rounded-[40px] shadow-xl overflow-hidden">
          {/* Phone inner bezel */}
          <div className="absolute inset-[3px] bg-black rounded-[38px] overflow-hidden">
            {/* Phone screen */}
            <div className="absolute inset-[12px] overflow-hidden rounded-[30px]">
              {/* Screen content */}
              <div className="relative w-full h-full">
                <Image
                  src={imageSrc}
                  alt={alt}
                  fill
                  className="object-contain"
                  priority
                />
              </div>
            </div>

            {/* Notch */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-[120px] h-[30px] bg-black rounded-b-[14px] flex justify-center items-end pb-1">
              <div className="w-[60px] h-[6px] bg-[#222] rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Phone buttons */}
        <div className="absolute top-[140px] right-0 w-[4px] h-[50px] bg-[#222] rounded-l-sm"></div>
        <div className="absolute top-[210px] right-0 w-[4px] h-[70px] bg-[#222] rounded-l-sm"></div>
        <div className="absolute top-[140px] left-0 w-[4px] h-[70px] bg-[#222] rounded-r-sm"></div>

        {/* Reflection overlay */}
        <div className="absolute inset-0 rounded-[40px] bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none"></div>

        {/* Subtle glow effect */}
        <motion.div
          className="absolute -inset-4 bg-primary/20 rounded-[60px] blur-xl opacity-50 -z-10"
          animate={{
            opacity: [0.3, 0.5, 0.3],
            scale: [0.95, 1.05, 0.95],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </div>
    </motion.div>
  );
}
