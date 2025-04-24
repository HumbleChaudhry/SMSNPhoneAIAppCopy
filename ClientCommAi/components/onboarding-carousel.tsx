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
  ReminderIcon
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
      <Carousel setApi={setApi} className="w-full">
        <CarouselContent>
          {carouselItems.map((item) => (
            <CarouselItem key={item.id}>
              <div
                className="relative h-[300px] sm:h-[350px] md:h-[400px] rounded-xl overflow-hidden flex flex-col justify-center items-center p-4 sm:p-6 md:p-8 text-white"
                style={{ backgroundColor: item.backgroundColor }}
              >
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
                    {React.cloneElement(iconItem.icon, { size: iconItem.size, className: "text-white" })}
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
                      {React.cloneElement(iconItem.icon, { size: 30, className: "text-white" })}
                    </motion.div>
                  ))}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-4 text-center z-10">{item.title}</h3>
                <p className="text-sm sm:text-base text-center whitespace-pre-line z-10">{item.description}</p>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="flex justify-center mt-4">
          {carouselItems.map((_, index) => (
            <button
              key={index}
              className={`w-3 h-3 mx-1 rounded-full ${
                current === index ? 'bg-primary' : 'bg-muted'
              }`}
              onClick={() => api?.scrollTo(index)}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
        <CarouselPrevious className="left-1 sm:left-2 h-8 w-8 sm:h-10 sm:w-10" />
        <CarouselNext className="right-1 sm:right-2 h-8 w-8 sm:h-10 sm:w-10" />
      </Carousel>
    </div>
  );
}
