'use client';

import React from 'react';
import Image from 'next/image';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { Card3D } from '@/components/card-3d';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { ArrowRight, CheckCircle, Globe, Shield, Zap, Chrome, Firefox, Safari, Edge } from 'lucide-react';

export default function WebAppPage() {
  const features = [
    {
      icon: <Globe className="h-8 w-8 text-primary" />,
      title: 'Access Anywhere',
      description: 'Use ClientComm from any device with a web browser, no installation required.'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'Secure Connection',
      description: 'End-to-end encryption and secure HTTPS connection protect your data.'
    },
    {
      icon: <Zap className="h-8 w-8 text-primary" />,
      title: 'Always Updated',
      description: 'Get the latest features instantly without having to download updates.'
    }
  ];

  const browsers = [
    {
      name: 'Chrome',
      icon: <Chrome className="h-12 w-12" />,
      version: '88+'
    },
    {
      name: 'Firefox',
      icon: <Firefox className="h-12 w-12" />,
      version: '87+'
    },
    {
      name: 'Safari',
      icon: <Safari className="h-12 w-12" />,
      version: '14+'
    },
    {
      name: 'Edge',
      icon: <Edge className="h-12 w-12" />,
      version: '88+'
    }
  ];

  const webAppFeatures = [
    'Real-time messaging with clients',
    'AI-powered automated responses',
    'Calendar integration for scheduling',
    'File sharing and document management',
    'Client database and contact management',
    'Analytics and reporting dashboard',
    'Team collaboration tools',
    'Customizable templates and workflows'
  ];

  return (
    <PageLayout 
      title="ClientComm Web App" 
      subtitle="Access the full power of ClientComm directly from your web browser, no installation required."
    >
      {/* Hero Section */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Always up to date</span>
              </div>
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Works on all modern browsers</span>
              </div>
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>No installation required</span>
              </div>
            </div>
            
            <div className="mt-8">
              <AnimatedButton 
                href="https://app.clientcomm.ai" 
                variant="glow" 
                size="lg"
                icon={<ArrowRight />}
                className="text-lg px-8"
              >
                Launch Web App
              </AnimatedButton>
              
              <p className="mt-4 text-sm text-muted-foreground">
                By using the web app, you agree to our <a href="/terms" className="text-primary hover:underline">Terms of Service</a> and <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>.
              </p>
            </div>
          </div>
          
          <Card3D className="relative aspect-video rounded-xl overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop" 
              alt="ClientComm Web App" 
              fill 
              className="object-cover" 
            />
          </Card3D>
        </div>
      </ScrollReveal>

      {/* Features Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Web App Features</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our web app offers the complete ClientComm experience right in your browser.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <ScrollReveal key={feature.title} delay={index * 0.1}>
              <div className="bg-card border border-border rounded-xl p-6 h-full">
                <div className="mb-4 p-3 rounded-lg w-fit bg-primary/10">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Browser Compatibility */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Browser Compatibility</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            ClientComm works on all modern web browsers.
          </p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {browsers.map((browser) => (
            <div key={browser.name} className="bg-card border border-border rounded-xl p-6 text-center">
              <div className="flex justify-center mb-4">
                {browser.icon}
              </div>
              <h3 className="text-xl font-semibold mb-1">{browser.name}</h3>
              <p className="text-muted-foreground">Version {browser.version}</p>
            </div>
          ))}
        </div>
      </ScrollReveal>

      {/* Feature List */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <Card3D className="relative aspect-square rounded-xl overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=800&auto=format&fit=crop" 
              alt="ClientComm Web Features" 
              fill 
              className="object-cover" 
            />
          </Card3D>
          
          <div>
            <ShimmerText className="text-3xl font-bold mb-6">Everything You Need</ShimmerText>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {webAppFeatures.map((feature, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Progressive Web App */}
      <ScrollReveal className="mb-24">
        <div className="bg-card border border-border rounded-xl p-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-2xl font-bold mb-4">Install as a Desktop App</h2>
              <p className="text-muted-foreground mb-6">
                ClientComm is a Progressive Web App (PWA), which means you can install it on your desktop for quick access, just like a native app.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 text-primary rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">1</div>
                  <p>Open ClientComm in Chrome, Edge, or another compatible browser</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 text-primary rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">2</div>
                  <p>Click the install icon in the address bar (or menu)</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 text-primary rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">3</div>
                  <p>Follow the prompts to install ClientComm</p>
                </div>
              </div>
            </div>
            
            <div className="relative h-64">
              <Image 
                src="https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?q=80&w=800&auto=format&fit=crop" 
                alt="ClientComm as PWA" 
                fill 
                className="object-cover rounded-lg" 
              />
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* CTA Section */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10 text-center">
            <h2 className="text-4xl font-bold mb-6">
              Ready to <GradientText>Get Started</GradientText>?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Launch the ClientComm web app now and start managing your client communications more effectively.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <AnimatedButton 
                href="https://app.clientcomm.ai" 
                variant="glow" 
                size="lg"
                icon={<ArrowRight />}
                className="text-lg px-8"
              >
                Launch Web App
              </AnimatedButton>
              <AnimatedButton 
                href="/help/getting-started" 
                variant="outline" 
                size="lg"
                className="text-lg px-8"
              >
                View Getting Started Guide
              </AnimatedButton>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
