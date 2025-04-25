/**
 * Formats a phone number into a readable format.
 * 
 * @param phoneNumber - The phone number to format (in E.164 format, e.g., +12125551234)
 * @returns Formatted phone number string (e.g., +1 (212) 555-1234)
 */
export const formatPhoneNumber = (phoneNumber: string | null | undefined): string => {
  if (!phoneNumber) return 'No Phone Number';
  
  // Remove any non-digit characters
  const digits = phoneNumber.replace(/\D/g, '');
  
  // For US/Canada numbers (11 digits with country code 1)
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.substr(1, 3)}) ${digits.substr(4, 3)}-${digits.substr(7, 4)}`;
  }
  
  // For US/Canada numbers without country code (10 digits)
  if (digits.length === 10) {
    return `(${digits.substr(0, 3)}) ${digits.substr(3, 3)}-${digits.substr(6, 4)}`;
  }
  
  // For international numbers that aren't US/Canada
  if (digits.length > 10) {
    // Try to format with country code
    const countryCode = digits.substring(0, digits.length - 10);
    const restOfNumber = digits.substring(digits.length - 10);
    
    if (restOfNumber.length === 10) {
      return `+${countryCode} (${restOfNumber.substr(0, 3)}) ${restOfNumber.substr(3, 3)}-${restOfNumber.substr(6, 4)}`;
    }
  }
  
  // If we can't format properly, return with basic formatting
  if (phoneNumber.startsWith('+')) {
    return phoneNumber; // Already in E.164 format
  }
  
  // Add + if missing
  return phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
}; 