-- Seed data for message templates
INSERT INTO message_templates (name, content, category, variables, is_active) VALUES
(
    'Welcome Message',
    'Hi {{client_name}}, welcome to {{company_name}}! We''re excited to have you as a client.',
    'onboarding',
    '["client_name", "company_name"]',
    true
),
(
    'Follow-up Message',
    'Hi {{client_name}}, just following up on our recent conversation. How can we help you today?',
    'follow-up',
    '["client_name"]',
    true
),
(
    'Appointment Reminder',
    'Hi {{client_name}}, this is a reminder about your appointment on {{appointment_date}} at {{appointment_time}}.',
    'reminders',
    '["client_name", "appointment_date", "appointment_time"]',
    true
),
(
    'Service Feedback',
    'Hi {{client_name}}, thank you for choosing {{company_name}}. How was your experience with our service?',
    'feedback',
    '["client_name", "company_name"]',
    true
);

-- Note: The company_id will be set by triggers or application logic when actually creating templates
-- This seed data is just for structure and testing purposes 