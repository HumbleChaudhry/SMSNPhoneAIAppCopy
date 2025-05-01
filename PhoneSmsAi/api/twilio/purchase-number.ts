import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';
import axios from 'axios';

// Add mapping for both dialing codes and ISO codes
const countryCodeMap: Record<string, string> = {
  "1": "US",
  "44": "GB",
  "61": "AU",
  "64": "NZ",
  "CA": "CA", // Direct mapping for ISO codes
  "US": "US",
  "GB": "GB",
  "AU": "AU",
  "NZ": "NZ",
  // Add more as needed
};

// Test connectivity function
async function testConnectivity() {
  try {
    console.log('Testing internet connectivity...');
    const response = await axios.get('https://api.twilio.com', { 
      timeout: 5000,
      validateStatus: () => true // Accept any status code
    });
    console.log(`Connectivity test result: Status ${response.status}`);
    return true;
  } catch (error) {
    console.error('Connectivity test failed:', error);
    return false;
  }
}

// Define company data interface to fix type issues
interface CompanyData {
  id?: string;
  name?: string;
  twilio_phone_number?: string;
}

// Define interface for purchased phone number
interface PurchasedPhoneNumber {
  phoneNumber: string;
  sid: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Log the request details
  console.log('Request details:', {
    method: req.method,
    body: {
      ...req.body,
      // Redact sensitive info if present
      userId: req.body.userId ? '[REDACTED]' : undefined,
    },
    headers: req.headers,
    url: req.url
  });

  // Test connectivity before making API calls
  const isConnected = await testConnectivity();
  if (!isConnected) {
    console.warn('Connectivity test failed - proceeding with caution');
  }

  try {
    const { 
      companyId, 
      userId, 
      areaCode = '415', 
      countryCode = 'US', 
      specificNumber,
      callbackUrl,
      deauthorizeUrl
    } = req.body;

    if (!companyId || !userId) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Get direct company data to have access to all fields
    const { data: directCompany, error: directCompanyError } = await supabase
      .from('companies')
      .select('id, name, twilio_phone_number')
      .eq('id', companyId)
      .maybeSingle();

    if (directCompanyError) {
      console.error('Error fetching direct company:', directCompanyError);
    } else {
      console.log('Direct company data:', directCompany);
    }

    // Use security definer function to check if company exists
    const { data: company, error: companyError } = await supabase
      .rpc('find_company_by_id', { company_id_param: companyId })
      .single();
    
    if (companyError || !company) {
      console.error('Error fetching company:', companyError);
      return res.status(404).json({ error: 'Company not found' });
    }

    // Type safety for company
    const companyWithTypeSafety = company as unknown as CompanyData;
    console.log('Found company:', { 
      id: companyWithTypeSafety.id || companyId, 
      name: companyWithTypeSafety.name || 'Unknown'
    });

    // Use directCompany for type-safety with twilio_phone_number field
    const companyData: CompanyData = directCompany || {};
    
    if (companyData.twilio_phone_number) {
      console.log(`Company already has a phone number: ${companyData.twilio_phone_number}`);
      return res.status(200).json({ 
        success: true, 
        message: 'Company already has a phone number', 
        phoneNumber: companyData.twilio_phone_number 
      });
    }

    // Ensure proper credentials are used
    const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE;
    const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE;

    // Log credential status (without exposing actual values)
    console.log(`Twilio credentials available: AccountSID=${!!accountSid}, AuthToken=${!!authToken}`);
    console.log(`Environment check: NODE_ENV=${process.env.NODE_ENV}, VERCEL_ENV=${process.env.VERCEL_ENV}`);

    if (!accountSid || !authToken) {
      console.error('Twilio credentials missing');
      return res.status(500).json({ error: 'Twilio credentials missing' });
    }

    // Initialize Twilio client
    const twilioClient = twilio(accountSid, authToken);

    // Convert dialing code to ISO country code if needed
    const isoCountryCode = countryCodeMap[countryCode] || countryCode;
    console.log(`Using ISO country code: ${isoCountryCode} for input code: ${countryCode}`);

    let phoneNumberToPurchase: string | undefined;

    // Try alternative direct API approach first if a specific number is not provided
    if (!specificNumber) {
      console.log('Trying direct API approach to find available numbers');
      try {
        // Build direct API URL to Twilio's REST API
        const twilioBaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/Local.json`;
        
        // Create search params
        const params = new URLSearchParams();
        if (areaCode) params.append('AreaCode', areaCode);
        params.append('SmsEnabled', 'true');
        params.append('Limit', '1');
        
        console.log(`Making direct API call to: ${twilioBaseUrl}`);
        
        const response = await axios.get(`${twilioBaseUrl}?${params.toString()}`, {
          auth: {
            username: accountSid,
            password: authToken
          },
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 10000  // 10 second timeout
        });
        
        console.log(`Direct API response status: ${response.status}`);
        
        if (response.data && response.data.available_phone_numbers && response.data.available_phone_numbers.length > 0) {
          phoneNumberToPurchase = response.data.available_phone_numbers[0].phone_number;
          console.log(`Found available number via direct API: ${phoneNumberToPurchase}`);
        } else {
          console.log('No numbers found via direct API, trying toll-free');
          
          // Try toll-free as fallback
          const tollFreeUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/TollFree.json`;
          const tollFreeParams = new URLSearchParams();
          tollFreeParams.append('SmsEnabled', 'true');
          tollFreeParams.append('Limit', '1');
          
          const tollFreeResponse = await axios.get(`${tollFreeUrl}?${tollFreeParams.toString()}`, {
            auth: {
              username: accountSid,
              password: authToken
            },
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 10000
          });
          
          if (tollFreeResponse.data && 
              tollFreeResponse.data.available_phone_numbers && 
              tollFreeResponse.data.available_phone_numbers.length > 0) {
            phoneNumberToPurchase = tollFreeResponse.data.available_phone_numbers[0].phone_number;
            console.log(`Found toll-free number via direct API: ${phoneNumberToPurchase}`);
          }
        }
      } catch (directApiError) {
        console.error('Direct API approach failed:', directApiError);
        console.log('Falling back to Twilio SDK approach');
      }
    }

