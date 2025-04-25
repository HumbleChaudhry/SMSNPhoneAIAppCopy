-- Add a function to find incoming calls bypassing RLS
CREATE OR REPLACE FUNCTION public.find_incoming_calls(user_id_param uuid)
RETURNS SETOF call_logs
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT *
  FROM call_logs
  WHERE 
    user_id = user_id_param AND
    status = 'ringing' AND
    direction = 'inbound'
  ORDER BY created_at DESC
  LIMIT 5;
$$;

-- Grant execution permissions
GRANT EXECUTE ON FUNCTION public.find_incoming_calls(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.find_incoming_calls(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.find_incoming_calls(uuid) TO service_role; 