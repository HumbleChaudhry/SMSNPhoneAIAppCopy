-- Create company_invitations table to manage invitations to join companies
CREATE TABLE IF NOT EXISTS company_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    inviter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
    email TEXT NOT NULL,
    name TEXT,
    role TEXT DEFAULT 'member' NOT NULL,
    token TEXT NOT NULL UNIQUE,
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days') NOT NULL,
    accepted_at TIMESTAMPTZ,
    accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes for faster lookups
CREATE INDEX idx_company_invitations_company_id ON company_invitations(company_id);
CREATE INDEX idx_company_invitations_email ON company_invitations(email);
CREATE INDEX idx_company_invitations_token ON company_invitations(token);
CREATE INDEX idx_company_invitations_status ON company_invitations(status);

-- Enable RLS on the company_invitations table
ALTER TABLE company_invitations ENABLE ROW LEVEL SECURITY;

-- RLS policies for company_invitations
-- Policy for viewing: Company members can view invitations for their companies
CREATE POLICY "Company members can view invitations" 
    ON company_invitations FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_invitations.company_id
            AND user_id = auth.uid()
        )
    );

-- Policy for inserting: Only company owners or admins can create invitations
CREATE POLICY "Company owners and admins can create invitations" 
    ON company_invitations FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_invitations.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
    );

-- Policy for updating: Updatable by owners, admins, or the invited user
CREATE POLICY "Company owners, admins, or invitees can update invitations" 
    ON company_invitations FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_invitations.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
        OR
        email = (
            SELECT email FROM auth.users
            WHERE id = auth.uid()
        )
    );

-- Policy for deleting: Only company owners or admins can delete invitations
CREATE POLICY "Company owners and admins can delete invitations" 
    ON company_invitations FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_invitations.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
    );

-- Create function to generate invitation tokens
CREATE OR REPLACE FUNCTION generate_invitation_token()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    token TEXT;
    taken BOOLEAN;
BEGIN
    LOOP
        -- Generate a random token (32 characters)
        token := encode(gen_random_bytes(16), 'hex');
        
        -- Check if token already exists
        SELECT EXISTS (
            SELECT 1 FROM company_invitations 
            WHERE company_invitations.token = token
        ) INTO taken;
        
        -- Exit loop if token is unique
        EXIT WHEN NOT taken;
    END LOOP;
    
    RETURN token;
END;
$$;

-- Add trigger to automatically generate invitation tokens
CREATE OR REPLACE FUNCTION set_invitation_token()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.token IS NULL THEN
        NEW.token := generate_invitation_token();
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER before_insert_company_invitation
    BEFORE INSERT ON company_invitations
    FOR EACH ROW
    EXECUTE FUNCTION set_invitation_token();

-- Add company verification fields to companies table
ALTER TABLE companies 
    ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    ADD COLUMN IF NOT EXISTS verification_details JSONB DEFAULT '{}'::jsonb;

-- Create function to handle company verification using external API
CREATE OR REPLACE FUNCTION verify_company(
    company_id UUID,
    company_name TEXT,
    company_address TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    -- In a real implementation, you would call an external API here
    -- For now, we'll simulate verification with basic validation
    
    -- Simplified verification logic (in production, call an actual API)
    IF company_name IS NULL OR company_name = '' THEN
        result := jsonb_build_object(
            'success', false,
            'message', 'Company name is required',
            'verified', false
        );
    ELSIF length(company_name) < 3 THEN
        result := jsonb_build_object(
            'success', false,
            'message', 'Company name is too short',
            'verified', false
        );
    ELSE
        -- "Verified" - in production this would check with a business registry API
        result := jsonb_build_object(
            'success', true,
            'message', 'Company verification successful',
            'verified', true,
            'metadata', metadata
        );
        
        -- Update company record
        UPDATE companies
        SET 
            verified = true,
            verification_status = 'verified',
            verification_details = result
        WHERE id = company_id;
    END IF;
    
    RETURN result;
END;
$$;

-- Add trigger for new companies to ensure user_id is set
CREATE OR REPLACE FUNCTION ensure_company_user_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Always set the user_id to the current authenticated user
    NEW.user_id := auth.uid();
    
    -- Initialize verification as pending
    NEW.verification_status := 'pending';
    
    RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS before_insert_company ON companies;
CREATE TRIGGER before_insert_company
    BEFORE INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION ensure_company_user_id();

-- Create function to auto-create company_members entry for new company owner
CREATE OR REPLACE FUNCTION auto_add_company_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- When a new company is created, add the creator as an owner
    INSERT INTO company_members (
        company_id,
        user_id,
        role
    ) VALUES (
        NEW.id,
        NEW.user_id,
        'owner'
    );
    
    RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS after_insert_company ON companies;
CREATE TRIGGER after_insert_company
    AFTER INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION auto_add_company_owner();

-- Create function to process an invitation acceptance
CREATE OR REPLACE FUNCTION accept_company_invitation(
    invitation_token TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_invitation company_invitations;
    v_user_id UUID;
    v_user_email TEXT;
    v_result JSONB;
BEGIN
    -- Get the current user
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Authentication required'
        );
    END IF;
    
    -- Get user email
    SELECT email INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id;
    
    -- Find the invitation
    SELECT * INTO v_invitation
    FROM company_invitations
    WHERE token = invitation_token
    AND status = 'pending';
    
    -- Check if invitation exists
    IF v_invitation.id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Invalid or expired invitation'
        );
    END IF;
    
    -- Check if invitation has expired
    IF v_invitation.expires_at < NOW() THEN
        UPDATE company_invitations
        SET status = 'expired'
        WHERE id = v_invitation.id;
        
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Invitation has expired'
        );
    END IF;
    
    -- Check if the email matches (optional but recommended security check)
    IF v_invitation.email != v_user_email AND v_invitation.email IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'This invitation was sent to a different email address'
        );
    END IF;
    
    -- Check if user is already a member
    IF EXISTS (
        SELECT 1 FROM company_members
        WHERE company_id = v_invitation.company_id
        AND user_id = v_user_id
    ) THEN
        -- Update invitation status
        UPDATE company_invitations
        SET 
            status = 'accepted',
            accepted_at = NOW(),
            accepted_by = v_user_id
        WHERE id = v_invitation.id;
        
        RETURN jsonb_build_object(
            'success', true,
            'message', 'You are already a member of this company',
            'company_id', v_invitation.company_id
        );
    END IF;
    
    -- Add user to company_members
    INSERT INTO company_members (
        company_id,
        user_id,
        role
    ) VALUES (
        v_invitation.company_id,
        v_user_id,
        v_invitation.role
    );
    
    -- Update invitation status
    UPDATE company_invitations
    SET 
        status = 'accepted',
        accepted_at = NOW(),
        accepted_by = v_user_id
    WHERE id = v_invitation.id;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Successfully joined company',
        'company_id', v_invitation.company_id,
        'role', v_invitation.role
    );
END;
$$; 