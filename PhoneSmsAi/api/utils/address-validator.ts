import axios from 'axios';

// Types for address validation responses
interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface GeocodeResult {
  address_components: AddressComponent[];
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    },
    location_type: string;
  };
  place_id: string;
  types: string[];
}

interface GeocodeResponse {
  results: GeocodeResult[];
  status: string;
}

export interface ValidatedAddress {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  countryCode?: string;
  formattedAddress: string;
  latitude?: number;
  longitude?: number;
  areaCodes?: string[];
}

// Main function to validate and enrich an address
export const validateAddress = async (address: string): Promise<ValidatedAddress | null> => {
  try {
    console.log(`Validating address: ${address}`);
    
    // Use Google Maps Geocoding API
    const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      console.error('No Google Maps API key found in environment variables');
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
    console.log(`Making request to Google Maps API: ${url.replace(apiKey, 'API_KEY_HIDDEN')}`);
    
    const response = await axios.get<GeocodeResponse>(url);

    if (response.data.status !== 'OK' || !response.data.results || response.data.results.length === 0) {
      console.error('Geocoding API returned no results:', response.data.status);
      return null;
    }

    const result = response.data.results[0];
    const components = result.address_components;
    
    console.log(`Address validated. Formatted address: ${result.formatted_address}`);

    // Parse address components
    const validatedAddress: ValidatedAddress = {
      formattedAddress: result.formatted_address,
      latitude: result.geometry.location.lat,
      longitude: result.geometry.location.lng,
    };

    // Extract address components
    for (const component of components) {
      if (component.types.includes('street_number') || component.types.includes('route')) {
        validatedAddress.street = validatedAddress.street 
          ? `${validatedAddress.street} ${component.long_name}` 
          : component.long_name;
      }
      if (component.types.includes('locality')) {
        validatedAddress.city = component.long_name;
      }
      if (component.types.includes('administrative_area_level_1')) {
        validatedAddress.state = component.short_name;
      }
      if (component.types.includes('postal_code')) {
        validatedAddress.postalCode = component.long_name;
      }
      if (component.types.includes('country')) {
        validatedAddress.country = component.long_name;
        validatedAddress.countryCode = component.short_name;
      }
    }
    
    console.log('Extracted address components:', {
      city: validatedAddress.city,
      state: validatedAddress.state,
      postalCode: validatedAddress.postalCode,
      country: validatedAddress.countryCode
    });

    // Look up area codes for this location
    validatedAddress.areaCodes = await getAreaCodesForLocation(
      validatedAddress.city, 
      validatedAddress.state, 
      validatedAddress.countryCode
    );
    
    console.log(`Found ${validatedAddress.areaCodes?.length || 0} area codes for this location:`, 
      validatedAddress.areaCodes);

    return validatedAddress;
  } catch (error) {
    console.error('Error validating address:', error);
    return null;
  }
};

// Normalize postal code format to extract area code information
export const extractAreaCodeFromPostalCode = (postalCode: string, countryCode: string): string | null => {
  if (!postalCode) return null;
  
  // For US, use first 3 digits of zip code to approximate area code region
  if (countryCode === 'US') {
    const zipPrefix = postalCode.substring(0, 3);
    console.log(`Extracted ZIP prefix: ${zipPrefix} for potential area code mapping`);
    return zipPrefix;
  }
  
  return null;
};

