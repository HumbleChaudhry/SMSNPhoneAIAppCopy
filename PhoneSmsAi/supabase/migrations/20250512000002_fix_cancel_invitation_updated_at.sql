-- This migration fixes the error: "column \"updated_at\" of relation \"company_invitations\" does not exist"
-- by removing the reference to the non-existent updated_at column in the cancel_company_invitation function

-- Drop existing function
DROP FUNCTION IF EXISTS cancel_company_invitation;

-- Recreate the function without the updated_at column
CREATE OR REPLACE FUNCTION cancel_company_invitation(
  p_invitation_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  v_company_id UUID;
  v_user_id UUID;
  v_result BOOLEAN;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- First check if the invitation exists and get its company_id
  SELECT company_id INTO v_company_id
  FROM company_invitations
  WHERE id = p_invitation_id;
  
  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;
  
  -- Check if current user has permission to cancel invitations
  IF NOT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = v_company_id 
    AND user_id = v_user_id
    AND role IN ('owner', 'admin', 'manager')
  ) THEN
    RAISE EXCEPTION 'You do not have permission to cancel invitations for this company';
  END IF;
  
  -- Update the invitation status without using updated_at column
  UPDATE company_invitations
  SET status = 'cancelled'
  WHERE id = p_invitation_id
  RETURNING TRUE INTO v_result;
  
  RETURN COALESCE(v_result, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comments for the function
COMMENT ON FUNCTION cancel_company_invitation IS 'Securely cancels a company invitation with proper permission checks'; 