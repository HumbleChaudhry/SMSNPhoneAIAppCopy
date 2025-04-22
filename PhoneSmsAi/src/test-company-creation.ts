import { testCompanyCreation } from './services/test-company';

console.log('Starting company creation test...');

testCompanyCreation()
  .then(company => {
    console.log('Test completed successfully with company:', company);
    process.exit(0);
  })
  .catch(error => {
    console.error('Test failed with error:', error);
    process.exit(1);
  }); 