-- Add prompt column to generators table
ALTER TABLE generators 
  ADD COLUMN IF NOT EXISTS prompt text,
  ADD COLUMN IF NOT EXISTS type text;

-- Migrate any existing data from type to prompt if needed
UPDATE generators 
SET prompt = type 
WHERE type IS NOT NULL AND prompt IS NULL;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_generators_prompt ON generators(prompt); 