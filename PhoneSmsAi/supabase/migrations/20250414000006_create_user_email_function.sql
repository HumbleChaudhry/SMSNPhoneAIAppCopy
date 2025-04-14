-- Create a secure function to get user emails
-- This enables the client to safely query user emails without direct access to auth.users
CREATE OR REPLACE FUNCTION public.get_user_emails(user_ids UUID[])
RETURNS SETOF json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN QUERY
  SELECT json_build_object(
    'id', id,
    'email', email
  )
  FROM auth.users 
  WHERE id = ANY(user_ids)
  AND is_deleted = false;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_emails(UUID[]) TO authenticated;

-- Add comment explaining function purpose
COMMENT ON FUNCTION public.get_user_emails IS 'Securely fetch user emails by ID for authorized contexts'; 