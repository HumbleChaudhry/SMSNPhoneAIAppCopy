-- Create subscriptions table for RevenueCat integration
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  app_user_id TEXT, -- RevenueCat app user ID
  original_app_user_id TEXT, -- Original app user ID from store
  entitlement_identifier TEXT, -- Pro entitlement identifier
  product_identifier TEXT NOT NULL, -- Product identifier (e.g., "pro_monthly")
  is_active BOOLEAN DEFAULT false,
  is_sandbox BOOLEAN DEFAULT false,
  store TEXT, -- "app_store" or "play_store" or "stripe" or "amazon"
  purchase_date TIMESTAMP WITH TIME ZONE, 
  expiration_date TIMESTAMP WITH TIME ZONE,
  unsubscribe_detected_at TIMESTAMP WITH TIME ZONE,
  billing_issues_detected_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_app_user_id ON public.subscriptions(app_user_id);

-- Enable RLS (Row-Level Security)
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only view their own subscriptions
CREATE POLICY "Users can view own subscriptions" 
  ON public.subscriptions
  FOR SELECT 
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow service role to manage all subscriptions
CREATE POLICY "Service role can do all" 
  ON public.subscriptions
  FOR ALL 
  TO service_role
  USING (true);

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update the updated_at column
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE public.subscriptions IS 'Stores user subscription information from RevenueCat'; 