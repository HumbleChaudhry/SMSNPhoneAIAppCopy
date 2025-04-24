'use client';

import React from 'react';
import Image from 'next/image';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal, StaggeredScrollReveal } from '@/components/scroll-reveal';
import { Card3D } from '@/components/card-3d';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { ArrowRight, Users, Globe, Award, Heart } from 'lucide-react';

export default function AboutPage() {
  const teamMembers = [
    {
      name: 'Sarah Johnson',
      role: 'CEO & Founder',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop',
      bio: 'Sarah founded ClientComm with a vision to transform business communications through AI.'
    },
    {
      name: 'Michael Chen',
      role: 'CTO',
      image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400&auto=format&fit=crop',
      bio: 'Michael leads our engineering team and has over 15 years of experience in AI and machine learning.'
    },
    {
      name: 'Jessica Williams',
      role: 'Head of Product',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=400&auto=format&fit=crop',
      bio: 'Jessica ensures our products are intuitive, powerful, and aligned with our users\' needs.'
    },
    {
      name: 'David Rodriguez',
      role: 'Head of Customer Success',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop',
      bio: 'David and his team are dedicated to helping our customers get the most out of ClientComm.'
    }
  ];

  const values = [
    {
      icon: <Users className="h-8 w-8 text-primary" />,
      title: 'Customer First',
      description: 'We build our products with our customers\' needs at the center of everything we do.'
    },
    {
      icon: <Globe className="h-8 w-8 text-primary" />,
      title: 'Innovation',
      description: 'We constantly push the boundaries of what\'s possible with AI and communication technology.'
    },
    {
      icon: <Award className="h-8 w-8 text-primary" />,
      title: 'Excellence',
      description: 'We strive for excellence in every aspect of our products and services.'
    },
    {
      icon: <Heart className="h-8 w-8 text-primary" />,
      title: 'Integrity',
      description: 'We operate with transparency, honesty, and respect for our customers and each other.'
    }
  ];

  return (
    <PageLayout 
      title="About ClientComm" 
      subtitle="We're on a mission to transform how businesses communicate with their clients through the power of AI."
    >
      {/* Our Story Section */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <ShimmerText className="text-3xl font-bold mb-6">Our Story</ShimmerText>
            <div className="space-y-4 text-lg">
              <p>
                ClientComm was founded in 2023 with a simple but powerful vision: to help businesses of all sizes communicate more effectively with their clients through the power of AI.
              </p>
              <p>
                Our founder, Sarah Johnson, experienced firsthand the challenges of managing client communications while running her own consulting business. She envisioned a solution that would automate routine interactions while maintaining the personal touch that clients value.
              </p>
              <p>
                Today, ClientComm serves thousands of businesses worldwide, from solo entrepreneurs to large enterprises, all united by the desire to provide exceptional client service while working more efficiently.
              </p>
            </div>
          </div>
          <Card3D className="relative aspect-square rounded-xl overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop" 
              alt="ClientComm Team" 
              fill 
              className="object-cover" 
            />
          </Card3D>
        </div>
      </ScrollReveal>

      {/* Our Values Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Our Values</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            These core principles guide everything we do at ClientComm.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {values.map((value, index) => (
            <ScrollReveal key={value.title} delay={index * 0.1}>
              <div className="bg-card border border-border rounded-xl p-6 h-full">
                <div className="mb-4 p-3 rounded-lg w-fit bg-primary/10">
                  {value.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{value.title}</h3>
                <p className="text-muted-foreground">{value.description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Team Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Our Team</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Meet the people behind ClientComm who are passionate about transforming business communication.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {teamMembers.map((member, index) => (
            <ScrollReveal key={member.name} delay={index * 0.1}>
              <Card3D className="bg-card border border-border rounded-xl overflow-hidden h-full">
                <div className="aspect-square relative">
                  <Image 
                    src={member.image} 
                    alt={member.name} 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold mb-1">{member.name}</h3>
                  <p className="text-primary mb-3">{member.role}</p>
                  <p className="text-muted-foreground">{member.bio}</p>
                </div>
              </Card3D>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Join Us CTA */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <h2 className="text-4xl font-bold mb-6">
              Join Our <GradientText>Mission</GradientText>
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              We're always looking for talented individuals who are passionate about AI, communication, and creating exceptional customer experiences.
            </p>
            <AnimatedButton 
              href="/careers" 
              variant="glow" 
              size="lg"
              icon={<ArrowRight />}
              className="text-lg px-8"
            >
              View Open Positions
            </AnimatedButton>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
