'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { Card3D } from '@/components/card-3d';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Download, CheckCircle, Monitor, Shield, Zap, Laptop } from 'lucide-react';
import { motion } from 'framer-motion';

export default function MacPcDownloadPage() {
  const [activeTab, setActiveTab] = useState('windows');
  
  const features = [
    {
      icon: <Monitor className="h-8 w-8 text-primary" />,
      title: 'Desktop Experience',
      description: 'Full-featured desktop application with keyboard shortcuts and multi-window support.'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'Secure Messaging',
      description: 'End-to-end encryption keeps your client communications private and secure.'
    },
    {
      icon: <Zap className="h-8 w-8 text-primary" />,
      title: 'Seamless Sync',
      description: 'Your conversations sync instantly across all your devices.'
    }
  ];

  const platforms = {
    windows: {
      name: 'Windows',
      version: '2.4.0',
      updated: 'June 10, 2023',
      size: '65 MB',
      requirements: [
        'Windows 10 or Windows 11',
        '4 GB RAM',
        '100 MB of free disk space',
        'Internet connection'
      ],
      downloadUrl: '/downloads/clientcomm-setup-2.4.0.exe'
    },
    mac: {
      name: 'macOS',
      version: '2.4.2',
      updated: 'June 15, 2023',
      size: '72 MB',
      requirements: [
        'macOS 10.15 (Catalina) or later',
        'Apple Silicon or Intel processor',
        '4 GB RAM',
        '120 MB of free disk space',
        'Internet connection'
      ],
      downloadUrl: '/downloads/clientcomm-2.4.2.dmg'
    },
    linux: {
      name: 'Linux',
      version: '2.3.8',
      updated: 'May 28, 2023',
      size: '68 MB',
      requirements: [
        'Ubuntu 20.04 or later, Debian 11 or later, Fedora 35 or later',
        '4 GB RAM',
        '100 MB of free disk space',
        'Internet connection'
      ],
      downloadUrl: '/downloads/clientcomm-2.3.8.AppImage'
    }
  };

  const currentPlatform = platforms[activeTab as keyof typeof platforms];

  return (
    <PageLayout 
      title="ClientComm for Desktop" 
      subtitle="Download our desktop application for Windows, Mac, or Linux and enjoy the full ClientComm experience."
    >
      {/* Platform Tabs */}
      <ScrollReveal className="mb-12">
        <div className="flex justify-center">
          <div className="bg-card border border-border rounded-lg p-1 flex">
            {Object.keys(platforms).map((platform) => (
              <button
                key={platform}
                className={`relative px-6 py-2 rounded-md ${activeTab === platform ? 'text-white' : 'text-muted-foreground hover:text-foreground'}`}
                onClick={() => setActiveTab(platform)}
              >
                {activeTab === platform && (
                  <motion.div
                    className="absolute inset-0 bg-primary rounded-md"
                    layoutId="platform-tab"
                    transition={{ type: 'spring', duration: 0.6 }}
                  />
                )}
                <span className="relative z-10">
                  {platform === 'windows' ? 'Windows' : platform === 'mac' ? 'macOS' : 'Linux'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </ScrollReveal>

      {/* Hero Section */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Latest Version: {currentPlatform.version}</span>
              </div>
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Updated: {currentPlatform.updated}</span>
              </div>
              <div className="flex items-center gap-2 text-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Size: {currentPlatform.size}</span>
              </div>
            </div>
            
            <div className="mt-8">
              <AnimatedButton 
                href={currentPlatform.downloadUrl} 
                variant="glow" 
                size="lg"
                icon={<Download className="h-5 w-5" />}
                className="text-lg px-8"
              >
                Download for {currentPlatform.name}
              </AnimatedButton>
              
              <p className="mt-4 text-sm text-muted-foreground">
                By downloading, you agree to our <a href="/terms" className="text-primary hover:underline">Terms of Service</a> and <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>.
              </p>
            </div>
          </div>
          
          <Card3D className="relative aspect-video rounded-xl overflow-hidden">
            <Image 
              src={`https://images.unsplash.com/photo-${activeTab === 'windows' ? '1537498425277-c283d32ef9db' : activeTab === 'mac' ? '1517336714731-489689fd1ca8' : '1629654297299-c8a68631ff5e'}?q=80&w=800&auto=format&fit=crop`} 
              alt={`ClientComm on ${currentPlatform.name}`} 
              fill 
              className="object-cover" 
            />
          </Card3D>
        </div>
      </ScrollReveal>

      {/* Features Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Desktop Features</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our desktop application offers enhanced features for power users.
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
            {currentPlatform.requirements.map((requirement, index) => (
              <li key={index} className="flex items-start gap-3">
                <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                <span>{requirement}</span>
              </li>
            ))}
          </ul>
        </div>
      </ScrollReveal>

      {/* Installation Guide */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Installation Guide</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Follow these steps to install ClientComm on your {currentPlatform.name} computer.
          </p>
        </div>
        
        <div className="bg-card border border-border rounded-xl p-8">
          {activeTab === 'windows' && (
            <ol className="space-y-6">
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">1</div>
                <div>
                  <h3 className="font-semibold mb-1">Download the Installer</h3>
                  <p className="text-muted-foreground">Click the download button above to get the latest Windows installer.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">2</div>
                <div>
                  <h3 className="font-semibold mb-1">Run the Installer</h3>
                  <p className="text-muted-foreground">Double-click the downloaded .exe file and follow the on-screen instructions.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">3</div>
                <div>
                  <h3 className="font-semibold mb-1">Launch ClientComm</h3>
                  <p className="text-muted-foreground">Once installation is complete, launch ClientComm from your Start menu or desktop shortcut.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">4</div>
                <div>
                  <h3 className="font-semibold mb-1">Sign In or Create Account</h3>
                  <p className="text-muted-foreground">Log in with your existing ClientComm account or create a new one.</p>
                </div>
              </li>
            </ol>
          )}
          
          {activeTab === 'mac' && (
            <ol className="space-y-6">
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">1</div>
                <div>
                  <h3 className="font-semibold mb-1">Download the DMG</h3>
                  <p className="text-muted-foreground">Click the download button above to get the latest macOS disk image.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">2</div>
                <div>
                  <h3 className="font-semibold mb-1">Open the DMG</h3>
                  <p className="text-muted-foreground">Double-click the downloaded .dmg file to open it.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">3</div>
                <div>
                  <h3 className="font-semibold mb-1">Drag to Applications</h3>
                  <p className="text-muted-foreground">Drag the ClientComm icon to the Applications folder.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">4</div>
                <div>
                  <h3 className="font-semibold mb-1">Launch and Sign In</h3>
                  <p className="text-muted-foreground">Open ClientComm from your Applications folder, then sign in or create an account.</p>
                </div>
              </li>
            </ol>
          )}
          
          {activeTab === 'linux' && (
            <ol className="space-y-6">
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">1</div>
                <div>
                  <h3 className="font-semibold mb-1">Download the AppImage</h3>
                  <p className="text-muted-foreground">Click the download button above to get the latest Linux AppImage.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">2</div>
                <div>
                  <h3 className="font-semibold mb-1">Make it Executable</h3>
                  <p className="text-muted-foreground">Open a terminal and run: <code className="bg-secondary/30 px-2 py-1 rounded">chmod +x /path/to/clientcomm-2.3.8.AppImage</code></p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">3</div>
                <div>
                  <h3 className="font-semibold mb-1">Run the AppImage</h3>
                  <p className="text-muted-foreground">Double-click the AppImage or run it from the terminal: <code className="bg-secondary/30 px-2 py-1 rounded">/path/to/clientcomm-2.3.8.AppImage</code></p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">4</div>
                <div>
                  <h3 className="font-semibold mb-1">Sign In or Create Account</h3>
                  <p className="text-muted-foreground">Log in with your existing ClientComm account or create a new one.</p>
                </div>
              </li>
            </ol>
          )}
        </div>
      </ScrollReveal>

      {/* Cross-Platform Section */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">
                <GradientText>Use ClientComm Everywhere</GradientText>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                ClientComm works seamlessly across all your devices. Download our apps for every platform.
              </p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="bg-card border border-border rounded-xl p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <Smartphone className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Mobile Apps</h3>
                <p className="text-muted-foreground mb-6">Take ClientComm with you on your smartphone or tablet.</p>
                <div className="space-y-3">
                  <AnimatedButton 
                    href="/download/android" 
                    variant="outline"
                    size="sm"
                    className="w-full justify-center"
                  >
                    Android
                  </AnimatedButton>
                  <AnimatedButton 
                    href="/download/iphone" 
                    variant="outline"
                    size="sm"
                    className="w-full justify-center"
                  >
                    iPhone
                  </AnimatedButton>
                </div>
              </div>
              
              <div className="bg-card border border-border rounded-xl p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <Laptop className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Desktop Apps</h3>
                <p className="text-muted-foreground mb-6">Get the full-featured experience on your computer.</p>
                <div className="space-y-3">
                  <AnimatedButton 
                    href="/download/mac-pc?platform=windows" 
                    variant="outline"
                    size="sm"
                    className="w-full justify-center"
                  >
                    Windows
                  </AnimatedButton>
                  <AnimatedButton 
                    href="/download/mac-pc?platform=mac" 
                    variant="outline"
                    size="sm"
                    className="w-full justify-center"
                  >
                    macOS
                  </AnimatedButton>
                </div>
              </div>
              
              <div className="bg-card border border-border rounded-xl p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <Monitor className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Web App</h3>
                <p className="text-muted-foreground mb-6">Use ClientComm in any modern web browser, no installation required.</p>
                <AnimatedButton 
                  href="/web" 
                  variant="outline"
                  size="sm"
                  className="w-full justify-center"
                >
                  Open Web App
                </AnimatedButton>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
