-- This migration fixes the error: "new row for relation \"company_invitations\" violates check constraint \"company_invitations_status_check\""
-- by ensuring that 'cancelled' is a valid status value in the company_invitations table

-- 1. First, drop and recreate the cancel_company_invitation function to use an allowed status value
DROP FUNCTION IF EXISTS cancel_company_invitation;

-- Check what status values are allowed in the table
DO $$
DECLARE
  constraint_def TEXT;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO constraint_def
  FROM pg_constraint
  WHERE conrelid = 'company_invitations'::regclass
  AND conname = 'company_invitations_status_check';

  RAISE NOTICE 'Current constraint definition: %', constraint_def;
END $$;

-- Add 'cancelled' to the allowed status values if needed
ALTER TABLE company_invitations DROP CONSTRAINT IF EXISTS company_invitations_status_check;
ALTER TABLE company_invitations ADD CONSTRAINT company_invitations_status_check 
  CHECK (status::text = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'expired'::text, 'cancelled'::text]));

-- Recreate the function to cancel invitations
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
  
  -- Update the invitation status
  UPDATE company_invitations
  SET status = 'cancelled'
  WHERE id = p_invitation_id
  RETURNING TRUE INTO v_result;
  
  RETURN COALESCE(v_result, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comments for the function
COMMENT ON FUNCTION cancel_company_invitation IS 'Securely cancels a company invitation with proper permission checks'; 