-- Create function to get total unread count for a company
CREATE OR REPLACE FUNCTION get_company_unread_count(company_id UUID)
RETURNS TABLE(count BIGINT) 
LANGUAGE SQL
AS $$
  SELECT COUNT(*)
  FROM messages
  WHERE company_id = $1
  AND direction = 'inbound'
  AND read_at IS NULL;
$$; 