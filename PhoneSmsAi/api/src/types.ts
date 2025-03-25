// Create CompanyKnowledge type definition that matches your app's definition
export interface CompanyKnowledge {
  about?: string;
  services: string[];
  tone: string;
  policies?: string;
  faqs?: Array<{
    question: string;
    answer: string;
  }>;
  customInstructions?: string;
} 