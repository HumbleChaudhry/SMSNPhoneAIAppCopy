-- Create companies table
CREATE TABLE IF NOT EXISTS companies (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    business_hours TEXT,
    service_area TEXT,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    subscription_tier TEXT DEFAULT 'free',
    settings JSONB DEFAULT '{}'::jsonb
);

-- Create RLS policies
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Policy for viewing companies
CREATE POLICY "Users can view their own company"
    ON companies FOR SELECT
    USING (auth.uid() = owner_id);

-- Policy for inserting companies
CREATE POLICY "Users can create their own company"
    ON companies FOR INSERT
    WITH CHECK (auth.uid() = owner_id);

-- Policy for updating companies
CREATE POLICY "Users can update their own company"
    ON companies FOR UPDATE
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

-- Policy for deleting companies
CREATE POLICY "Users can delete their own company"
    ON companies FOR DELETE
    USING (auth.uid() = owner_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updating updated_at
CREATE TRIGGER update_companies_updated_at
    BEFORE UPDATE ON companies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column(); 