// Function to get area codes for a location
export const getAreaCodesForLocation = async (city?: string, state?: string, countryCode?: string): Promise<string[]> => {
  console.log(`Finding area codes for: ${city}, ${state}, ${countryCode}`);
  
  // If we don't have basic location data, return default area codes
  if (!city && !state && !countryCode) {
    console.log('Insufficient location data, returning default area codes');
    return ['415', '212', '305', '213', '312'];
  }
  
  // For US addresses, we'll use a mapping of states to area codes
  if (countryCode === 'US') {
    const usAreaCodes: Record<string, string[]> = {
      'AL': ['205', '251', '256', '334', '938'],
      'AK': ['907'],
      'AZ': ['480', '520', '602', '623', '928'],
      'AR': ['479', '501', '870'],
      'CA': ['209', '213', '310', '323', '408', '415', '424', '442', '510', '530', '559', '562', '619', '626', '628', '650', '657', '661', '669', '707', '714', '747', '760', '805', '818', '831', '858', '909', '916', '925', '949', '951'],
      'CO': ['303', '719', '720', '970'],
      'CT': ['203', '475', '860', '959'],
      'DE': ['302'],
      'FL': ['239', '305', '321', '352', '386', '407', '561', '727', '754', '772', '786', '813', '850', '863', '904', '941', '954'],
      'GA': ['229', '404', '470', '478', '678', '706', '762', '770', '912'],
      'HI': ['808'],
      'ID': ['208', '986'],
      'IL': ['217', '224', '309', '312', '331', '618', '630', '708', '773', '779', '815', '847', '872'],
      'IN': ['219', '260', '317', '463', '574', '765', '812', '930'],
      'IA': ['319', '515', '563', '641', '712'],
      'KS': ['316', '620', '785', '913'],
      'KY': ['270', '364', '502', '606', '859'],
      'LA': ['225', '318', '337', '504', '985'],
      'ME': ['207'],
      'MD': ['240', '301', '410', '443', '667'],
      'MA': ['339', '351', '413', '508', '617', '774', '781', '857', '978'],
      'MI': ['231', '248', '269', '313', '517', '586', '616', '734', '810', '906', '947', '989'],
      'MN': ['218', '320', '507', '612', '651', '763', '952'],
      'MS': ['228', '601', '662', '769'],
      'MO': ['314', '417', '573', '636', '660', '816'],
      'MT': ['406'],
      'NE': ['308', '402', '531'],
      'NV': ['702', '725', '775'],
      'NH': ['603'],
      'NJ': ['201', '551', '609', '732', '848', '856', '862', '908', '973'],
      'NM': ['505', '575'],
      'NY': ['212', '315', '332', '347', '516', '518', '585', '607', '631', '646', '680', '716', '718', '845', '914', '917', '929', '934'],
      'NC': ['252', '336', '704', '743', '828', '910', '919', '980', '984'],
      'ND': ['701'],
      'OH': ['216', '220', '234', '330', '380', '419', '440', '513', '567', '614', '740', '937'],
      'OK': ['405', '539', '580', '918'],
      'OR': ['458', '503', '541', '971'],
      'PA': ['215', '267', '272', '412', '484', '570', '610', '717', '724', '814', '878'],
      'RI': ['401'],
      'SC': ['803', '843', '854', '864'],
      'SD': ['605'],
      'TN': ['423', '615', '629', '731', '865', '901', '931'],
      'TX': ['210', '214', '254', '281', '325', '346', '361', '409', '430', '432', '469', '512', '682', '713', '737', '806', '817', '830', '832', '903', '915', '936', '940', '956', '972', '979'],
      'UT': ['385', '435', '801'],
      'VT': ['802'],
      'VA': ['276', '434', '540', '571', '703', '757', '804'],
      'WA': ['206', '253', '360', '425', '509', '564'],
      'WV': ['304', '681'],
      'WI': ['262', '414', '534', '608', '715', '920'],
      'WY': ['307'],
      'DC': ['202'],
    };

    // If we have a state code, get the area codes for that state
    if (state && usAreaCodes[state]) {
      console.log(`Found ${usAreaCodes[state].length} area codes for state ${state}`);
      
      // If we have a city, try to filter area codes more specifically if possible
      // This would require a city-to-area-code database which is beyond this example
      // but would be important for a production application
      
      return usAreaCodes[state];
    }
    
    // If we don't have a state match, return popular area codes
    console.log(`No specific area codes found for state ${state}, returning popular US area codes`);
    return ['212', '213', '312', '415', '305', '404', '702', '214', '503'];
  } 
  
  // For Canada
  if (countryCode === 'CA') {
    const canadaAreaCodes: Record<string, string[]> = {
      'AB': ['403', '587', '780', '825'], // Alberta
      'BC': ['236', '250', '604', '672', '778'], // British Columbia
      'MB': ['204', '431'], // Manitoba
      'NB': ['506'], // New Brunswick
      'NL': ['709'], // Newfoundland and Labrador
      'NS': ['782', '902'], // Nova Scotia
      'NT': ['867'], // Northwest Territories
      'NU': ['867'], // Nunavut
      'ON': ['226', '249', '289', '343', '365', '416', '437', '519', '548', '613', '647', '705', '807', '905'], // Ontario
      'PE': ['782', '902'], // Prince Edward Island
      'QC': ['418', '438', '450', '514', '579', '581', '819', '873'], // Quebec
      'SK': ['306', '639'], // Saskatchewan
      'YT': ['867'], // Yukon
    };

    if (state && canadaAreaCodes[state]) {
      console.log(`Found ${canadaAreaCodes[state].length} area codes for Canadian province ${state}`);
      return canadaAreaCodes[state];
    }
    
    // Default to popular Canadian area codes
    console.log(`No specific area codes found for province ${state}, returning popular Canadian area codes`);
    return ['416', '604', '514', '403', '613'];
  }
  
  // For UK, use mobile prefixes
  if (countryCode === 'GB') {
    console.log('Using UK mobile prefixes');
    return ['7'];  // UK mobile numbers start with 07
  }
  
  // Default: If we can't determine area codes, return a list of common ones
  console.log(`No specific area codes found for country ${countryCode}, returning popular area codes`);
  return ['415', '212', '305', '213'];
}; 