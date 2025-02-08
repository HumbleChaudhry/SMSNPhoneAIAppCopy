-- Update the NULL user_id in company_members
UPDATE company_members
SET user_id = '88810c53-1753-4138-a0ea-cfb099d6c1ef'
WHERE user_id IS NULL;

-- Double check all company_members have proper user_id and company_id
DELETE FROM company_members 
WHERE user_id IS NULL 
   OR company_id IS NULL;

-- Add NOT NULL constraint to prevent this in future
ALTER TABLE company_members 
    ALTER COLUMN user_id SET NOT NULL,
    ALTER COLUMN company_id SET NOT NULL; 