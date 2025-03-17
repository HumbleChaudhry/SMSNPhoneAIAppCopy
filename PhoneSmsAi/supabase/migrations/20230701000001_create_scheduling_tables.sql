-- Create scheduling tables for the app

-- Table for storing user availability
CREATE TABLE IF NOT EXISTS availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL, -- 0 = Sunday, 1 = Monday, etc.
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_day CHECK (day_of_week >= 0 AND day_of_week <= 6),
  CONSTRAINT valid_time_range CHECK (start_time < end_time)
);

-- Table for storing meeting types
CREATE TABLE IF NOT EXISTS meeting_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  duration INTEGER NOT NULL, -- duration in minutes
  color TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  requires_approval BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for storing specific unavailable dates (vacations, holidays, etc.)
CREATE TABLE IF NOT EXISTS unavailable_dates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for storing actual meetings
CREATE TABLE IF NOT EXISTS meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  meeting_type_id UUID REFERENCES meeting_types(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  meeting_time TIMESTAMPTZ NOT NULL,
  duration INTEGER NOT NULL, -- duration in minutes
  location TEXT, -- can be a physical location or virtual meeting link
  is_virtual BOOLEAN DEFAULT TRUE,
  meeting_link TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled, completed, cancelled, no_show
  notes TEXT,
  created_by TEXT, -- 'client', 'ai', or user_id
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reminder_sent BOOLEAN DEFAULT FALSE,
  calendar_event_id TEXT, -- for external calendar integration
  CONSTRAINT valid_status CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show'))
);

-- Table for storing meeting participants (for meetings with multiple attendees)
CREATE TABLE IF NOT EXISTS meeting_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  role TEXT, -- 'host', 'participant', 'observer'
  status TEXT NOT NULL DEFAULT 'pending', -- pending, confirmed, declined
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_role CHECK (role IN ('host', 'participant', 'observer')),
  CONSTRAINT valid_participant_status CHECK (status IN ('pending', 'confirmed', 'declined'))
);

-- Table for storing booking pages
CREATE TABLE IF NOT EXISTS booking_pages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  theme JSON,
  allow_self_scheduling BOOLEAN DEFAULT TRUE,
  requires_approval BOOLEAN DEFAULT FALSE,
  max_booking_days_in_advance INTEGER DEFAULT 60,
  min_notice_hours INTEGER DEFAULT 24,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for linking meeting types to booking pages
CREATE TABLE IF NOT EXISTS booking_page_meeting_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_page_id UUID REFERENCES booking_pages(id) ON DELETE CASCADE,
  meeting_type_id UUID REFERENCES meeting_types(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_page_id, meeting_type_id)
);

-- Insert default meeting types
INSERT INTO meeting_types (company_id, name, description, duration, color, is_default, requires_approval)
VALUES
  ((SELECT id FROM companies LIMIT 1), 'Quick Chat', 'A short 15-minute meeting', 15, '#4CAF50', TRUE, FALSE),
  ((SELECT id FROM companies LIMIT 1), 'Standard Meeting', 'A standard 30-minute meeting', 30, '#2196F3', FALSE, FALSE),
  ((SELECT id FROM companies LIMIT 1), 'Extended Consultation', 'An in-depth 60-minute consultation', 60, '#FF9800', FALSE, TRUE);

-- Add AI Scheduling Permissions to clients
ALTER TABLE clients ADD COLUMN IF NOT EXISTS allow_ai_scheduling BOOLEAN DEFAULT FALSE;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS scheduling_preferences JSONB DEFAULT '{}'::jsonb;

-- Functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for automatic timestamp updates
CREATE TRIGGER update_availability_updated_at
BEFORE UPDATE ON availability
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meeting_types_updated_at
BEFORE UPDATE ON meeting_types
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_unavailable_dates_updated_at
BEFORE UPDATE ON unavailable_dates
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meetings_updated_at
BEFORE UPDATE ON meetings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meeting_participants_updated_at
BEFORE UPDATE ON meeting_participants
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_booking_pages_updated_at
BEFORE UPDATE ON booking_pages
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) policies
ALTER TABLE availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE unavailable_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_page_meeting_types ENABLE ROW LEVEL SECURITY;

-- Policy for users to see their own company's data
CREATE POLICY availability_policy ON availability
  USING (true);

CREATE POLICY meeting_types_policy ON meeting_types
  USING (true);

CREATE POLICY unavailable_dates_policy ON unavailable_dates
  USING (true);

CREATE POLICY meetings_policy ON meetings
  USING (true);

CREATE POLICY meeting_participants_policy ON meeting_participants
  USING (true);

CREATE POLICY booking_pages_policy ON booking_pages
  USING (true);

CREATE POLICY booking_page_meeting_types_policy ON booking_page_meeting_types
  USING (true);

-- Create function to check if a meeting time slot is available
CREATE OR REPLACE FUNCTION is_meeting_time_available(
  p_company_id UUID,
  p_meeting_time TIMESTAMPTZ,
  p_duration INTEGER,
  p_exclude_meeting_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  meeting_end_time TIMESTAMPTZ;
  existing_meeting_count INTEGER;
  is_available BOOLEAN;
  meeting_day INTEGER;
  has_availability BOOLEAN;
BEGIN
  -- Calculate end time
  meeting_end_time := p_meeting_time + (p_duration || ' minutes')::INTERVAL;
  
  -- Check for overlapping meetings
  SELECT COUNT(*) INTO existing_meeting_count
  FROM meetings
  WHERE company_id = p_company_id
    AND status = 'scheduled'
    AND (id != p_exclude_meeting_id OR p_exclude_meeting_id IS NULL)
    AND (
      (meeting_time <= p_meeting_time AND meeting_time + (duration || ' minutes')::INTERVAL > p_meeting_time)
      OR
      (meeting_time < meeting_end_time AND meeting_time >= p_meeting_time)
    );
  
  -- Get day of week (0 = Sunday, 1 = Monday, etc.)
  meeting_day := EXTRACT(DOW FROM p_meeting_time);
  
  -- Check if there's availability for this day and time
  SELECT EXISTS (
    SELECT 1
    FROM availability
    WHERE company_id = p_company_id
      AND day_of_week = meeting_day
      AND start_time <= p_meeting_time::TIME
      AND end_time >= meeting_end_time::TIME
  ) INTO has_availability;
  
  -- Check if the date is marked as unavailable
  SELECT NOT EXISTS (
    SELECT 1
    FROM unavailable_dates
    WHERE company_id = p_company_id
      AND date = p_meeting_time::DATE
  ) AND has_availability AND existing_meeting_count = 0 INTO is_available;
  
  RETURN is_available;
END;
$$ LANGUAGE plpgsql; 