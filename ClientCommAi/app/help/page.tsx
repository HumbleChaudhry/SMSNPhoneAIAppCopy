'use client';

import React, { useState } from 'react';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { motion } from 'framer-motion';
import { Search, MessageSquare, Book, Video, FileText, ChevronRight, HelpCircle, Zap, Settings, Users } from 'lucide-react';

export default function HelpCenterPage() {
  const [searchTerm, setSearchTerm] = useState('');
  
  const categories = [
    {
      icon: <Zap className="h-8 w-8 text-primary" />,
      title: 'Getting Started',
      description: 'New to ClientComm? Start here to learn the basics.',
      link: '/help/getting-started'
    },
    {
      icon: <MessageSquare className="h-8 w-8 text-primary" />,
      title: 'Messaging',
      description: 'Learn how to use our AI-powered messaging features.',
      link: '/help/messaging'
    },
    {
      icon: <Users className="h-8 w-8 text-primary" />,
      title: 'Client Management',
      description: 'Organize and manage your clients effectively.',
      link: '/help/client-management'
    },
    {
      icon: <Settings className="h-8 w-8 text-primary" />,
      title: 'Account Settings',
      description: 'Manage your account, billing, and preferences.',
      link: '/help/account-settings'
    }
  ];

  const resourceTypes = [
    {
      icon: <Book className="h-6 w-6" />,
      title: 'Documentation',
      description: 'Comprehensive guides and reference materials',
      link: '/help/documentation'
    },
    {
      icon: <Video className="h-6 w-6" />,
      title: 'Video Tutorials',
      description: 'Step-by-step video guides for visual learners',
      link: '/help/videos'
    },
    {
      icon: <FileText className="h-6 w-6" />,
      title: 'FAQ',
      description: 'Answers to commonly asked questions',
      link: '/help/faq'
    }
  ];

  const popularArticles = [
    {
      title: 'Setting Up Your First AI Automation',
      category: 'Getting Started',
      link: '/help/getting-started/ai-automation'
    },
    {
      title: 'Connecting Your Twilio Account',
      category: 'Integration',
      link: '/help/integration/twilio'
    },
    {
      title: 'Creating Custom Message Templates',
      category: 'Messaging',
      link: '/help/messaging/templates'
    },
    {
      title: 'Managing Client Groups',
      category: 'Client Management',
      link: '/help/client-management/groups'
    },
    {
      title: 'Upgrading to Pro Plan',
      category: 'Billing',
      link: '/help/account-settings/billing/upgrade'
    },
    {
      title: 'Exporting Your Data',
      category: 'Account Settings',
      link: '/help/account-settings/data-export'
    }
  ];

  return (
    <PageLayout 
      title="Help Center" 
      subtitle="Find answers, learn how to use ClientComm, and get support when you need it."
    >
      {/* Search Section */}
      <ScrollReveal className="mb-16">
        <div className="max-w-3xl mx-auto">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
            <input
              type="text"
              placeholder="Search for help articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-lg"
            />
          </div>
        </div>
      </ScrollReveal>

      {/* Categories */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Browse by Category</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Find the information you need by topic.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {categories.map((category, index) => (
            <ScrollReveal key={category.title} delay={index * 0.1}>
              <motion.div 
                className="bg-card border border-border rounded-xl p-6 h-full"
                whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <div className="mb-4 p-3 rounded-lg w-fit bg-primary/10">
                  {category.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{category.title}</h3>
                <p className="text-muted-foreground mb-4">{category.description}</p>
                <a 
                  href={category.link} 
                  className="text-primary hover:underline font-medium inline-flex items-center gap-1 group"
                >
                  Browse articles
                  <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </motion.div>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Popular Articles */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Popular Articles</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Quick answers to our most frequently asked questions.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {popularArticles.map((article, index) => (
            <motion.a 
              key={article.title}
              href={article.link}
              className="bg-card border border-border rounded-xl p-6 flex items-start gap-4 group"
              whileHover={{ y: -3, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
            >
              <div className="bg-primary/10 text-primary rounded-full p-2 flex-shrink-0">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1 group-hover:text-primary transition-colors">{article.title}</h3>
                <p className="text-sm text-muted-foreground">{article.category}</p>
              </div>
            </motion.a>
          ))}
        </div>
      </ScrollReveal>

      {/* Resource Types */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-3 gap-8">
          {resourceTypes.map((resource, index) => (
            <motion.a 
              key={resource.title}
              href={resource.link}
              className="bg-card border border-border rounded-xl p-8 text-center group"
              whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
            >
              <div className="bg-primary/10 text-primary rounded-full p-4 mx-auto mb-6 w-16 h-16 flex items-center justify-center">
                {resource.icon}
              </div>
              <h3 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">{resource.title}</h3>
              <p className="text-muted-foreground mb-4">{resource.description}</p>
              <span className="text-primary font-medium inline-flex items-center gap-1">
                View {resource.title}
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </motion.a>
          ))}
        </div>
      </ScrollReveal>

      {/* Contact Support */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10 text-center">
            <h2 className="text-3xl font-bold mb-4">
              <GradientText>Still Need Help?</GradientText>
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Our support team is ready to assist you with any questions or issues you may have.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <AnimatedButton 
                href="/contact" 
                variant="glow" 
                icon={<MessageSquare className="h-4 w-4" />}
              >
                Contact Support
              </AnimatedButton>
              <AnimatedButton 
                href="/help/live-chat" 
                variant="outline"
              >
                Start Live Chat
              </AnimatedButton>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
