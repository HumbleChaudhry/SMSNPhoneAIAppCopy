'use client';

import React, { ReactNode } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface AnimatedButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'outline' | 'ghost' | 'glow';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
}

export function AnimatedButton({
  children,
  href,
  onClick,
  variant = 'default',
  size = 'md',
  className = '',
  icon,
  iconPosition = 'right'
}: AnimatedButtonProps) {
  const sizeClasses = {
    sm: 'py-1 px-3 text-sm',
    md: 'py-2 px-4 text-base',
    lg: 'py-3 px-6 text-lg'
  };

  const variantClasses = {
    default: 'bg-primary text-white hover:bg-primary/90',
    outline: 'bg-transparent border border-primary text-primary hover:bg-primary/10',
    ghost: 'bg-transparent text-primary hover:bg-primary/10',
    glow: 'bg-primary text-white shadow-[0_0_15px_rgba(143,11,11,0.5)] hover:shadow-[0_0_25px_rgba(143,11,11,0.7)] relative z-20'
  };

  const buttonContent = (
    <>
      {icon && iconPosition === 'left' && (
        <motion.span
          className="mr-2 inline-block"
          animate={{ x: [-2, 0, -2] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          {icon}
        </motion.span>
      )}

      <span>{children}</span>

      {icon && iconPosition === 'right' && (
        <motion.span
          className="ml-2 inline-block"
          animate={{ x: [0, 2, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          {icon}
        </motion.span>
      )}
    </>
  );

  const buttonClasses = cn(
    'relative inline-flex items-center justify-center rounded-md font-medium transition-all',
    sizeClasses[size],
    variantClasses[variant],
    className
  );

  const buttonMotion = (
    <motion.div
      className={buttonClasses}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      onClick={onClick}
    >
      {/* Animated background for glow variant */}
      {variant === 'glow' && (
        <motion.div
          className="absolute inset-0 -z-10 rounded-md opacity-50 blur-md overflow-hidden"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.5, 0.8, 0.5]
          }}
          transition={{
            repeat: Infinity,
            duration: 2,
            ease: "easeInOut"
          }}
          style={{
            backgroundColor: '#8F0B0B',
            boxShadow: '0 0 20px 5px rgba(143, 11, 11, 0.7)',
            transform: 'translateZ(0)',
            maxWidth: '100%'
          }}
        />
      )}

      {buttonContent}
    </motion.div>
  );

  if (href) {
    return (
      <Link href={href}>
        {buttonMotion}
      </Link>
    );
  }

  return buttonMotion;
}
