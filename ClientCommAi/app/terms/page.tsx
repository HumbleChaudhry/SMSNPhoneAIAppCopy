'use client';

import React from 'react';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Mail } from 'lucide-react';

export default function TermsPage() {
  return (
    <PageLayout 
      title="Terms of Service" 
      subtitle="Last updated: January 15, 2024"
      showParticles={false}
    >
      <ScrollReveal>
        <div className="max-w-4xl mx-auto bg-card border border-border rounded-xl p-8 mb-16">
          <div className="prose prose-invert max-w-none">
            <h2>1. Introduction</h2>
            <p>
              Welcome to ClientComm ("we," "our," or "us"). These Terms of Service ("Terms") govern your access to and use of the ClientComm website, mobile applications, and services (collectively, the "Service").
            </p>
            <p>
              By accessing or using the Service, you agree to be bound by these Terms. If you do not agree to these Terms, you may not access or use the Service.
            </p>
            
            <h2>2. Eligibility</h2>
            <p>
              You must be at least 18 years old to use the Service. By using the Service, you represent and warrant that you are at least 18 years old and have the legal capacity to enter into these Terms.
            </p>
            
            <h2>3. Account Registration</h2>
            <p>
              To use certain features of the Service, you may need to register for an account. You agree to provide accurate, current, and complete information during the registration process and to update such information to keep it accurate, current, and complete.
            </p>
            <p>
              You are responsible for safeguarding your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.
            </p>
            
            <h2>4. Use of the Service</h2>
            <p>
              You agree to use the Service only for lawful purposes and in accordance with these Terms. You agree not to:
            </p>
            <ul>
              <li>Use the Service in any way that violates any applicable law or regulation</li>
              <li>Use the Service to transmit any material that is defamatory, obscene, or otherwise objectionable</li>
              <li>Use the Service to send unsolicited communications or advertisements</li>
              <li>Use the Service to impersonate any person or entity</li>
              <li>Interfere with or disrupt the Service or servers or networks connected to the Service</li>
              <li>Attempt to gain unauthorized access to any part of the Service</li>
            </ul>
            
            <h2>5. Twilio Integration</h2>
            <p>
              The Service integrates with Twilio to provide SMS messaging capabilities. By using the Twilio integration, you agree to comply with Twilio's Terms of Service and Acceptable Use Policy, which can be found at <a href="https://www.twilio.com/legal/tos" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://www.twilio.com/legal/tos</a>.
            </p>
            <p>
              You are responsible for ensuring that your use of the Twilio integration complies with all applicable laws and regulations, including those related to SMS messaging and telemarketing.
            </p>
            
            <h2>6. Intellectual Property</h2>
            <p>
              The Service and its original content, features, and functionality are owned by ClientComm and are protected by international copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws.
            </p>
            <p>
              You may not copy, modify, create derivative works of, publicly display, publicly perform, republish, or transmit any of the material on the Service without our prior written consent.
            </p>
            
            <h2>7. User Content</h2>
            <p>
              You retain all rights to any content you submit, post, or display on or through the Service ("User Content"). By submitting, posting, or displaying User Content on or through the Service, you grant us a worldwide, non-exclusive, royalty-free license to use, reproduce, modify, adapt, publish, translate, create derivative works from, distribute, and display such User Content in connection with providing the Service.
            </p>
            <p>
              You represent and warrant that you own or have the necessary rights to all User Content you submit and that such User Content does not violate any third party's intellectual property rights or other rights.
            </p>
            
            <h2>8. Privacy</h2>
            <p>
              Our Privacy Policy, available at <a href="/privacy" className="text-primary hover:underline">/privacy</a>, describes how we collect, use, and share information about you when you use the Service. By using the Service, you agree to the collection, use, and sharing of your information as described in the Privacy Policy.
            </p>
            
            <h2>9. Subscription and Billing</h2>
            <p>
              Some features of the Service require a subscription. By subscribing to the Service, you agree to pay the subscription fees as described on the Service. Subscription fees are non-refundable except as required by law or as expressly stated in these Terms.
            </p>
            <p>
              We may change the subscription fees at any time, but any changes will not apply to your current subscription period. We will provide you with notice of any fee changes before they take effect.
            </p>
            
            <h2>10. Termination</h2>
            <p>
              We may terminate or suspend your account and access to the Service at any time, without prior notice or liability, for any reason, including if you breach these Terms.
            </p>
            <p>
              You may terminate your account at any time by contacting us at support@clientcomm.ai. Upon termination, your right to use the Service will immediately cease.
            </p>
            
            <h2>11. Disclaimer of Warranties</h2>
            <p>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
            </p>
            <p>
              WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED OR ERROR-FREE, THAT DEFECTS WILL BE CORRECTED, OR THAT THE SERVICE OR THE SERVERS THAT MAKE IT AVAILABLE ARE FREE OF VIRUSES OR OTHER HARMFUL COMPONENTS.
            </p>
            
            <h2>12. Limitation of Liability</h2>
            <p>
              IN NO EVENT WILL WE, OUR AFFILIATES, OR THEIR LICENSORS, SERVICE PROVIDERS, EMPLOYEES, AGENTS, OFFICERS, OR DIRECTORS BE LIABLE FOR DAMAGES OF ANY KIND, UNDER ANY LEGAL THEORY, ARISING OUT OF OR IN CONNECTION WITH YOUR USE OF THE SERVICE, INCLUDING ANY DIRECT, INDIRECT, SPECIAL, INCIDENTAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES.
            </p>
            
            <h2>13. Indemnification</h2>
            <p>
              You agree to indemnify, defend, and hold harmless ClientComm and its officers, directors, employees, agents, and affiliates from and against any claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees (including reasonable attorneys' fees) arising out of or relating to your violation of these Terms or your use of the Service.
            </p>
            
            <h2>14. Governing Law</h2>
            <p>
              These Terms and your use of the Service will be governed by and construed in accordance with the laws of the State of California, without giving effect to any choice or conflict of law provision or rule.
            </p>
            
            <h2>15. Changes to Terms</h2>
            <p>
              We may revise these Terms at any time by posting the revised Terms on the Service. Your continued use of the Service after the posting of revised Terms means that you accept and agree to the revised Terms.
            </p>
            
            <h2>16. Contact Us</h2>
            <p>
              If you have any questions about these Terms, please contact us at legal@clientcomm.ai.
            </p>
          </div>
        </div>
        
        <div className="text-center mb-16">
          <AnimatedButton 
            href="mailto:legal@clientcomm.ai" 
            variant="outline"
            icon={<Mail className="h-4 w-4" />}
          >
            Contact Legal Team
          </AnimatedButton>
        </div>
        
        <div className="bg-secondary/20 rounded-xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10 text-center">
            <h2 className="text-2xl font-bold mb-4">
              <GradientText>Have Questions About Our Terms?</GradientText>
            </h2>
            <p className="text-lg text-muted-foreground mb-0 max-w-2xl mx-auto">
              Our legal team is happy to clarify any points in our Terms of Service. Contact us at <a href="mailto:legal@clientcomm.ai" className="text-primary hover:underline">legal@clientcomm.ai</a>.
            </p>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
