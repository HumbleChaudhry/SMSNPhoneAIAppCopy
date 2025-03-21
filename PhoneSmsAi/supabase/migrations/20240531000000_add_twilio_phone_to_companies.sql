-- Add twilio_phone_number column to companies table
ALTER TABLE companies
ADD COLUMN twilio_phone_number text;

-- Create an index for faster lookups
CREATE INDEX idx_companies_twilio_phone_number ON companies(twilio_phone_number);

-- Add a check constraint to ensure phone numbers are in E.164 format
ALTER TABLE companies
ADD CONSTRAINT check_twilio_phone_number_format 
CHECK (
  twilio_phone_number IS NULL OR 
  twilio_phone_number ~ '^\+[1-9]\d{1,14}$'
);

-- Update RLS policy to include the new column
DROP POLICY IF EXISTS "Users can view companies they are members of" ON companies;
CREATE POLICY "Users can view companies they are members of"
ON companies FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM company_members
        WHERE company_id = companies.id
        AND user_id = auth.uid()
    )
);

COMMENT ON COLUMN companies.twilio_phone_number IS 'The Twilio phone number associated with this company in E.164 format (e.g., +12125551234)';

-- Create a function to normalize phone numbers to E.164 format
CREATE OR REPLACE FUNCTION normalize_phone_number(phone text)
RETURNS text
LANGUAGE plpgsql
AS $$
BEGIN
    -- Remove all non-digit characters
    phone := regexp_replace(phone, '\D', '', 'g');
    
    -- If the number starts with a country code, add the plus sign
    IF length(phone) >= 10 THEN
        -- Add + prefix if not present
        RETURN CASE 
            WHEN left(phone, 1) = '+' THEN phone
            ELSE '+' || phone
        END;
    END IF;
    
    RETURN NULL;
END;
$$; 