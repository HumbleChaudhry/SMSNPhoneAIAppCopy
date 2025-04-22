import { safeCreateCompany } from './company.service';

/**
 * Test function to create a company and log the result
 */
const testCompanyCreation = async () => {
  try {
    console.log('Starting company creation test...');
    
    const newCompany = await safeCreateCompany({
      name: 'Test Company',
      status: 'active',
      metrics: { clientCount: 0, messageCount: 0, generatorCount: 0 },
      settings: { theme: 'light' },
      phone: '+15555555555',
      address: '123 Test St, Test City, TS 12345',
      business_hours: '9am-5pm M-F'
    });
    
    console.log('Company created successfully:', newCompany);
    return newCompany;
  } catch (error) {
    console.error('Test failed - Error creating company:', error);
    throw error;
  }
};

export { testCompanyCreation };

// Uncomment to run the test directly if needed
// testCompanyCreation().catch(console.error); 