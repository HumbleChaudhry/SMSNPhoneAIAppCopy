-- Update chat theme defaults to include header background
update clients
set chat_theme = chat_theme || '{"headerBackground": "#007AFF"}'::jsonb
where chat_theme->>'headerBackground' is null; 