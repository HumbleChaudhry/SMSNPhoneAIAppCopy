-- Add city and country columns to companies table
ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'US';

-- Add comment for the columns
COMMENT ON COLUMN companies.city IS 'The city where the company is located';
COMMENT ON COLUMN companies.country IS 'The country where the company is located (ISO country code)'; 