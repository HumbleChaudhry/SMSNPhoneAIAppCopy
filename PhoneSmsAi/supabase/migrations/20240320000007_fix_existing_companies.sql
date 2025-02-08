-- Insert missing company memberships for existing companies
INSERT INTO company_members (company_id, user_id, role)
SELECT id, user_id, 'owner'
FROM companies c
WHERE NOT EXISTS (
    SELECT 1 
    FROM company_members cm 
    WHERE cm.company_id = c.id 
    AND cm.user_id = c.user_id
);

-- Ensure all companies have a user_id
UPDATE companies 
SET user_id = (
    SELECT user_id 
    FROM company_members 
    WHERE company_id = companies.id 
    AND role = 'owner' 
    LIMIT 1
)
WHERE user_id IS NULL; 