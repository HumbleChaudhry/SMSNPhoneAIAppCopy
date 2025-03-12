// Create CompanyKnowledge type definition that matches your app's definition
export interface CompanyKnowledge {
  about: string;
  services: string[];
  policies: string;
  faqs: Array<{
    question: string;
    answer: string;
  }>;
  tone?: 'professional' | 'friendly' | 'casual';
  customInstructions?: string;
} 