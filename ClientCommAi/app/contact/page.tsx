'use client';

import React, { useState } from 'react';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { motion } from 'framer-motion';
import { Send, Mail, MessageSquare, Phone, MapPin, CheckCircle } from 'lucide-react';

export default function ContactPage() {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormState({
        name: '',
        email: '',
        subject: '',
        message: '',
      });
      
      // Reset success message after 5 seconds
      setTimeout(() => {
        setIsSubmitted(false);
      }, 5000);
    }, 1500);
  };

  const contactMethods = [
    {
      icon: <Mail className="h-8 w-8 text-primary" />,
      title: 'Email Us',
      description: 'Get a response within 24 hours',
      contact: 'support@clientcomm.ai',
      link: 'mailto:support@clientcomm.ai'
    },
    {
      icon: <MessageSquare className="h-8 w-8 text-primary" />,
      title: 'Live Chat',
      description: 'Available Monday-Friday, 9am-5pm EST',
      contact: 'Start a conversation',
      link: '#chat'
    },
    {
      icon: <Phone className="h-8 w-8 text-primary" />,
      title: 'Call Us',
      description: 'For urgent matters',
      contact: '+1 (555) 123-4567',
      link: 'tel:+15551234567'
    }
  ];

  const offices = [
    {
      city: 'New York',
      address: '123 Broadway, Suite 456, New York, NY 10001',
      hours: 'Monday-Friday: 9am-5pm EST'
    },
    {
      city: 'San Francisco',
      address: '789 Market Street, Floor 12, San Francisco, CA 94103',
      hours: 'Monday-Friday: 9am-5pm PST'
    }
  ];

  const subjects = [
    'General Inquiry',
    'Technical Support',
    'Billing Question',
    'Feature Request',
    'Partnership Opportunity',
    'Other'
  ];

  return (
    <PageLayout 
      title="Contact Us" 
      subtitle="Have questions or need help? We're here for you. Reach out to our team through any of these channels."
    >
      {/* Contact Methods */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-3 gap-8">
          {contactMethods.map((method, index) => (
            <ScrollReveal key={method.title} delay={index * 0.1}>
              <motion.div 
                className="bg-card border border-border rounded-xl p-6 h-full"
                whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <div className="mb-4 p-3 rounded-lg w-fit bg-primary/10">
                  {method.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{method.title}</h3>
                <p className="text-muted-foreground mb-4">{method.description}</p>
                <a 
                  href={method.link} 
                  className="text-primary hover:underline font-medium inline-flex items-center gap-1 group"
                >
                  {method.contact}
                  <motion.span
                    initial={{ x: 0 }}
                    animate={{ x: [0, 5, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5, repeatDelay: 1 }}
                  >
                    →
                  </motion.span>
                </a>
              </motion.div>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Contact Form */}
      <ScrollReveal className="mb-24">
        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <ShimmerText className="text-3xl font-bold mb-6">Send Us a Message</ShimmerText>
            <p className="text-muted-foreground mb-8">
              Fill out the form below and we'll get back to you as soon as possible. We typically respond within 24 hours during business days.
            </p>
            
            <div className="space-y-6">
              {offices.map((office) => (
                <div key={office.city} className="flex items-start gap-4">
                  <MapPin className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-1">{office.city} Office</h3>
                    <p className="text-muted-foreground">{office.address}</p>
                    <p className="text-sm text-muted-foreground mt-1">{office.hours}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-card border border-border rounded-xl p-8">
            {isSubmitted ? (
              <motion.div 
                className="flex flex-col items-center justify-center h-full text-center py-12"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="bg-green-500/10 rounded-full p-4 mb-6">
                  <CheckCircle className="h-12 w-12 text-green-500" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Message Sent!</h3>
                <p className="text-muted-foreground max-w-md">
                  Thank you for reaching out. We've received your message and will get back to you shortly.
                </p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">
                      Your Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formState.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formState.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
                
                <div>
                  <label htmlFor="subject" className="block text-sm font-medium mb-2">
                    Subject
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    value={formState.subject}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="" disabled>Select a subject</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label htmlFor="message" className="block text-sm font-medium mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formState.message}
                    onChange={handleChange}
                    required
                    rows={5}
                    className="w-full px-4 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                
                <div>
                  <AnimatedButton 
                    type="submit"
                    variant="glow"
                    icon={<Send className="h-4 w-4" />}
                    className="w-full justify-center"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </AnimatedButton>
                </div>
              </form>
            )}
          </div>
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
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Find quick answers to common questions.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              <div>
                <h3 className="text-xl font-semibold mb-2">What are your support hours?</h3>
                <p className="text-muted-foreground">Our support team is available Monday through Friday, 9am to 5pm Eastern Time. We respond to emails 24/7, but responses outside business hours may be delayed.</p>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold mb-2">How quickly will I get a response?</h3>
                <p className="text-muted-foreground">We aim to respond to all inquiries within 24 hours during business days. For urgent matters, please use our phone support.</p>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold mb-2">Do you offer technical support?</h3>
                <p className="text-muted-foreground">Yes, our technical support team is available to help with any issues you may encounter while using ClientComm.</p>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold mb-2">Can I schedule a demo?</h3>
                <p className="text-muted-foreground">Absolutely! Select "Partnership Opportunity" in the contact form subject line, and we'll arrange a personalized demo for you.</p>
              </div>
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
      </ScrollReveal>
    </PageLayout>
  );
}
