-- Create a table for storing OAuth tokens for scheduling providers
CREATE TABLE IF NOT EXISTS oauth_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ,
  token_type TEXT,
  scope TEXT,
  provider_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_provider CHECK (provider IN (
    'google_calendar',
    'outlook',
    'calendly',
    'setmore',
    'square'
  ))
);

-- Create index for faster lookups
CREATE INDEX oauth_tokens_company_provider_idx ON oauth_tokens (company_id, provider);

-- Add RLS policy
ALTER TABLE oauth_tokens ENABLE ROW LEVEL SECURITY;

-- Companies can only see their own tokens
CREATE POLICY oauth_tokens_company_policy
  ON oauth_tokens
  FOR ALL
  USING (company_id = (auth.jwt() ->> 'companyId')::uuid); 