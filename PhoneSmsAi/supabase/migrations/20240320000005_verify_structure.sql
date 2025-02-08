-- Verify and fix table structure
DO $$ 
BEGIN
    -- Verify companies table
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'companies' 
        AND column_name = 'metrics'
    ) THEN
        ALTER TABLE companies ADD COLUMN metrics jsonb DEFAULT '{}'::jsonb;
    END IF;

    -- Ensure proper indexes
    CREATE INDEX IF NOT EXISTS idx_company_members_lookup 
        ON company_members(company_id, user_id);
END $$; 