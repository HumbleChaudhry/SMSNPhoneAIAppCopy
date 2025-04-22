export type CompanyMetrics = {
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  successRate: number;
};

export interface Company {
  id: string;
  name: string;
  phone: string;
  address: string;
  business_hours: string;
  service_area: string;
  status: 'active' | 'inactive';
  metrics?: CompanyMetrics;
}

export interface UpdateCompanyData {
  name: string;
  phone: string;
  address: string;
  business_hours: string;
  service_area: string;
} 