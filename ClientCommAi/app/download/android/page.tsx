'use client';

import React from 'react';
import Image from 'next/image';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { Card3D } from '@/components/card-3d';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Download, CheckCircle, Smartphone, Shield, Zap } from 'lucide-react';

export default function AndroidDownloadPage() {
  const features = [
    {
      icon: <Smartphone className="h-8 w-8 text-primary" />,
      title: 'Native Android Experience',
      description: 'Optimized for Android devices with intuitive navigation and smooth performance.'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'Secure Messaging',
      description: 'End-to-end encryption keeps your client communications private and secure.'
    },
    {
      icon: <Zap className="h-8 w-8 text-primary" />,
      title: 'Real-time Notifications',
      description: 'Instant alerts when clients message you, so you never miss an important conversation.'
    }
  ];

  const requirements = [
    'Android 8.0 (Oreo) or higher',
    '50 MB of free storage space',
    'Active internet connection'
  ];

  const steps = [
    {
      number: 1,
      title: 'Download the App',
      description: 'Click the download button below to get the latest version from Google Play Store.'
    },
    {
      number: 2,
      title: 'Install and Open',
      description: 'Follow the on-screen instructions to install the app, then open it.'
    },
    {
      number: 3,
      title: 'Sign In or Create Account',
      description: 'Log in with your existing ClientComm account or create a new one.'
    },
    {
      number: 4,
      title: 'Start Communicating',
      description: 'Set up your profile and start managing your client communications.'
    }
  ];

  return (
    <PageLayout 
      title="ClientComm for Android" 
      subtitle="Download our Android app and manage your client communications on the go."
    >
      {/* Hero Section */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Latest Version: 2.4.1</span>
              </div>
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Updated: June 15, 2023</span>
              </div>
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Size: 42 MB</span>
              </div>
            </div>
            
            <div className="mt-8">
              <AnimatedButton 
                href="https://play.google.com/store/apps/details?id=com.clientcomm.app" 
                variant="glow" 
                size="lg"
                icon={<Download className="h-5 w-5" />}
                className="text-lg px-8"
              >
                Download from Google Play
              </AnimatedButton>
              
              <p className="mt-4 text-sm text-muted-foreground">
                By downloading, you agree to our <a href="/terms" className="text-primary hover:underline">Terms of Service</a> and <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>.
              </p>
            </div>
          </div>
          
          <Card3D className="relative aspect-square rounded-xl overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1551650975-87deedd944c3?q=80&w=800&auto=format&fit=crop" 
              alt="ClientComm on Android" 
              fill 
              className="object-cover" 
            />
          </Card3D>
        </div>
      </ScrollReveal>

      {/* Features Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">App Features</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our Android app brings the full power of ClientComm to your mobile device.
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

      {/* Requirements Section */}
      <ScrollReveal className="mb-24">
        <div className="bg-card border border-border rounded-xl p-8">
          <h2 className="text-2xl font-bold mb-6">System Requirements</h2>
          <ul className="space-y-4">
            {requirements.map((requirement, index) => (
              <li key={index} className="flex items-start gap-3">
                <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                <span>{requirement}</span>
              </li>
            ))}
          </ul>
        </div>
      </ScrollReveal>

      {/* Installation Steps */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Installation Guide</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Follow these simple steps to get started with ClientComm on your Android device.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div key={step.number} className="bg-card border border-border rounded-xl p-6">
              <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center mb-4">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </ScrollReveal>

      {/* FAQ Section */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">
                <GradientText>Frequently Asked Questions</GradientText>
              </h2>
            </div>
            
            <div className="space-y-6 max-w-3xl mx-auto">
              <div>
                <h3 className="text-xl font-semibold mb-2">Can I use the same account on multiple devices?</h3>
                <p className="text-muted-foreground">Yes, you can sign in to your ClientComm account on multiple devices, including Android, iOS, and web browsers.</p>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold mb-2">Is the Android app free to download?</h3>
                <p className="text-muted-foreground">Yes, the app is free to download. You'll need a ClientComm account to use it, which offers both free and premium subscription options.</p>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold mb-2">How do I update to the latest version?</h3>
                <p className="text-muted-foreground">The app will automatically update through the Google Play Store. You can also manually check for updates in the Play Store app.</p>
              </div>
              
              <div className="text-center mt-12">
                <AnimatedButton 
                  href="/help" 
                  variant="outline"
                >
                  Visit Help Center
                </AnimatedButton>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
