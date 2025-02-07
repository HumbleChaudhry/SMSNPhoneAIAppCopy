-- Create message_templates table
CREATE TABLE IF NOT EXISTS message_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT,
    variables JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT true
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    template_id UUID REFERENCES message_templates(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    direction TEXT NOT NULL DEFAULT 'outbound',
    twilio_sid TEXT,
    twilio_status TEXT,
    scheduled_for TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes
CREATE INDEX idx_messages_company_id ON messages(company_id);
CREATE INDEX idx_messages_client_id ON messages(client_id);
CREATE INDEX idx_messages_template_id ON messages(template_id);
CREATE INDEX idx_messages_status ON messages(status);
CREATE INDEX idx_messages_scheduled_for ON messages(scheduled_for);
CREATE INDEX idx_messages_twilio_sid ON messages(twilio_sid);
CREATE INDEX idx_message_templates_company_id ON message_templates(company_id);

-- Enable RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for message_templates
CREATE POLICY "Users can view their company's templates"
    ON message_templates FOR SELECT
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can create templates for their company"
    ON message_templates FOR INSERT
    WITH CHECK (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can update their company's templates"
    ON message_templates FOR UPDATE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ))
    WITH CHECK (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can delete their company's templates"
    ON message_templates FOR DELETE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

-- RLS Policies for messages
CREATE POLICY "Users can view their company's messages"
    ON messages FOR SELECT
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can create messages for their company"
    ON messages FOR INSERT
    WITH CHECK (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can update their company's messages"
    ON messages FOR UPDATE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ))
    WITH CHECK (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can delete their company's messages"
    ON messages FOR DELETE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

-- Create triggers for updated_at
CREATE TRIGGER update_message_templates_updated_at
    BEFORE UPDATE ON message_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column(); 