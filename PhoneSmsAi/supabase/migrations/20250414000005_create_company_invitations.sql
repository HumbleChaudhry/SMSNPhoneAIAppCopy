-- Create company_invitations table to handle pending invites
CREATE TABLE IF NOT EXISTS company_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  inviter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days') NOT NULL,
  invitation_token UUID DEFAULT gen_random_uuid() NOT NULL,
  UNIQUE (company_id, email, status)
);

-- Enable RLS
ALTER TABLE company_invitations ENABLE ROW LEVEL SECURITY;

-- Create policy to allow company members with sufficient role to see invitations
CREATE POLICY "Company members can view invitations"
  ON company_invitations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM company_members
      WHERE company_members.company_id = company_invitations.company_id
      AND company_members.user_id = auth.uid()
      AND company_members.role IN ('owner', 'admin', 'manager')
    )
  );

-- Create policy to allow users to view invitations sent to their email
CREATE POLICY "Users can view their own invitations"
  ON company_invitations FOR SELECT
  USING (
    email = (SELECT email FROM auth.users WHERE auth.users.id = auth.uid())
    AND status = 'pending'
  );

-- Create policy to allow company members to create invitations based on their role
CREATE POLICY "Members with invite permission can create invitations"
  ON company_invitations FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM company_members
      WHERE company_members.company_id = company_invitations.company_id
      AND company_members.user_id = auth.uid()
      AND company_members.role IN ('owner', 'admin', 'manager')
    )
  );

-- Create policy to allow company members to update/cancel invitations
CREATE POLICY "Members can update invitations"
  ON company_invitations FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM company_members
      WHERE company_members.company_id = company_invitations.company_id
      AND company_members.user_id = auth.uid()
      AND company_members.role IN ('owner', 'admin')
    )
  );

-- Function to create a secure invitation link token
CREATE OR REPLACE FUNCTION generate_invitation_link(invitation_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  invite_record company_invitations;
BEGIN
  -- Get the invitation
  SELECT * INTO invite_record
  FROM company_invitations
  WHERE id = invitation_id AND status = 'pending';
  
  IF invite_record IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Return a secure link token
  RETURN 'invite/' || invitation_id::text || '/' || invite_record.invitation_token::text;
END;
$$;

-- Function to accept an invitation and create a company member
CREATE OR REPLACE FUNCTION accept_company_invitation(
  invitation_id UUID,
  token UUID,
  accepting_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  invitation_record company_invitations;
  existing_member BOOLEAN;
  current_user_email TEXT;
BEGIN
  -- Get current user's email
  SELECT email INTO current_user_email
  FROM auth.users
  WHERE id = accepting_user_id;
  
  -- Find the invitation
  SELECT * INTO invitation_record
  FROM company_invitations
  WHERE id = invitation_id
  AND invitation_token = token
  AND status = 'pending'
  AND expires_at > NOW();
  
  -- Check if invitation exists and is valid
  IF invitation_record IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check if the invitation is for the current user's email
  -- Skip this check for admin-initiated acceptances
  IF invitation_record.email != current_user_email THEN
    -- Check if the user is an admin of the company who can accept on behalf of others
    IF NOT EXISTS (
      SELECT 1 FROM company_members
      WHERE company_id = invitation_record.company_id
      AND user_id = accepting_user_id
      AND role IN ('owner', 'admin')
    ) THEN
      RETURN FALSE;
    END IF;
  END IF;
  
  -- Check if user is already a member of this company
  SELECT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = invitation_record.company_id
    AND user_id = accepting_user_id
  ) INTO existing_member;
  
  -- If user is already a member, mark invitation as accepted but don't create duplicate
  IF existing_member THEN
    UPDATE company_invitations
    SET status = 'accepted'
    WHERE id = invitation_record.id;
    RETURN TRUE;
  END IF;
  
  -- Add user as company member with the specified role
  INSERT INTO company_members (
    company_id,
    user_id,
    role,
    invited_by
  ) VALUES (
    invitation_record.company_id,
    accepting_user_id,
    invitation_record.role,
    invitation_record.inviter_id
  );
  
  -- Mark invitation as accepted
  UPDATE company_invitations
  SET status = 'accepted'
  WHERE id = invitation_record.id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

-- Function to check if an invitation is valid (for displaying in UI)
CREATE OR REPLACE FUNCTION check_invitation_valid(
  invitation_id UUID,
  token UUID
)
RETURNS TABLE (
  is_valid BOOLEAN,
  company_name TEXT,
  inviter_email TEXT,
  role TEXT,
  email TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    TRUE as is_valid,
    c.name as company_name,
    u.email as inviter_email,
    i.role as role,
    i.email as email
  FROM company_invitations i
  JOIN companies c ON i.company_id = c.id
  LEFT JOIN auth.users u ON i.inviter_id = u.id
  WHERE i.id = invitation_id
  AND i.invitation_token = token
  AND i.status = 'pending'
  AND i.expires_at > NOW();
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::TEXT;
  END IF;
END;
$$;

-- Function to expire old invitations
CREATE OR REPLACE FUNCTION expire_old_invitations()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE company_invitations
  SET status = 'expired'
  WHERE status = 'pending'
  AND expires_at < NOW();
END;
$$;

-- Create a trigger to clean up expired invitations daily
CREATE OR REPLACE FUNCTION cleanup_expired_invitations()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM expire_old_invitations();
  RETURN NEW;
END;
$$;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS trigger_cleanup_expired_invitations ON company_invitations;

-- Create trigger
CREATE TRIGGER trigger_cleanup_expired_invitations
  AFTER INSERT ON company_invitations
  EXECUTE FUNCTION cleanup_expired_invitations();

-- Add check constraint for roles
ALTER TABLE company_invitations
ADD CONSTRAINT valid_invitation_role
CHECK (role IN ('owner', 'admin', 'manager', 'member')); 