-- Add a function to normalize phone numbers
CREATE OR REPLACE FUNCTION normalize_phone_number(phone text) 
RETURNS text AS $$
DECLARE
  digits text;
BEGIN
  -- Remove all non-digits
  digits := regexp_replace(phone, '\D', '', 'g');
  
  -- If it's a 10-digit number
  IF length(digits) = 10 THEN
    RETURN '+1' || digits;
  -- If it's an 11-digit number starting with 1
  ELSIF length(digits) = 11 AND left(digits, 1) = '1' THEN
    RETURN '+' || digits;
  -- If it already has + prefix
  ELSIF left(phone, 1) = '+' THEN
    RETURN phone;
  ELSE
    RETURN '+' || digits;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Add normalized_phone column to clients
ALTER TABLE clients ADD COLUMN normalized_phone text;

-- Update existing clients with normalized phone numbers
UPDATE clients 
SET normalized_phone = normalize_phone_number(phone);

-- Add trigger to keep normalized_phone in sync
CREATE OR REPLACE FUNCTION update_normalized_phone()
RETURNS TRIGGER AS $$
BEGIN
  NEW.normalized_phone := normalize_phone_number(NEW.phone);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER normalize_phone_on_insert_update
  BEFORE INSERT OR UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_normalized_phone();

-- Add index for faster lookups
CREATE INDEX idx_clients_normalized_phone ON clients(normalized_phone); 