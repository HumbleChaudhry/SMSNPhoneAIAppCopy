'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Building2, Users, Database, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { ParticlesBackground } from '@/components/particles-background';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Card3D } from '@/components/card-3d';
import { InteractiveFeatureCard } from '@/components/interactive-feature-card';
import { CursorSpotlight } from '@/components/cursor-spotlight';

export default function CompaniesFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32 relative">
      {/* Background Effects */}
      <ParticlesBackground />
      <CursorSpotlight />

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Section */}
        <ScrollReveal className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-6xl font-bold mb-6">
            <GradientText>Manage Multiple</GradientText> Companies
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Organize your clients by company with separate databases, making it easy to manage multiple businesses all in one place
          </p>
          <AnimatedButton 
            href="/download" 
            variant="glow" 
            size="lg"
            icon={<ArrowRight />}
            className="text-lg px-8"
          >
            Get Started
          </AnimatedButton>
        </ScrollReveal>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <InteractiveFeatureCard
            title="Company Profiles"
            description="Create separate profiles for each company you manage with custom settings and branding."
            icon={Building2}
            color="#8F0B0B"
          />
          
          <InteractiveFeatureCard
            title="Client Organization"
            description="Organize clients by company for better segmentation and targeted communications."
            icon={Users}
            color="#FF5757"
          />
          
          <InteractiveFeatureCard
            title="Separate Databases"
            description="Keep client data separate between companies for better organization and privacy."
            icon={Database}
            color="#8F0B0B"
          />
        </div>

        {/* How It Works */}
        <div className="max-w-4xl mx-auto mb-16">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-center mb-8">
              <ShimmerText>How It Works</ShimmerText>
            </h2>
          </ScrollReveal>

          <div className="space-y-12">
            <ScrollReveal direction="right">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <Card3D className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                  <Image
                    src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=800&auto=format&fit=crop"
                    alt="Company Profiles"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Create Company Profiles</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Set up separate profiles for each business you manage, with custom settings, branding, and messaging templates.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <div className="md:order-last">
                  <Card3D className="md:w-full flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                    <Image
                      src="https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?q=80&w=800&auto=format&fit=crop"
                      alt="Client Assignment"
                      fill
                      className="object-cover"
                    />
                  </Card3D>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText from="#FF5757" to="#8F0B0B">Assign Clients to Companies</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Organize your client database by assigning each client to their respective company for better segmentation.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <Card3D className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                  <Image
                    src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop"
                    alt="Switch Between Companies"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Switch Between Companies</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Easily toggle between different company profiles to manage communications for each business separately.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Benefits Section */}
        <div className="max-w-4xl mx-auto mb-16">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-center mb-8">
              <ShimmerText>Benefits</ShimmerText>
            </h2>
          </ScrollReveal>

          <div className="grid md:grid-cols-2 gap-8">
            <ScrollReveal delay={0.1}>
              <Card3D className="bg-card border border-border rounded-xl p-6 h-full">
                <h3 className="text-xl font-semibold mb-4">Better Organization</h3>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Keep client data organized by company</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Avoid mixing communications between different businesses</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Maintain separate contact lists for each company</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Track performance metrics separately for each business</span>
                  </li>
                </ul>
              </Card3D>
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
              <Card3D className="bg-card border border-border rounded-xl p-6 h-full">
                <h3 className="text-xl font-semibold mb-4">Streamlined Management</h3>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Manage multiple businesses from a single platform</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Create company-specific message templates</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Set different automation rules for each company</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-primary flex-shrink-0 mt-0.5">✓</span>
                    <span>Customize branding for each business</span>
                  </li>
                </ul>
              </Card3D>
            </ScrollReveal>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-12 text-center mb-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>

          <ScrollReveal className="relative z-10">
            <h2 className="text-4xl font-bold mb-6">
              Ready to <GradientText>organize</GradientText> your client communications?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Get started with ClientComm today and manage multiple companies with ease.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <AnimatedButton 
                href="/download" 
                variant="glow" 
                size="lg"
                icon={<ArrowRight />}
                className="text-lg px-8"
              >
                Download Now
              </AnimatedButton>
              <AnimatedButton 
                href="/demo" 
                variant="outline" 
                size="lg"
                className="text-lg px-8"
              >
                Book a Demo
              </AnimatedButton>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
}
