'use client';

import React from 'react';
import Link from 'next/link';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText } from '@/components/gradient-text';
import { motion } from 'framer-motion';
import { Home, MessageSquare, Calendar, Users, DollarSign, HelpCircle, FileText, Info, Download, Globe, Mail, Shield } from 'lucide-react';

export default function SitemapPage() {
  const sitemapSections = [
    {
      title: 'Main Pages',
      icon: <Home className="h-5 w-5" />,
      links: [
        { href: '/', label: 'Home' },
        { href: '/about', label: 'About Us' },
        { href: '/pricing', label: 'Pricing' },
        { href: '/contact', label: 'Contact Us' },
      ]
    },
    {
      title: 'Features',
      icon: <MessageSquare className="h-5 w-5" />,
      links: [
        { href: '/features/ai-messaging', label: 'AI Messaging' },
        { href: '/features/automation', label: 'Automated Follow-ups' },
        { href: '/features/scheduling', label: 'Smart Scheduling' },
        { href: '/features/companies', label: 'Manage Companies' },
      ]
    },
    {
      title: 'Downloads',
      icon: <Download className="h-5 w-5" />,
      links: [
        { href: '/download', label: 'Download Overview' },
        { href: '/download/android', label: 'Android App' },
        { href: '/download/iphone', label: 'iPhone App' },
        { href: '/download/mac-pc', label: 'Desktop Apps' },
        { href: '/web', label: 'Web App' },
      ]
    },
    {
      title: 'Company',
      icon: <Info className="h-5 w-5" />,
      links: [
        { href: '/about', label: 'About Us' },
        { href: '/careers', label: 'Careers' },
        { href: '/brand', label: 'Brand Center' },
      ]
    },
    {
      title: 'Support',
      icon: <HelpCircle className="h-5 w-5" />,
      links: [
        { href: '/help', label: 'Help Center' },
        { href: '/contact', label: 'Contact Us' },
        { href: '/security-advisories', label: 'Security Advisories' },
      ]
    },
    {
      title: 'Legal',
      icon: <FileText className="h-5 w-5" />,
      links: [
        { href: '/terms', label: 'Terms of Service' },
        { href: '/privacy', label: 'Privacy Policy' },
      ]
    },
  ];

  return (
    <PageLayout 
      title="Sitemap" 
      subtitle="Find your way around the ClientComm website with our complete sitemap."
      showParticles={false}
    >
      <ScrollReveal>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {sitemapSections.map((section) => (
            <div key={section.title} className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-primary/10 text-primary rounded-full p-2">
                  {section.icon}
                </div>
                <h2 className="text-xl font-semibold">{section.title}</h2>
              </div>
              
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
                      <Link 
                        href={link.href} 
                        className="text-muted-foreground hover:text-foreground hover:underline"
                      >
                        {link.label}
                      </Link>
                    </motion.div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        
        <div className="bg-secondary/20 rounded-xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10 text-center">
            <h2 className="text-2xl font-bold mb-4">
              <GradientText>Can't Find What You're Looking For?</GradientText>
            </h2>
            <p className="text-lg text-muted-foreground mb-6 max-w-2xl mx-auto">
              If you can't find the page you're looking for, please contact our support team for assistance.
            </p>
            <div className="flex justify-center gap-4">
              <Link 
                href="/contact" 
                className="inline-flex items-center gap-2 text-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                Contact Us
              </Link>
              <Link 
                href="/help" 
                className="inline-flex items-center gap-2 text-primary hover:underline"
              >
                <HelpCircle className="h-4 w-4" />
                Help Center
              </Link>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
