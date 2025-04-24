'use client';

import React from 'react';
import Image from 'next/image';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { Card3D } from '@/components/card-3d';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Download, Copy, Check } from 'lucide-react';
import { motion, useMotionValue, useTransform } from 'framer-motion';

export default function BrandPage() {
  const [copiedColor, setCopiedColor] = React.useState<string | null>(null);
  
  const copyToClipboard = (text: string, colorName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedColor(colorName);
    setTimeout(() => setCopiedColor(null), 2000);
  };

  const colors = [
    { name: 'Primary', hex: '#8F0B0B', rgb: 'rgb(143, 11, 11)' },
    { name: 'Secondary', hex: '#FF5757', rgb: 'rgb(255, 87, 87)' },
    { name: 'Background', hex: '#1C2333', rgb: 'rgb(28, 35, 51)' },
    { name: 'Foreground', hex: '#F9FAFB', rgb: 'rgb(249, 250, 251)' },
    { name: 'Muted', hex: '#2A3447', rgb: 'rgb(42, 52, 71)' },
    { name: 'Border', hex: '#374151', rgb: 'rgb(55, 65, 81)' }
  ];

  const logoVariants = [
    { name: 'Dark Background', image: '/logo-light.png', background: 'bg-[#1C2333]' },
    { name: 'Light Background', image: '/logo-dark.png', background: 'bg-white' },
    { name: 'Monochrome', image: '/logo-mono.png', background: 'bg-gray-100' }
  ];

  const downloadAssets = [
    { name: 'Logo Pack (All Formats)', size: '2.4 MB', link: '/downloads/clientcomm-logo-pack.zip' },
    { name: 'Brand Guidelines PDF', size: '1.8 MB', link: '/downloads/clientcomm-brand-guidelines.pdf' },
    { name: 'Social Media Assets', size: '5.2 MB', link: '/downloads/clientcomm-social-assets.zip' },
    { name: 'Presentation Templates', size: '3.7 MB', link: '/downloads/clientcomm-presentation-templates.zip' }
  ];

  return (
    <PageLayout 
      title="Brand Center" 
      subtitle="Everything you need to know about the ClientComm brand, including logos, colors, and guidelines."
    >
      {/* Logo Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Our Logo</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            The ClientComm logo represents our commitment to modern, AI-powered communication.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {logoVariants.map((variant) => (
            <Card3D 
              key={variant.name}
              className={`${variant.background} rounded-xl p-8 flex flex-col items-center justify-center h-64`}
            >
              <div className="relative h-24 w-full mb-6">
                <Image 
                  src={variant.image} 
                  alt={`ClientComm logo - ${variant.name}`} 
                  fill
                  className="object-contain"
                />
              </div>
              <p className={variant.background === 'bg-white' ? 'text-gray-800' : 'text-white'}>
                {variant.name}
              </p>
            </Card3D>
          ))}
        </div>
        
        <div className="mt-8 text-center">
          <AnimatedButton 
            href="/downloads/clientcomm-logo-pack.zip" 
            variant="outline"
            icon={<Download className="h-4 w-4" />}
          >
            Download Logo Pack
          </AnimatedButton>
        </div>
      </ScrollReveal>

      {/* Color Palette Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Color Palette</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our color palette is designed to convey trust, innovation, and professionalism.
          </p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {colors.map((color) => (
            <motion.div 
              key={color.name}
              className="rounded-xl overflow-hidden border border-border"
              whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
            >
              <div 
                className="h-32" 
                style={{ backgroundColor: color.hex }}
              />
              <div className="p-4 bg-card">
                <h3 className="font-semibold mb-1">{color.name}</h3>
                <div className="flex flex-col gap-2 mt-2">
                  <button 
                    className="flex items-center justify-between text-sm text-muted-foreground hover:text-foreground"
                    onClick={() => copyToClipboard(color.hex, `${color.name}-hex`)}
                  >
                    <span>{color.hex}</span>
                    {copiedColor === `${color.name}-hex` ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button 
                    className="flex items-center justify-between text-sm text-muted-foreground hover:text-foreground"
                    onClick={() => copyToClipboard(color.rgb, `${color.name}-rgb`)}
                  >
                    <span>{color.rgb}</span>
                    {copiedColor === `${color.name}-rgb` ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollReveal>

      {/* Typography Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Typography</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our typography is clean, modern, and highly readable across all devices.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-12">
          <div className="bg-card border border-border rounded-xl p-8">
            <h3 className="text-2xl font-semibold mb-6">Headings: Inter</h3>
            <div className="space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-2">H1 - 48px / 3rem</p>
                <p className="text-5xl font-bold">Main Heading</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">H2 - 36px / 2.25rem</p>
                <p className="text-4xl font-bold">Section Heading</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">H3 - 24px / 1.5rem</p>
                <p className="text-2xl font-bold">Subsection Heading</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">H4 - 18px / 1.125rem</p>
                <p className="text-lg font-semibold">Small Heading</p>
              </div>
            </div>
          </div>
          
          <div className="bg-card border border-border rounded-xl p-8">
            <h3 className="text-2xl font-semibold mb-6">Body: Inter</h3>
            <div className="space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Body Large - 18px / 1.125rem</p>
                <p className="text-lg">This is large body text used for important paragraphs and introductions.</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Body Regular - 16px / 1rem</p>
                <p className="text-base">This is regular body text used for most content throughout the website and application.</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Body Small - 14px / 0.875rem</p>
                <p className="text-sm">This is small body text used for secondary information, captions, and metadata.</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Caption - 12px / 0.75rem</p>
                <p className="text-xs">This is caption text used for very small text elements like footnotes and legal text.</p>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Downloads Section */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">
                <GradientText>Brand Assets</GradientText>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Download official ClientComm brand assets for your marketing materials.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {downloadAssets.map((asset) => (
                <motion.div 
                  key={asset.name}
                  className="bg-card border border-border rounded-xl p-6"
                  whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                >
                  <h3 className="font-semibold mb-1">{asset.name}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{asset.size}</p>
                  <AnimatedButton 
                    href={asset.link} 
                    variant="outline"
                    size="sm"
                    icon={<Download className="h-4 w-4" />}
                    className="w-full justify-center"
                  >
                    Download
                  </AnimatedButton>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
