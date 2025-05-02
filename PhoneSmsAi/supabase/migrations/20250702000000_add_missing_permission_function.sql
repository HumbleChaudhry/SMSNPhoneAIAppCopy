-- Migration to add the missing permission check function

-- Create the missing check_company_member_permission function
CREATE OR REPLACE FUNCTION public.check_company_member_permission(
  p_user_id UUID,
  p_company_id UUID,
  p_allowed_roles TEXT[]
)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Check if the user has any of the allowed roles in the company
  SELECT role INTO v_role
  FROM company_members
  WHERE user_id = p_user_id
  AND company_id = p_company_id;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'User is not a member of this company';
  END IF;

  IF NOT v_role = ANY(p_allowed_roles) THEN
    RAISE EXCEPTION 'User does not have permission to perform this action';
  END IF;

  RETURN TRUE;
END;
$$; 