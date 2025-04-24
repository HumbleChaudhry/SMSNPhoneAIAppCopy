'use client';

import React, { useState } from 'react';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, Search, ChevronDown, ChevronUp, Mail } from 'lucide-react';

export default function SecurityAdvisoriesPage() {
  const [expandedAdvisory, setExpandedAdvisory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const toggleAdvisory = (id: string) => {
    if (expandedAdvisory === id) {
      setExpandedAdvisory(null);
    } else {
      setExpandedAdvisory(id);
    }
  };

  const securityPrinciples = [
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'End-to-End Encryption',
      description: 'All messages and data are encrypted in transit and at rest.'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'Regular Security Audits',
      description: 'We conduct regular security audits and penetration testing.'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'Responsible Disclosure',
      description: 'We promptly disclose and address security vulnerabilities.'
    }
  ];

  const advisories = [
    {
      id: 'CVE-2023-001',
      date: 'November 15, 2023',
      title: 'Authentication Token Validation Issue',
      severity: 'High',
      affectedVersions: 'Web App v2.1.0-2.1.5, iOS v2.0.3, Android v2.0.2',
      fixedVersions: 'Web App v2.1.6, iOS v2.0.4, Android v2.0.3',
      description: 'A vulnerability was discovered in the authentication token validation process that could potentially allow an attacker to bypass authentication under specific circumstances.',
      impact: 'An attacker with knowledge of the vulnerability could potentially access user accounts without proper authentication.',
      mitigation: 'All users should update to the latest version of the application. The issue has been fixed in Web App v2.1.6, iOS v2.0.4, and Android v2.0.3.',
      details: 'The vulnerability was caused by improper validation of JWT tokens in certain edge cases. The fix implements additional validation checks and improves the token verification process.'
    },
    {
      id: 'CVE-2023-002',
      date: 'September 28, 2023',
      title: 'Cross-Site Scripting (XSS) in Message Display',
      severity: 'Medium',
      affectedVersions: 'Web App v2.0.0-2.0.8',
      fixedVersions: 'Web App v2.0.9',
      description: 'A cross-site scripting vulnerability was discovered in the message display component of the web application.',
      impact: 'An attacker could potentially inject malicious scripts into messages, which would be executed when viewed by other users.',
      mitigation: 'Update to Web App v2.0.9 or later. The issue has been fixed by implementing proper input sanitization and output encoding.',
      details: 'The vulnerability was present in the message rendering component where user input was not properly sanitized before being displayed in the DOM. The fix implements proper HTML sanitization and ensures all user-generated content is safely rendered.'
    },
    {
      id: 'CVE-2023-003',
      date: 'July 12, 2023',
      title: 'Information Disclosure in API Responses',
      severity: 'Low',
      affectedVersions: 'Web App v1.9.5-2.0.2, iOS v1.9.0-1.9.5, Android v1.9.0-1.9.5',
      fixedVersions: 'Web App v2.0.3, iOS v1.9.6, Android v1.9.6',
      description: 'An information disclosure vulnerability was discovered in certain API responses that could potentially expose sensitive metadata.',
      impact: 'The vulnerability could potentially expose internal system information that might aid attackers in fingerprinting the system.',
      mitigation: 'Update to the latest version of the application. The issue has been fixed in Web App v2.0.3, iOS v1.9.6, and Android v1.9.6.',
      details: 'The vulnerability was caused by including unnecessary debug information in API responses. The fix removes this information from production environments and implements proper filtering of response data.'
    },
    {
      id: 'CVE-2022-001',
      date: 'December 5, 2022',
      title: 'Insecure Direct Object Reference in File Access',
      severity: 'Critical',
      affectedVersions: 'Web App v1.8.0-1.9.0',
      fixedVersions: 'Web App v1.9.1',
      description: 'A critical vulnerability was discovered in the file access mechanism that could allow unauthorized access to files.',
      impact: 'An attacker could potentially access files belonging to other users by manipulating file identifiers in requests.',
      mitigation: 'Update to Web App v1.9.1 or later immediately. The issue has been fixed by implementing proper authorization checks for all file access requests.',
      details: 'The vulnerability was caused by insufficient authorization checks when accessing files through the API. The fix implements proper access control checks and validates user permissions before allowing access to files.'
    }
  ];

  const filteredAdvisories = advisories.filter(advisory => 
    advisory.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    advisory.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    advisory.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return 'bg-red-500/20 text-red-500';
      case 'high':
        return 'bg-orange-500/20 text-orange-500';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-500';
      case 'low':
        return 'bg-blue-500/20 text-blue-500';
      default:
        return 'bg-gray-500/20 text-gray-500';
    }
  };

  return (
    <PageLayout 
      title="Security Advisories" 
      subtitle="Stay informed about security vulnerabilities and updates for ClientComm products."
    >
      {/* Security Principles */}
      <ScrollReveal className="mb-24">
        <div className="text-center mb-12">
          <ShimmerText className="text-3xl font-bold mb-4">Our Security Principles</ShimmerText>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            At ClientComm, security is our top priority. We follow these core principles to keep your data safe.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {securityPrinciples.map((principle, index) => (
            <ScrollReveal key={principle.title} delay={index * 0.1}>
              <div className="bg-card border border-border rounded-xl p-6 h-full">
                <div className="mb-4 p-3 rounded-lg w-fit bg-primary/10">
                  {principle.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{principle.title}</h3>
                <p className="text-muted-foreground">{principle.description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </ScrollReveal>

      {/* Search and Advisories */}
      <ScrollReveal className="mb-24">
        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
            <input
              type="text"
              placeholder="Search security advisories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>
        
        <div className="space-y-6">
          {filteredAdvisories.length > 0 ? (
            filteredAdvisories.map((advisory) => (
              <motion.div 
                key={advisory.id}
                className="bg-card border border-border rounded-xl overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
              >
                <div 
                  className="p-6 cursor-pointer"
                  onClick={() => toggleAdvisory(advisory.id)}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <AlertTriangle className="h-5 w-5 text-primary" />
                        <span className="text-sm text-muted-foreground">{advisory.id}</span>
                        <span className="text-sm text-muted-foreground">•</span>
                        <span className="text-sm text-muted-foreground">{advisory.date}</span>
                      </div>
                      <h3 className="text-xl font-semibold">{advisory.title}</h3>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSeverityColor(advisory.severity)}`}>
                        {advisory.severity}
                      </span>
                      <motion.div
                        animate={{ rotate: expandedAdvisory === advisory.id ? 180 : 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {expandedAdvisory === advisory.id ? (
                          <ChevronUp className="h-6 w-6 text-primary" />
                        ) : (
                          <ChevronDown className="h-6 w-6 text-primary" />
                        )}
                      </motion.div>
                    </div>
                  </div>
                </div>
                
                <motion.div
                  className="border-t border-border/50"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ 
                    height: expandedAdvisory === advisory.id ? 'auto' : 0,
                    opacity: expandedAdvisory === advisory.id ? 1 : 0
                  }}
                  transition={{ duration: 0.3 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="p-6 space-y-4">
                    <div>
                      <h4 className="font-semibold mb-1">Affected Versions</h4>
                      <p className="text-muted-foreground">{advisory.affectedVersions}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-1">Fixed Versions</h4>
                      <p className="text-muted-foreground">{advisory.fixedVersions}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-1">Description</h4>
                      <p className="text-muted-foreground">{advisory.description}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-1">Impact</h4>
                      <p className="text-muted-foreground">{advisory.impact}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-1">Mitigation</h4>
                      <p className="text-muted-foreground">{advisory.mitigation}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-1">Technical Details</h4>
                      <p className="text-muted-foreground">{advisory.details}</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-12 bg-card border border-border rounded-xl">
              <p className="text-xl text-muted-foreground">No security advisories found matching your search.</p>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Reporting Section */}
      <ScrollReveal>
        <div className="bg-secondary/20 rounded-xl p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">
                <GradientText>Report a Vulnerability</GradientText>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                We take security seriously and appreciate the security community's efforts in helping us maintain a secure platform.
              </p>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8 max-w-3xl mx-auto">
              <h3 className="text-2xl font-semibold mb-4">Responsible Disclosure Policy</h3>
              <p className="text-muted-foreground mb-6">
                If you believe you've found a security vulnerability in any ClientComm-owned repository, service, or product, please report it to us through our coordinated disclosure process.
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 text-primary rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">1</div>
                  <p className="text-muted-foreground">Email your findings to <span className="text-primary">security@clientcomm.ai</span></p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 text-primary rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">2</div>
                  <p className="text-muted-foreground">Include detailed information about the vulnerability and steps to reproduce it</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 text-primary rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">3</div>
                  <p className="text-muted-foreground">Allow us reasonable time to address the issue before public disclosure</p>
                </div>
              </div>
              
              <div className="flex justify-center">
                <AnimatedButton 
                  href="mailto:security@clientcomm.ai" 
                  variant="glow"
                  icon={<Mail className="h-4 w-4" />}
                >
                  Report a Vulnerability
                </AnimatedButton>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
