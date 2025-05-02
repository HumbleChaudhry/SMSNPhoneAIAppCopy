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
  
  // We don't need to return area codes - Twilio will find numbers based on location
  // This function will now simply validate that we have at least some location data
  if (!city && !state && !countryCode) {
    console.log('Insufficient location data, no area codes needed');
    return [];
  }
  
  // Log the validated location data that will be used
  console.log('Using location data to find numbers:', {
    city: city || 'Not provided',
    state: state || 'Not provided',
    country: countryCode || 'Not provided'
  });
  
  // Return an empty array - we'll let Twilio's API handle finding appropriate numbers
  // based on the location data we provide
  return [];
}; 