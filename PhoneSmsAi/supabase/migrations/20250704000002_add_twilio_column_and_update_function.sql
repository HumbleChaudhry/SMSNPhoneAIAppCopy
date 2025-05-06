-- Add twilio_phone_number column and update function

-- Add the column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'companies' 
    AND column_name = 'twilio_phone_number'
  ) THEN
    ALTER TABLE public.companies ADD COLUMN twilio_phone_number TEXT;
  END IF;
END
$$;

-- Create a simple function to update the twilio_phone_number
CREATE OR REPLACE FUNCTION public.update_company_twilio_number(
  p_company_id UUID,
  p_twilio_phone_number TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_current_number TEXT;
BEGIN
  -- Get the current twilio phone number for the company
  SELECT twilio_phone_number INTO v_current_number 
  FROM public.companies 
  WHERE id = p_company_id;
  
  -- Only update if needed
  IF v_current_number IS DISTINCT FROM p_twilio_phone_number THEN
    UPDATE public.companies 
    SET twilio_phone_number = p_twilio_phone_number
    WHERE id = p_company_id;
    
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Make the function available to authenticated users
GRANT EXECUTE ON FUNCTION public.update_company_twilio_number TO authenticated; 