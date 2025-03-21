export type CompanyMetrics = {
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  successRate: number;
};

export interface ServiceArea {
  name: string;
}

export interface FAQ {
  question: string;
  answer: string;
}

export interface CompanyKnowledge {
  about: string;
  services: string[];
  faqs: FAQ[];
  policies: string;
  customInstructions?: string;
  tone: 'professional' | 'friendly' | 'casual';
  handoff?: {
    triggerPhrases: string[];
    response: string;
  };
  relevantChunks?: any[];
}

export interface KnowledgeChunk {
  text: string;
  type: 'basic_info' | 'hours' | 'service_areas' | 'faq';
}

export interface Company {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  business_hours?: string;
  service_areas?: string[];
  status: 'active' | 'archived';
  metrics?: CompanyMetrics;
  knowledge?: CompanyKnowledge;
  twilio_phone_number?: string;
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