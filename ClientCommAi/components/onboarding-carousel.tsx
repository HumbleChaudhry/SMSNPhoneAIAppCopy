'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import {
  MessageIcon,
  ClientsIcon,
  PhoneIcon,
  CompaniesIcon,
  AIIcon,
  ScheduleIcon,
  AutomationIcon,
  ReminderIcon,
} from '@/components/icons';

const carouselItems = [
  {
    id: '1',
    title: 'Welcome to ClientComm',
    description:
      'Seamlessly manage client communications\nand grow your business with\nsmart automation',
    backgroundColor: '#000000',
    icons: [
      {
        icon: <MessageIcon />,
        position: { top: 200, left: 80 },
        size: 60,
        delay: 300,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 140, left: 200 },
        size: 50,
        delay: 600,
      },
      {
        icon: <PhoneIcon />,
        position: { top: 300, left: 250 },
        size: 50,
        delay: 900,
      },
    ],
  },
  {
    id: '2',
    title: 'Manage Multiple Companies',
    description:
      'Organize your clients by company with\nseparate databases, making it easy to\nmanage multiple businesses all in one place',
    backgroundColor: '#50C878', // Green
    icons: [
      {
        icon: <CompaniesIcon />,
        position: { top: 130, left: 180 },
        size: 70,
        delay: 300,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 230, left: 100 },
        size: 50,
        delay: 600,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 240, left: 270 },
        size: 50,
        delay: 900,
      },
    ],
  },
  {
    id: '3',
    title: 'AI-Powered Messaging',
    description:
      'Let our AI handle client inquiries,\nprovide information, and even\nschedule appointments automatically',
    backgroundColor: '#8E44AD', // Purple
    icons: [
      {
        icon: <AIIcon />,
        position: { top: 150, left: 180 },
        size: 70,
        delay: 300,
      },
      {
        icon: <MessageIcon />,
        position: { top: 250, left: 100 },
        size: 50,
        delay: 600,
      },
      {
        icon: <ScheduleIcon />,
        position: { top: 250, left: 270 },
        size: 50,
        delay: 900,
      },
    ],
  },
  {
    id: '4',
    title: 'Smart Scheduling',
    description:
      'Effortlessly manage appointments\nwith AI-assisted scheduling that\nsyncs with your calendar',
    backgroundColor: '#FF7F50', // Coral
    icons: [
      {
        icon: <ScheduleIcon />,
        position: { top: 150, left: 180 },
        size: 70,
        delay: 400,
      },
      {
        icon: <AIIcon />,
        position: { top: 260, left: 120 },
        size: 50,
        delay: 700,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 240, left: 250 },
        size: 50,
        delay: 1000,
      },
    ],
  },
  {
    id: '5',
    title: 'Automated Follow-ups',
    description:
      'Create custom message generators\nfor reminders, follow-ups and promotions\nthat keep your clients engaged',
    backgroundColor: '#34495E', // Dark blue
    icons: [
      {
        icon: <AutomationIcon />,
        position: { top: 150, left: 180 },
        size: 70,
        delay: 300,
      },
      {
        icon: <ReminderIcon />,
        position: { top: 250, left: 100 },
        size: 50,
        delay: 600,
      },
      {
        icon: <MessageIcon />,
        position: { top: 250, left: 260 },
        size: 50,
        delay: 900,
      },
    ],
  },
];