    if (specificNumber) {
      // User has selected a specific number to purchase
      phoneNumberToPurchase = specificNumber;
      console.log(`Using specific number provided by user: ${phoneNumberToPurchase}`);
    } else if (!phoneNumberToPurchase) {
      // If direct API failed and no specific number, try SDK approach
      // Search for available phone numbers
      console.log(`Searching for a number with area code ${areaCode} in country ${isoCountryCode}`);
      
      try {
        const numberParams = { 
          areaCode: parseInt(areaCode, 10), 
          limit: 1,
          smsEnabled: true 
        };
        
        const availableNumbers = await twilioClient.availablePhoneNumbers(isoCountryCode)
          .local
          .list(numberParams);

        if (!availableNumbers || availableNumbers.length === 0) {
          // Try toll-free as fallback
          console.log('No local numbers found, trying toll-free numbers');
          const tollFreeNumbers = await twilioClient.availablePhoneNumbers(isoCountryCode)
            .tollFree
            .list({
              limit: 1,
              smsEnabled: true
            });
              
          if (!tollFreeNumbers || tollFreeNumbers.length === 0) {
            return res.status(404).json({ 
              error: 'No available phone numbers found',
              message: `No available phone numbers found in ${isoCountryCode}. Please try a different country code.`
            });
          }
              
          phoneNumberToPurchase = tollFreeNumbers[0].phoneNumber;
          console.log(`Found toll-free number: ${phoneNumberToPurchase}`);
        } else {
          phoneNumberToPurchase = availableNumbers[0].phoneNumber;
          console.log(`Found available local number: ${phoneNumberToPurchase}`);
        }
      } catch (numberSearchError) {
        console.error('Error searching for available numbers:', numberSearchError);
        
        // More detailed error logging
        if (numberSearchError instanceof Error) {
          console.error('Error name:', numberSearchError.name);
          console.error('Error message:', numberSearchError.message);
          console.error('Error stack:', numberSearchError.stack);
        }
        
        return res.status(500).json({
          error: 'Failed to find available phone numbers',
          details: numberSearchError instanceof Error ? numberSearchError.message : 'Unknown error',
          errorType: numberSearchError instanceof Error ? numberSearchError.name : 'Unknown'
        });
      }
    }

