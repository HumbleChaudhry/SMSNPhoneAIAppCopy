-- First update any null body values with content (if it exists)
UPDATE messages 
SET body = content 
WHERE body IS NULL AND content IS NOT NULL;

-- Then set any remaining null bodies to an empty string
UPDATE messages 
SET body = ''
WHERE body IS NULL;

-- Now we can safely remove content and set body to NOT NULL
ALTER TABLE messages 
DROP COLUMN content;

ALTER TABLE messages 
ALTER COLUMN body SET NOT NULL; 