export function OnboardingCarousel() {
  const [api, setApi] = useState(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) {
      return;
    }

    const handleSelect = () => {
      setCurrent(api.selectedScrollSnap());
    };

    api.on('select', handleSelect);
    return () => {
      api.off('select', handleSelect);
    };
  }, [api]);

  return (
    <div className="w-full max-w-4xl mx-auto">
      <Carousel setApi={setApi} className="w-full" opts={{ loop: true }}>
        <CarouselContent>
          {carouselItems.map((item) => (
            <CarouselItem key={item.id}>
              <div
                className="relative h-[300px] sm:h-[350px] md:h-[400px] rounded-xl overflow-hidden flex flex-col justify-center items-center p-4 sm:p-6 md:p-8 text-white"
                style={{
                  background: `linear-gradient(135deg, ${item.backgroundColor}, ${item.backgroundColor}CC)`,
                }}
              >
                {/* Animated background elements */}
                <motion.div
                  className="absolute inset-0 opacity-20"
                  animate={{
                    backgroundPosition: ['0% 0%', '100% 100%'],
                  }}
                  transition={{
                    duration: 20,
                    repeat: Infinity,
                    repeatType: 'reverse',
                    ease: 'linear',
                  }}
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='%23ffffff' fill-opacity='0.1' fill-rule='evenodd'/%3E%3C/svg%3E\")",
                    backgroundSize: '180px 180px',
                  }}
                />

                {/* Glowing accent */}
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-white/20 to-transparent"
                  animate={{
                    opacity: [0.1, 0.2, 0.1],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />

                {/* Desktop icons with absolute positioning */}
                {item.icons.map((iconItem, index) => (
                  <motion.div
                    key={index}
                    className="absolute hidden sm:block"
                    style={{
                      top: iconItem.position.top,
                      left: iconItem.position.left,
                    }}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: iconItem.delay / 1000, duration: 0.5 }}
                  >
                    <motion.div
                      animate={{
                        y: [0, -8, 0],
                        rotate: [0, 5, 0, -5, 0],
                      }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        ease: 'easeInOut',
                        delay: index * 0.5,
                      }}
                    >
                      {React.cloneElement(iconItem.icon, {
                        size: iconItem.size,
                        className: 'text-white drop-shadow-lg',
                      })}
                    </motion.div>
                  </motion.div>
                ))}

                {/* Mobile icons in a row */}
                <div className="flex justify-center gap-4 mb-4 sm:hidden">
                  {item.icons.map((iconItem, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.2, duration: 0.5 }}
                    >
                      <motion.div
                        animate={{
                          y: [0, -5, 0],
                          rotate: [0, 3, 0, -3, 0],
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut',
                          delay: index * 0.3,
                        }}
                      >
                        {React.cloneElement(iconItem.icon, {
                          size: 30,
                          className: 'text-white drop-shadow-lg',
                        })}
                      </motion.div>
                    </motion.div>
                  ))}
                </div>

                {/* Content */}
                <div className="relative z-10 bg-black/30 backdrop-blur-sm px-6 py-4 rounded-xl border border-white/10 shadow-xl">
                  <motion.h3
                    className="text-xl sm:text-2xl font-bold mb-2 sm:mb-4 text-center"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                  >
                    {item.title}
                  </motion.h3>
                  <motion.p
                    className="text-sm sm:text-base text-center whitespace-pre-line text-white/90"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                  >
                    {item.description}
                  </motion.p>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {/* Modern indicator dots */}
        <div className="flex justify-center mt-6">
          {carouselItems.map((_, index) => (
            <motion.button
              key={index}
              className={`relative mx-1 group`}
              onClick={() => api?.scrollTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
            >
              <span
                className={`block w-3 h-3 rounded-full transition-all duration-300 ${
                  current === index
                    ? 'bg-primary scale-100'
                    : 'bg-muted scale-75 opacity-70'
                }`}
              />
              {current === index && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-primary/30"
                  initial={{ scale: 1 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              )}
            </motion.button>
          ))}
        </div>

        {/* Improved navigation buttons */}
        <CarouselPrevious className="left-2 sm:left-4 h-8 w-8 sm:h-10 sm:w-10 bg-black/30 border-white/10 backdrop-blur-sm hover:bg-primary/80 transition-all duration-300" />
        <CarouselNext className="right-2 sm:right-4 h-8 w-8 sm:h-10 sm:w-10 bg-black/30 border-white/10 backdrop-blur-sm hover:bg-primary/80 transition-all duration-300" />
      </Carousel>
    </div>
  );
}
