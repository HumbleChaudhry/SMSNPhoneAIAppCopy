-- Create a table for storing scheduling providers configuration
CREATE TABLE IF NOT EXISTS scheduling_providers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  provider_type TEXT NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  is_default BOOLEAN DEFAULT FALSE,
  config JSONB DEFAULT '{}'::jsonb,
  field_mapping JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_provider_type CHECK (provider_type IN (
    'internal',
    'google_calendar',
    'microsoft_outlook',
    'calendly',
    'acuity',
    'custom_api'
  ))
);

-- Add unique constraint to ensure only one default provider per company
CREATE UNIQUE INDEX scheduling_providers_default_idx ON scheduling_providers (company_id) 
WHERE is_default = TRUE;

-- Add calendar_event_id column to meetings table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'meetings' AND column_name = 'calendar_event_id'
  ) THEN
    ALTER TABLE meetings ADD COLUMN calendar_event_id TEXT;
  END IF;
END $$; 