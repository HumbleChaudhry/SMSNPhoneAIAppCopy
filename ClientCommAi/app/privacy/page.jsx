'use client';

import React from 'react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>

          <div className="prose prose-lg max-w-none">
            <p className="lead text-xl mb-8">Last updated: April 23, 2025</p>

            <div className="mb-12">
              <p className="text-lg mb-8">At ClientComm, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our client communication platform.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Information We Collect</h2>

              <p className="mb-4">We collect information that you provide directly to us when you:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Create an account</li>
                <li>Use our services</li>
                <li>Contact our customer support</li>
                <li>Participate in surveys or promotions</li>
                <li>Communicate with clients through our platform</li>
              </ul>

              <p className="mb-4">This information may include:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Contact information (name, email address, phone number)</li>
                <li>Billing information (credit card details, billing address)</li>
                <li>Account credentials</li>
                <li>Client data that you input into our system</li>
                <li>Communication history with your clients</li>
                <li>Calendar data for scheduling features</li>
              </ul>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">How We Use Your Information</h2>

              <p className="mb-4">We use the information we collect to:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Provide, maintain, and improve our services</li>
                <li>Process transactions and send related information</li>
                <li>Send administrative messages about your account or our services</li>
                <li>Respond to your comments, questions, and requests</li>
                <li>Provide customer service</li>
                <li>Send technical notices, updates, security alerts, and support messages</li>
                <li>Monitor and analyze trends, usage, and activities in connection with our services</li>
                <li>Detect, investigate, and prevent fraudulent transactions and other illegal activities</li>
                <li>Personalize and improve the services</li>
              </ul>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Sharing of Information</h2>

              <p className="mb-4">We may share your information with:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Service providers who perform services on our behalf (such as payment processing, data storage, and customer service)</li>
                <li>Business partners with whom we jointly offer products or services</li>
                <li>Third parties as required by law or to protect our rights</li>
                <li>In connection with, or during negotiations of, any merger, sale of company assets, financing, or acquisition of all or a portion of our business</li>
              </ul>

              <p className="mb-6">We do not sell your personal information to third parties for their direct marketing purposes.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Twilio Integration</h2>

              <p className="mb-6">Our service uses Twilio to send and receive SMS messages. When you use our SMS features, your phone number and message content are processed through Twilio's services. Please review Twilio's Privacy Policy at <a href="https://www.twilio.com/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://www.twilio.com/legal/privacy</a> for information on how they handle your data.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Data Security</h2>

              <p className="mb-6">We implement appropriate technical and organizational measures to protect the security of your personal information. However, please be aware that no method of transmission over the Internet or method of electronic storage is 100% secure.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Your Rights and Choices</h2>

              <p className="mb-6">You may access, update, or delete your account information at any time by logging into your account settings. You may also contact us directly to request access to, correction of, or deletion of personal information that you have provided to us.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Children's Privacy</h2>

              <p className="mb-6">Our services are not directed to children under 16, and we do not knowingly collect personal information from children under 16. If we learn that we have collected personal information from a child under 16, we will delete that information as quickly as possible.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Changes to This Privacy Policy</h2>

              <p className="mb-6">We may update this Privacy Policy from time to time. If we make material changes, we will notify you by email or through a notice on our website prior to the change becoming effective.</p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-border">Contact Us</h2>

              <p className="mb-4">If you have any questions about this Privacy Policy, please contact us at:</p>
              <p className="mb-2"><strong>Email:</strong> info@clientcomm.app</p>
              <p className="mb-6"><strong>Address:</strong> 40 Hopewell Way NE #10, Calgary, AB T3J 5H7</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
