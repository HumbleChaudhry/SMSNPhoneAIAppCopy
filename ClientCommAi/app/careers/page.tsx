'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal, StaggeredScrollReveal } from '@/components/scroll-reveal';
import { Card3D } from '@/components/card-3d';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin, Briefcase, Clock, ChevronDown, ChevronUp } from 'lucide-react';

export default function CareersPage() {
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  const toggleJob = (id: string) => {
    if (expandedJob === id) {
      setExpandedJob(null);
    } else {
      setExpandedJob(id);
    }
  };

  const benefits = [
    {
      title: 'Flexible Work',
      description: 'Work from anywhere with flexible hours that fit your lifestyle.',
      image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop'
    },
    {
      title: 'Health & Wellness',
      description: 'Comprehensive health insurance and wellness programs to keep you at your best.',
      image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=400&auto=format&fit=crop'
    },
    {
      title: 'Growth Opportunities',
      description: 'Continuous learning with education stipends and career development paths.',
      image: 'https://images.unsplash.com/photo-1552581234-26160f608093?q=80&w=400&auto=format&fit=crop'
    },
    {
      title: 'Inclusive Culture',
      description: 'A diverse and inclusive environment where everyone belongs and can thrive.',
      image: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=400&auto=format&fit=crop'
    }
  ];

  const jobs = [
    {
      id: 'senior-ai-engineer',
      title: 'Senior AI Engineer',
      location: 'Remote',
      type: 'Full-time',
      department: 'Engineering',
      description: 'We\'re looking for a Senior AI Engineer to help us push the boundaries of what\'s possible with our AI-powered communication platform.',
      responsibilities: [
        'Design and implement advanced AI models for natural language processing and understanding',
        'Optimize AI performance for real-time communication applications',
        'Collaborate with product and engineering teams to integrate AI capabilities',
        'Stay current with the latest AI research and technologies'
      ],
      requirements: [
        'Bachelor\'s or Master\'s degree in Computer Science, AI, or related field',
        '5+ years of experience in AI/ML engineering',
        'Strong experience with NLP, deep learning, and conversational AI',
        'Proficiency in Python and relevant AI frameworks (TensorFlow, PyTorch, etc.)'
      ]
    },
    {
      id: 'product-manager',
      title: 'Product Manager',
      location: 'San Francisco, CA (Hybrid)',
      type: 'Full-time',
      department: 'Product',
      description: 'Join our product team to shape the future of ClientComm\'s AI-powered communication platform.',
      responsibilities: [
        'Define product strategy and roadmap for key features',
        'Work closely with engineering, design, and marketing teams',
        'Gather and analyze user feedback to inform product decisions',
        'Monitor product performance and identify opportunities for improvement'
      ],
      requirements: [
        'Bachelor\'s degree in Business, Computer Science, or related field',
        '3+ years of product management experience, preferably in SaaS',
        'Strong analytical and problem-solving skills',
        'Excellent communication and stakeholder management abilities'
      ]
    },
    {
      id: 'ux-designer',
      title: 'UX Designer',
      location: 'Remote',
      type: 'Full-time',
      department: 'Design',
      description: 'Help us create intuitive and delightful user experiences for our AI-powered communication platform.',
      responsibilities: [
        'Design user-centered interfaces and experiences for web and mobile applications',
        'Conduct user research and usability testing',
        'Create wireframes, prototypes, and high-fidelity designs',
        'Collaborate with product and engineering teams to implement designs'
      ],
      requirements: [
        'Bachelor\'s degree in Design, HCI, or related field',
        '3+ years of UX design experience',
        'Strong portfolio demonstrating user-centered design process',
        'Proficiency in design tools (Figma, Sketch, etc.)'
      ]
    },
    {
      id: 'customer-success-manager',
      title: 'Customer Success Manager',
      location: 'New York, NY (Hybrid)',
      type: 'Full-time',
      department: 'Customer Success',
      description: 'Join our customer success team to help our clients get the most out of ClientComm.',
      responsibilities: [
        'Onboard new customers and ensure successful adoption of our platform',
        'Develop and maintain strong relationships with key clients',
        'Identify upsell opportunities and contribute to retention strategies',
        'Gather customer feedback to inform product improvements'
      ],
      requirements: [
        'Bachelor\'s degree in Business, Communications, or related field',
        '3+ years of customer success or account management experience',
        'Strong communication and relationship-building skills',
        'Experience with CRM systems and customer success tools'
      ]
    }
  ];

  return (
    <PageLayout 
      title="Join Our Team" 
      subtitle="Build the future of business communication with us. Explore our open positions and benefits."
    >
      {/* Culture Section */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <Card3D className="relative aspect-square rounded-xl overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop" 
              alt="ClientComm Team Culture" 
              fill 
              className="object-cover" 
            />
          </Card3D>
          <div>
            <ShimmerText className="text-3xl font-bold mb-6">Our Culture</ShimmerText>
            <div className="space-y-4 text-lg">
              <p>
                At ClientComm, we're building a team of passionate individuals who are excited about transforming how businesses communicate with their clients.
              </p>
              <p>
                We value innovation, collaboration, and a healthy work-life balance. Our team members are empowered to take ownership of their work and make a real impact on our product and our customers.
              </p>
              <p>
                We believe in fostering an inclusive environment where diverse perspectives are valued and everyone has the opportunity to grow and succeed.
              </p>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Benefits Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Why Work With Us</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            We offer competitive compensation and a range of benefits to support our team members.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((benefit, index) => (
            <ScrollReveal key={benefit.title} delay={index * 0.1}>
              <Card3D className="bg-card border border-border rounded-xl overflow-hidden h-full">
                <div className="aspect-video relative">
                  <Image 
                    src={benefit.image} 
                    alt={benefit.title} 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold mb-2">{benefit.title}</h3>
                  <p className="text-muted-foreground">{benefit.description}</p>
                </div>
              </Card3D>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Open Positions Section */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Open Positions</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Join our team and help shape the future of client communication.
          </p>
        </div>
        
        <div className="space-y-6">
          {jobs.map((job) => (
            <motion.div 
              key={job.id}
              className="bg-card border border-border rounded-xl overflow-hidden"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div 
                className="p-6 cursor-pointer"
                onClick={() => toggleJob(job.id)}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold mb-2">{job.title}</h3>
                    <div className="flex flex-wrap gap-3 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Briefcase className="h-4 w-4" />
                        <span>{job.type}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{job.department}</span>
                      </div>
                    </div>
                  </div>
                  <motion.div
                    animate={{ rotate: expandedJob === job.id ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {expandedJob === job.id ? (
                      <ChevronUp className="h-6 w-6 text-primary" />
                    ) : (
                      <ChevronDown className="h-6 w-6 text-primary" />
                    )}
                  </motion.div>
                </div>
              </div>
              
              <motion.div
                className="border-t border-border/50"
                initial={{ height: 0, opacity: 0 }}
                animate={{ 
                  height: expandedJob === job.id ? 'auto' : 0,
                  opacity: expandedJob === job.id ? 1 : 0
                }}
                transition={{ duration: 0.3 }}
                style={{ overflow: 'hidden' }}
              >
                <div className="p-6">
                  <p className="mb-4">{job.description}</p>
                  
                  <div className="mb-4">
                    <h4 className="font-semibold mb-2">Responsibilities:</h4>
                    <ul className="list-disc pl-5 space-y-1">
                      {job.responsibilities.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="mb-6">
                    <h4 className="font-semibold mb-2">Requirements:</h4>
                    <ul className="list-disc pl-5 space-y-1">
                      {job.requirements.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <AnimatedButton 
                    href={`/careers/${job.id}`}
                    icon={<ArrowRight />}
                  >
                    Apply Now
                  </AnimatedButton>
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </ScrollReveal>

      {/* Application Process */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-4">
                Our <GradientText>Application Process</GradientText>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Here's what to expect when you apply to join our team.
              </p>
            </div>
            
            <div className="grid md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">1</div>
                <h3 className="font-semibold mb-2">Application</h3>
                <p className="text-sm text-muted-foreground">Submit your resume and answer a few questions</p>
              </div>
              
              <div className="text-center">
                <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">2</div>
                <h3 className="font-semibold mb-2">Initial Interview</h3>
                <p className="text-sm text-muted-foreground">Chat with our recruiting team</p>
              </div>
              
              <div className="text-center">
                <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">3</div>
                <h3 className="font-semibold mb-2">Team Interview</h3>
                <p className="text-sm text-muted-foreground">Meet with potential teammates and managers</p>
              </div>
              
              <div className="text-center">
                <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">4</div>
                <h3 className="font-semibold mb-2">Offer</h3>
                <p className="text-sm text-muted-foreground">Receive and review your offer</p>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
