'use client';

import React from 'react';
import { PageLayout } from '@/components/page-layout';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Mail, Shield } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <PageLayout 
      title="Privacy Policy" 
      subtitle="Last updated: January 15, 2024"
      showParticles={false}
    >
      <ScrollReveal>
        <div className="max-w-4xl mx-auto bg-card border border-border rounded-xl p-8 mb-16">
          <div className="prose prose-invert max-w-none">
            <h2>1. Introduction</h2>
            <p>
              At ClientComm ("we," "our," or "us"), we respect your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website, mobile applications, and services (collectively, the "Service").
            </p>
            <p>
              Please read this Privacy Policy carefully. By using the Service, you agree to the collection and use of information in accordance with this policy.
            </p>
            
            <h2>2. Information We Collect</h2>
            <h3>2.1 Personal Information</h3>
            <p>
              We may collect personal information that you provide directly to us, such as:
            </p>
            <ul>
              <li>Contact information (name, email address, phone number, postal address)</li>
              <li>Account credentials (username, password)</li>
              <li>Payment information (credit card details, billing address)</li>
              <li>Profile information (profile picture, job title, company name)</li>
              <li>Communications you send to us</li>
            </ul>
            
            <h3>2.2 Client Information</h3>
            <p>
              When you use our Service to communicate with your clients, we collect information about your clients, such as:
            </p>
            <ul>
              <li>Contact information (name, email address, phone number)</li>
              <li>Communication history (messages, call logs)</li>
              <li>Appointment details</li>
              <li>Notes and tags you create about your clients</li>
            </ul>
            
            <h3>2.3 Usage Information</h3>
            <p>
              We automatically collect certain information about your use of the Service, such as:
            </p>
            <ul>
              <li>Log data (IP address, browser type, pages visited, time spent on pages)</li>
              <li>Device information (device type, operating system, unique device identifiers)</li>
              <li>Location information (general location based on IP address)</li>
              <li>Usage patterns (features used, frequency of use)</li>
            </ul>
            
            <h2>3. How We Use Your Information</h2>
            <p>
              We use the information we collect for various purposes, including:
            </p>
            <ul>
              <li>Providing, maintaining, and improving the Service</li>
              <li>Processing transactions and managing your account</li>
              <li>Sending you technical notices, updates, and administrative messages</li>
              <li>Responding to your comments, questions, and requests</li>
              <li>Providing customer service and support</li>
              <li>Sending you marketing communications about our products and services</li>
              <li>Monitoring and analyzing trends, usage, and activities in connection with the Service</li>
              <li>Detecting, preventing, and addressing technical issues, fraud, and illegal activities</li>
              <li>Personalizing and improving your experience with the Service</li>
            </ul>
            
            <h2>4. How We Share Your Information</h2>
            <p>
              We may share your information in the following circumstances:
            </p>
            <ul>
              <li><strong>Service Providers:</strong> We may share your information with third-party vendors, consultants, and other service providers who need access to such information to carry out work on our behalf.</li>
              <li><strong>Twilio Integration:</strong> When you use our Twilio integration, we share necessary information with Twilio to facilitate SMS messaging. Twilio's use of your information is subject to their privacy policy.</li>
              <li><strong>Business Transfers:</strong> If we are involved in a merger, acquisition, financing, or sale of all or a portion of our assets, your information may be transferred as part of that transaction.</li>
              <li><strong>Legal Requirements:</strong> We may disclose your information if required to do so by law or in response to valid requests by public authorities.</li>
              <li><strong>With Your Consent:</strong> We may share your information with third parties when we have your consent to do so.</li>
            </ul>
            
            <h2>5. Data Security</h2>
            <p>
              We implement appropriate technical and organizational measures to protect your information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.
            </p>
            
            <h2>6. Data Retention</h2>
            <p>
              We retain your information for as long as your account is active or as needed to provide you with the Service. We may also retain and use your information as necessary to comply with our legal obligations, resolve disputes, and enforce our agreements.
            </p>
            
            <h2>7. Your Rights and Choices</h2>
            <h3>7.1 Account Information</h3>
            <p>
              You can update, correct, or delete your account information at any time by logging into your account settings. If you cannot access your account, please contact us at privacy@clientcomm.ai.
            </p>
            
            <h3>7.2 Marketing Communications</h3>
            <p>
              You can opt out of receiving marketing communications from us by following the unsubscribe instructions included in our emails or by contacting us.
            </p>
            
            <h3>7.3 Cookies</h3>
            <p>
              Most web browsers are set to accept cookies by default. You can usually set your browser to remove or reject cookies. Please note that removing or rejecting cookies could affect the availability and functionality of the Service.
            </p>
            
            <h3>7.4 Do Not Track</h3>
            <p>
              Some browsers offer a "Do Not Track" feature that signals to websites that you do not want to have your online activities tracked. We currently do not respond to "Do Not Track" signals.
            </p>
            
            <h2>8. Children's Privacy</h2>
            <p>
              The Service is not intended for children under the age of 18. We do not knowingly collect personal information from children under 18. If you are a parent or guardian and believe that your child has provided us with personal information, please contact us.
            </p>
            
            <h2>9. International Data Transfers</h2>
            <p>
              We may transfer your information to countries other than the country in which you are located. These countries may have data protection laws that are different from those of your country. We take appropriate measures to ensure that your information remains protected in accordance with this Privacy Policy.
            </p>
            
            <h2>10. Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date at the top. You are advised to review this Privacy Policy periodically for any changes.
            </p>
            
            <h2>11. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy, please contact us at privacy@clientcomm.ai.
            </p>
          </div>
        </div>
        
        <div className="text-center mb-16">
          <AnimatedButton 
            href="mailto:privacy@clientcomm.ai" 
            variant="outline"
            icon={<Mail className="h-4 w-4" />}
          >
            Contact Privacy Team
          </AnimatedButton>
        </div>
        
        <div className="bg-secondary/20 rounded-xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="bg-primary/10 text-primary rounded-full p-4 flex-shrink-0">
                <Shield className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  <GradientText>Your Data Security is Our Priority</GradientText>
                </h2>
                <p className="text-lg text-muted-foreground mb-0">
                  ClientComm employs industry-standard security measures to protect your data. We use encryption, secure data storage, and regular security audits to ensure your information remains safe and private.
                </p>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </PageLayout>
  );
}
