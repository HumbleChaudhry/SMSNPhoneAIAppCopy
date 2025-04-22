import { getAvailableTwilioNumbers, purchaseTwilioNumber } from './services/twilio.service';
import { supabase } from '../lib/supabase';

// Test function to verify Twilio API integration
const testTwilioApi = async () => {
  try {
    // First, authenticate the user if not already authenticated
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.error('Test requires an authenticated user');
      return;
    }

    // Get the first company the user is a member of
    const { data: membership, error: membershipError } = await supabase
      .from('company_members')
      .select('company_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (membershipError || !membership) {
      console.error('User is not a member of any company:', membershipError);
      return;
    }

    const companyId = membership.company_id;
    console.log(`Using company ID: ${companyId}`);

    // Step 1: Check if the API endpoint for available numbers works
    console.log('\n1. Testing getAvailableTwilioNumbers API...');
    const availableResult = await getAvailableTwilioNumbers(companyId, '415');
    
    if (availableResult.success) {
      if (availableResult.existingNumber) {
        console.log(`Company already has a phone number: ${availableResult.existingNumber}`);
      } else if (availableResult.availableNumbers && availableResult.availableNumbers.length > 0) {
        console.log(`Found ${availableResult.availableNumbers.length} available numbers:`);
        availableResult.availableNumbers.forEach((num, i) => {
          console.log(`  ${i+1}. ${num.friendlyName} - ${num.region || 'Unknown region'}`);
        });

        // If we have numbers, test purchasing the first one
        if (availableResult.availableNumbers.length > 0) {
          const numberToPurchase = availableResult.availableNumbers[0].phoneNumber;
          
          // Step 2: Test purchasing a number
          console.log(`\n2. Testing purchasing number: ${numberToPurchase}...`);
          const purchaseResult = await purchaseTwilioNumber(
            companyId, 
            '415', 
            '1',
            numberToPurchase
          );
          
          if (purchaseResult.success) {
            console.log(`Successfully purchased number: ${purchaseResult.phoneNumber}`);
          } else {
            console.error('Failed to purchase number:', purchaseResult.error);
          }
        }
      } else {
        console.log('No available numbers found with area code 415');
      }
    } else {
      console.error('API call failed:', availableResult.error);
    }
  } catch (error) {
    console.error('Error during Twilio API test:', error);
  }
};

// Run the test
testTwilioApi().catch(console.error); 