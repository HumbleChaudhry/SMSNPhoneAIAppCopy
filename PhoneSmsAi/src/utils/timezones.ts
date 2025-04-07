import { DateTime } from 'luxon';

/**
 * Determines the IANA timezone string for a given city and country
 * Uses common city mappings and country defaults
 */
export function getTimezoneFromLocation(city: string, country: string): string {
  if (!city && !country) return 'UTC';
  
  try {
    // Normalize inputs
    const cityLower = (city || '').toLowerCase().trim();
    const countryCode = getCountryCode(country);
    
    // Common North American cities
    if (cityLower.includes('new york')) return 'America/New_York';
    if (cityLower.includes('los angeles')) return 'America/Los_Angeles';
    if (cityLower.includes('chicago')) return 'America/Chicago';
    if (cityLower.includes('denver')) return 'America/Denver';
    if (cityLower.includes('phoenix')) return 'America/Phoenix';
    
    // Canadian cities
    if (cityLower.includes('toronto')) return 'America/Toronto';
    if (cityLower.includes('vancouver')) return 'America/Vancouver';
    if (cityLower.includes('montreal')) return 'America/Montreal';
    if (cityLower.includes('calgary') || cityLower.includes('edmonton')) return 'America/Edmonton';
    if (cityLower.includes('halifax')) return 'America/Halifax';
    
    // European cities
    if (cityLower.includes('london')) return 'Europe/London';
    if (cityLower.includes('paris')) return 'Europe/Paris';
    if (cityLower.includes('berlin')) return 'Europe/Berlin';
    if (cityLower.includes('rome')) return 'Europe/Rome';
    if (cityLower.includes('madrid')) return 'Europe/Madrid';
    
    // Asia/Pacific cities
    if (cityLower.includes('tokyo')) return 'Asia/Tokyo';
    if (cityLower.includes('sydney')) return 'Australia/Sydney';
    if (cityLower.includes('singapore')) return 'Asia/Singapore';
    if (cityLower.includes('hong kong')) return 'Asia/Hong_Kong';
    
    // Default timezone by country code
    if (countryCode === 'US') return 'America/New_York';
    if (countryCode === 'CA') return 'America/Toronto';
    if (countryCode === 'GB') return 'Europe/London';
    if (countryCode === 'AU') return 'Australia/Sydney';
    if (countryCode === 'JP') return 'Asia/Tokyo';
    if (countryCode === 'DE') return 'Europe/Berlin';
    if (countryCode === 'FR') return 'Europe/Paris';
    
    // If all else fails, default to local or UTC
    const localZone = DateTime.local().zoneName;
    return localZone || 'UTC';
    
  } catch (error) {
    console.error('Error determining timezone:', error);
    return 'UTC';
  }
}

/**
 * Converts a Date to the specified timezone
 */
export function convertToTimezone(date: Date | string, timezone: string): DateTime {
  try {
    // Handle different input types
    const dt = typeof date === 'string' 
      ? DateTime.fromISO(date) 
      : DateTime.fromJSDate(date);
    
    // Set to the target timezone
    return dt.setZone(timezone);
  } catch (error) {
    console.error('Error converting to timezone:', error);
    return DateTime.fromJSDate(new Date()).setZone('UTC');
  }
}

/**
 * Converts a local time in the specified timezone to UTC
 */
export function convertToUTC(date: Date | string, timezone: string): Date {
  try {
    return convertToTimezone(date, timezone).toUTC().toJSDate();
  } catch (error) {
    console.error('Error converting to UTC:', error);
    return new Date();
  }
}

/**
 * Formats a date for display in the specified timezone
 */
export function formatTimeInTimezone(date: Date | string, timezone: string, format = 'h:mm a'): string {
  try {
    return convertToTimezone(date, timezone).toFormat(format);
  } catch (error) {
    console.error('Error formatting time:', error);
    return new Date().toLocaleTimeString();
  }
}

/**
 * Gets the current time in the specified timezone
 */
export function getCurrentTimeInTimezone(timezone: string): Date {
  try {
    return DateTime.now().setZone(timezone).toJSDate();
  } catch (error) {
    console.error('Error getting current time in timezone:', error);
    return new Date();
  }
}

/**
 * Helper function to normalize country names/codes
 */
function getCountryCode(country: string): string {
  if (!country) return '';
  
  const normalizedCountry = country.toUpperCase().trim();
  
  // Handle common country name variations
  if (normalizedCountry === 'USA' || normalizedCountry === 'UNITED STATES' || normalizedCountry === 'UNITED STATES OF AMERICA') {
    return 'US';
  }
  if (normalizedCountry === 'UK' || normalizedCountry === 'UNITED KINGDOM' || normalizedCountry === 'GREAT BRITAIN') {
    return 'GB';
  }
  if (normalizedCountry === 'CANADA') {
    return 'CA';
  }
  if (normalizedCountry === 'AUSTRALIA') {
    return 'AU';
  }
  
  // If it's already a 2-letter code, return it
  if (normalizedCountry.length === 2) {
    return normalizedCountry;
  }
  
  // Otherwise return the first 2 letters as a best guess
  return normalizedCountry.substring(0, 2);
} 