    if (!phoneNumberToPurchase) {
      return res.status(404).json({
        error: 'No available phone numbers found',
        message: 'Could not find any available phone numbers after multiple attempts'
      });
    }

    try {
      // Purchase the phone number
      console.log(`Attempting to purchase number: ${phoneNumberToPurchase}`);
      
      // Try direct API approach for purchasing
      let purchasedNumber: PurchasedPhoneNumber | undefined;
      let usedDirectApi = false;
      
      try {
        console.log('Trying direct API approach for purchasing');
        const purchaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/IncomingPhoneNumbers.json`;
        const purchaseParams = new URLSearchParams();
        purchaseParams.append('PhoneNumber', phoneNumberToPurchase);
        purchaseParams.append('SmsUrl', `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`);
        purchaseParams.append('StatusCallback', `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`);
        
        const purchaseResponse = await axios.post(purchaseUrl, purchaseParams.toString(), {
          auth: {
            username: accountSid,
            password: authToken
          },
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 15000
        });
        
        if (purchaseResponse.data && purchaseResponse.data.sid) {
          usedDirectApi = true;
          purchasedNumber = {
            phoneNumber: purchaseResponse.data.phone_number,
            sid: purchaseResponse.data.sid
          };
          console.log(`Successfully purchased number via direct API: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);
        }
      } catch (directPurchaseError) {
        console.error('Direct API purchase failed:', directPurchaseError);
        console.log('Falling back to Twilio SDK for purchase');
      }
      
      // If direct API failed, use the SDK
      if (!usedDirectApi) {
        purchasedNumber = await twilioClient.incomingPhoneNumbers
          .create({
            phoneNumber: phoneNumberToPurchase,
            smsUrl: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`,
            // Add status callback URL for delivery receipts
            statusCallback: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`,
          });

        console.log(`Successfully purchased number via SDK: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);
      }

      if (!purchasedNumber) {
        throw new Error('Failed to purchase phone number - both direct API and SDK methods failed');
      }

      // Update the company with the new phone number
      const { error: updateError } = await supabase
        .from('companies')
        .update({ 
          twilio_phone_number: purchasedNumber.phoneNumber
        })
        .eq('id', companyId);

      if (updateError) {
        console.error('Error updating company with phone number:', updateError);
        // Don't return error, we've already purchased the number
      } else {
        console.log(`Updated company ${companyId} with phone number ${purchasedNumber.phoneNumber}`);
      }

      // Record the number change
      try {
        const { error: recordError } = await supabase
          .from('phone_number_changes')
          .insert({
            company_id: companyId,
            user_id: userId,
            phone_number: purchasedNumber.phoneNumber,
            action: 'purchase'
          });

        if (recordError) {
          console.error('Error recording phone number change:', recordError);
          // Don't fail the operation if we can't record the change
        } else {
          console.log('Successfully recorded phone number change');
        }
      } catch (recordErr) {
        console.error('Exception recording phone number change:', recordErr);
      }

      return res.status(200).json({
        success: true,
        phoneNumber: purchasedNumber.phoneNumber,
        sid: purchasedNumber.sid
      });
    } catch (purchaseErr) {
      console.error('Error purchasing phone number:', purchaseErr);
      
      // More detailed error logging
      if (purchaseErr instanceof Error) {
        console.error('Error name:', purchaseErr.name);
        console.error('Error message:', purchaseErr.message);
        console.error('Error stack:', purchaseErr.stack);
        
        // Check for network-related errors
        if (purchaseErr.message.includes('Network request failed') || 
            purchaseErr.message.includes('ENOTFOUND') ||
            purchaseErr.message.includes('ETIMEDOUT') ||
            purchaseErr.message.includes('ECONNREFUSED')) {
          console.error('NETWORK ERROR DETECTED: This appears to be a connectivity issue.');
        }
      }
      
      throw purchaseErr; // Re-throw for the outer catch block
    }
  } catch (error) {
    console.error('Error purchasing phone number:', error);
    return res.status(500).json({ 
      error: 'Failed to purchase phone number',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
  }
}