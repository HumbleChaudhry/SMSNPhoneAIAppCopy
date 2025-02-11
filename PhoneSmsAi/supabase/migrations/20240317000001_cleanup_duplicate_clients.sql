-- Function to merge duplicate clients
CREATE OR REPLACE FUNCTION merge_duplicate_clients() 
RETURNS void AS $$
DECLARE
    phone_number text;
    primary_client_id uuid;
    duplicate_client record;
BEGIN
    -- Get all normalized phone numbers that have multiple clients
    FOR phone_number IN 
        SELECT normalized_phone 
        FROM clients 
        GROUP BY normalized_phone 
        HAVING COUNT(*) > 1
    LOOP
        -- Get the first non-Unknown client or the first client if all are Unknown
        SELECT id INTO primary_client_id 
        FROM clients 
        WHERE normalized_phone = phone_number 
        ORDER BY 
            CASE WHEN name LIKE 'Unknown%' THEN 1 ELSE 0 END,
            created_at 
        LIMIT 1;

        -- Update messages from duplicate clients
        FOR duplicate_client IN
            SELECT id
            FROM clients 
            WHERE normalized_phone = phone_number 
            AND id <> primary_client_id  -- Use <> for UUID comparison
        LOOP
            -- Move messages to primary client
            UPDATE messages 
            SET client_id = primary_client_id 
            WHERE client_id = duplicate_client.id;

            -- Delete duplicate client
            DELETE FROM clients WHERE id = duplicate_client.id;
        END LOOP;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Run the cleanup
SELECT merge_duplicate_clients(); 