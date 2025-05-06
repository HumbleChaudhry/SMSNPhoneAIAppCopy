'use client';

import React, { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ParticlesBackground } from '@/components/particles-background';
import { CursorSpotlight } from '@/components/cursor-spotlight';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText } from '@/components/gradient-text';

interface PageLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  showParticles?: boolean;
  showSpotlight?: boolean;
}

export function PageLayout({
  children,
  title,
  subtitle,
  showParticles = true,
  showSpotlight = true
}: PageLayoutProps) {
  return (
    <div className="min-h-screen bg-background pt-32 relative">
      {/* Background Effects */}
      {showParticles && <ParticlesBackground />}
      {showSpotlight && <CursorSpotlight />}

      <div className="container mx-auto px-4 pb-16 relative z-10 max-w-full">
        <ScrollReveal className="max-w-4xl mx-auto text-center mb-8 md:mb-16">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 md:mb-6">
            <GradientText>{title}</GradientText>
          </h1>
          {subtitle && (
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto px-2">
              {subtitle}
            </p>
          )}
        </ScrollReveal>

        {children}
      </div>
    </div>
  );
}
