import { DateTime } from 'luxon';

interface Country {
  code: string;
  name: string;
  defaultTimezone: string;
}

export const countries: Country[] = [
  { code: 'US', name: 'United States', defaultTimezone: 'America/New_York' },
  { code: 'CA', name: 'Canada', defaultTimezone: 'America/Toronto' },
  { code: 'GB', name: 'United Kingdom', defaultTimezone: 'Europe/London' },
  { code: 'AU', name: 'Australia', defaultTimezone: 'Australia/Sydney' },
  // Add more as needed
];

// Canadian cities and their timezones
const canadianCityZones = new Map([
  ['vancouver', 'America/Vancouver'],
  ['victoria', 'America/Vancouver'],
  ['kelowna', 'America/Vancouver'],
  ['calgary', 'America/Edmonton'],
  ['edmonton', 'America/Edmonton'],
  ['red deer', 'America/Edmonton'],
  ['regina', 'America/Regina'],
  ['saskatoon', 'America/Regina'],
  ['winnipeg', 'America/Winnipeg'],
  ['thunder bay', 'America/Thunder_Bay'],
  ['toronto', 'America/Toronto'],
  ['ottawa', 'America/Toronto'],
  ['montreal', 'America/Montreal'],
  ['quebec city', 'America/Montreal'],
  ['halifax', 'America/Halifax'],
  ['saint john', 'America/Halifax'],
  ['st. john\'s', 'America/St_Johns'],
  ['st johns', 'America/St_Johns']
]);

// US cities and their timezones
const usCityZones = new Map([
  ['new york', 'America/New_York'],
  ['boston', 'America/New_York'],
  ['philadelphia', 'America/New_York'],
  ['miami', 'America/New_York'],
  ['chicago', 'America/Chicago'],
  ['houston', 'America/Chicago'],
  ['dallas', 'America/Chicago'],
  ['denver', 'America/Denver'],
  ['phoenix', 'America/Phoenix'],
  ['los angeles', 'America/Los_Angeles'],
  ['san francisco', 'America/Los_Angeles'],
  ['seattle', 'America/Los_Angeles'],
  ['anchorage', 'America/Anchorage'],
  ['honolulu', 'Pacific/Honolulu']
]);

// Australian cities and their timezones
const australianCityZones = new Map([
  ['sydney', 'Australia/Sydney'],
  ['melbourne', 'Australia/Melbourne'],
  ['brisbane', 'Australia/Brisbane'],
  ['adelaide', 'Australia/Adelaide'],
  ['darwin', 'Australia/Darwin'],
  ['perth', 'Australia/Perth'],
  ['hobart', 'Australia/Hobart']
]);

// UK cities all use the same timezone, but included for completeness
const ukCityZones = new Map([
  ['london', 'Europe/London'],
  ['manchester', 'Europe/London'],
  ['birmingham', 'Europe/London'],
  ['glasgow', 'Europe/London'],
  ['edinburgh', 'Europe/London'],
  ['cardiff', 'Europe/London'],
  ['belfast', 'Europe/London']
]);

const cityZonesByCountry = new Map([
  ['CA', canadianCityZones],
  ['US', usCityZones],
  ['AU', australianCityZones],
  ['GB', ukCityZones]
]);

export function getTimezoneForLocation(city: string, countryCode: string): string {
  try {
    // Normalize city name
    const normalizedCity = city.toLowerCase().trim();
    
    // Get the city-timezone map for the country
    const cityZones = cityZonesByCountry.get(countryCode.toUpperCase());
    
    // If country is supported, try to find the city
    if (cityZones) {
      // Try to find an exact match first
      let timezone = cityZones.get(normalizedCity);
      
      // If no exact match, try to find a partial match
      if (!timezone) {
        for (const [mappedCity, mappedZone] of cityZones.entries()) {
          if (normalizedCity.includes(mappedCity) || mappedCity.includes(normalizedCity)) {
            timezone = mappedZone;
            break;
          }
        }
      }
      
      // If we found a city match, return it
      if (timezone) return timezone;
    }

    // If no match yet, try country defaults
    const country = countries.find(c => c.code === countryCode.toUpperCase());
    if (country?.defaultTimezone) {
      return country.defaultTimezone;
    }
    
    // Smart fallbacks based on country name
    if (countryCode.toUpperCase() === 'CA' || countryCode.toUpperCase() === 'CANADA') {
      return 'America/Toronto';
    } else if (countryCode.toUpperCase() === 'US' || countryCode.toUpperCase() === 'USA') {
      return 'America/New_York';
    } else if (countryCode.toUpperCase() === 'AU' || countryCode.toUpperCase() === 'AUSTRALIA') {
      return 'Australia/Sydney';
    } else if (countryCode.toUpperCase() === 'GB' || countryCode.toUpperCase() === 'UK') {
      return 'Europe/London';
    }
    
    // Default UTC as final fallback
    return 'UTC';
  } catch (error) {
    return 'UTC';
  }
}

export function convertToLocalTime(date: Date, timezone: string): Date {
  try {
    const dt = DateTime.fromJSDate(date).setZone(timezone);
    return dt.isValid ? dt.toJSDate() : date;
  } catch (error) {
    console.error('Error converting to local time:', error);
    return date;
  }
}

export function convertToUTC(date: Date, timezone: string): Date {
  try {
    const dt = DateTime.fromJSDate(date).setZone(timezone);
    return dt.isValid ? dt.toUTC().toJSDate() : date;
  } catch (error) {
    console.error('Error converting to UTC:', error);
    return date;
  }
}

export function formatTimeForTimezone(date: Date, timezone: string, format = 'h:mm a'): string {
  try {
    const dt = DateTime.fromJSDate(date).setZone(timezone);
    return dt.isValid ? dt.toFormat(format) : date.toLocaleTimeString();
  } catch (error) {
    console.error('Error formatting time:', error);
    return date.toLocaleTimeString();
  }
}

export function getCurrentTimeInTimezone(timezone: string): Date {
  try {
    const dt = DateTime.local().setZone(timezone);
    return dt.isValid ? dt.toJSDate() : new Date();
  } catch (error) {
    console.error('Error getting current time in timezone:', error);
    return new Date();
  }
} 