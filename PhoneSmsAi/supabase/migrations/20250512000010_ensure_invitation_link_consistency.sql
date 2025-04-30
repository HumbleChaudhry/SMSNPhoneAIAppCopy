-- Make sure the generate_invitation_link function outputs the correct format 
-- expected by the frontend to ensure consistent invitation links

-- Drop the function if it exists
DROP FUNCTION IF EXISTS generate_invitation_link CASCADE;

-- Create a consistent version of the function that matches what the frontend expects
CREATE OR REPLACE FUNCTION generate_invitation_link(invitation_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_token TEXT;
BEGIN
  -- Get the invitation token
  SELECT token INTO v_token
  FROM company_invitations
  WHERE id = invitation_id;
  
  IF v_token IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Return a link format that matches what the frontend expects
  -- Format: invite/{invitation_id}/{token}
  RETURN 'invite/' || invitation_id::TEXT || '/' || v_token;
END;
$$;

-- Make sure the function is accessible to authenticated users
GRANT EXECUTE ON FUNCTION generate_invitation_link(UUID) TO authenticated;

-- Add some index optimizations
CREATE INDEX IF NOT EXISTS idx_company_invitations_token ON company_invitations(token);
CREATE INDEX IF NOT EXISTS idx_company_invitations_status ON company_invitations(status);

-- Update get_company_invitations function to ensure it uses the generate_invitation_link function correctly
DROP FUNCTION IF EXISTS get_company_invitations CASCADE;

CREATE OR REPLACE FUNCTION get_company_invitations(p_company_id UUID)
RETURNS SETOF JSON
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_invitation RECORD;
  v_inviter_email TEXT;
  v_invitation_link TEXT;
  v_result JSON;
BEGIN
  -- Check if user has permission to see invitations
  IF NOT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = p_company_id
    AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You do not have permission to view invitations for this company';
  END IF;
  
  -- Get all pending invitations
  FOR v_invitation IN 
    SELECT * FROM company_invitations
    WHERE company_id = p_company_id AND status = 'pending'
  LOOP
    -- Get inviter email safely
    v_inviter_email := get_user_email_by_id(v_invitation.inviter_id);
    
    -- Generate invitation link using the function
    v_invitation_link := generate_invitation_link(v_invitation.id);
    
    -- Build result object
    v_result := json_build_object(
      'id', v_invitation.id,
      'email', v_invitation.email,
      'role', v_invitation.role,
      'name', v_invitation.name,
      'inviter_email', v_inviter_email,
      'status', v_invitation.status,
      'created_at', v_invitation.created_at,
      'expires_at', v_invitation.expires_at,
      'message', v_invitation.message,
      'invitation_link', v_invitation_link
    );
    
    RETURN NEXT v_result;
  END LOOP;
  
  RETURN;
END;
$$; 