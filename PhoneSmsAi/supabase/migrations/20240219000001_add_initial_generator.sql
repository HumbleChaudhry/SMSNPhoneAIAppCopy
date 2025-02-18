-- Insert initial generator
INSERT INTO generators (
  id, 
  name, 
  client_id, 
  client_name,
  type,
  settings,
  next_run,
  company_id
) VALUES (
  '42e0a6c7-2b2b-4390-b18a-6bd02652a8dc',
  'Car Wash Reminder',
  (SELECT id FROM clients LIMIT 1),
  (SELECT name FROM clients LIMIT 1),
  'wash_reminder',
  '{"template": "default"}',
  NOW() + INTERVAL '7 days',
  (SELECT company_id FROM clients LIMIT 1)
); 