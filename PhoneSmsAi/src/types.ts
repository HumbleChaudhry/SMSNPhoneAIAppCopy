export type CompanyMetrics = {
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  successRate: number;
};

export interface CompanyKnowledge {
  about: string;
  services: string[];
  faqs: Array<{
    question: string;
    answer: string;
  }>;
  policies: string;
  customInstructions?: string;
  tone?: 'professional' | 'friendly' | 'casual';
  handoff?: {
    triggerPhrases: string[];
    response: string;
  };
}

export interface Company {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  business_hours?: string;
  service_areas?: string[];
  status: 'active' | 'inactive';
  metrics?: CompanyMetrics;
  knowledge?: CompanyKnowledge;
}

export interface UpdateCompanyData {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  business_hours?: string;
  service_area?: string;
  knowledge?: {
    about: string;
    services: string[];
    faqs: Array<{question: string, answer: string}>;
    policies: string;
  };
} 