# SMS Webhook Documentation

## Overview

This document explains how the SMS webhook system works, especially focusing on how we bypass Row Level Security (RLS) for serverless functions.

## Incoming Message Webhook

The webhook at `/api/webhook/incoming-message.ts` handles incoming SMS messages from Twilio. It performs the following actions:

1. Validates Twilio's signature
2. Checks for duplicate messages
3. Looks up the client by phone number
4. Processes and stores the incoming message
5. Generates an AI response
6. Sends the response back to the user

## Security Definer Functions

To bypass RLS restrictions in serverless functions, we use SQL functions with `SECURITY DEFINER` privileges.

### Why We Need This

Webhook functions run in a serverless environment without a traditional user session. The standard RLS policies would block these functions from accessing the necessary data.

### Implemented Functions

We have implemented two key security definer functions:

1. `find_company_by_id`: Looks up a company by ID

   ```sql
   CREATE OR REPLACE FUNCTION public.find_company_by_id(company_id_param uuid)
   RETURNS TABLE (
     id uuid,
     name text,
     -- other fields
   )
   LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public
   AS $$
   BEGIN
     RETURN QUERY
     SELECT c.*
     FROM companies c
     WHERE c.id = company_id_param;
   END;
   $$;
   ```

2. `find_active_company`: Finds any active company in the system
   ```sql
   CREATE OR REPLACE FUNCTION public.find_active_company()
   RETURNS TABLE (
     id uuid,
     name text,
     -- other fields
   )
   LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public
   AS $$
   BEGIN
     RETURN QUERY
     SELECT c.*
     FROM companies c
     WHERE c.status = 'active'
     LIMIT 1;
   END;
   $$;
   ```

## Implementation in Code

In the webhook code, we use these functions as follows:

```typescript
// Looking up a company by ID
const { data: companyFromFunction, error: functionError } = await supabase
  .rpc('find_company_by_id', { company_id_param: clientData.company_id })
  .single();

// Finding any active company
const { data: activeCompany, error: activeCompanyError } = await supabase
  .rpc('find_active_company')
  .single();
```

## Handling Unknown Clients

When a message comes from an unknown phone number, we:

1. Try to look up the company based on the Twilio number that received the message
2. If that fails, we use the `find_active_company` function to find any active company
3. We create a placeholder client ID using the format `unknown-{phone}` for tracking

## Error Handling & Fallbacks

The system includes multiple fallback mechanisms:

1. Try security definer functions first
2. Fall back to direct queries if the RPC fails
3. Provide detailed error messages for troubleshooting

## Deployment

To deploy new migrations containing security definer functions:

1. Add migration files to `supabase/migrations/`
2. Run the deployment script: `./deploy-migrations.sh`

## TypeScript Typing

We've defined proper TypeScript types for the returned data:

```typescript
type Company = {
  id: string;
  name: string;
  phone?: string;
  // other fields
};
```

This ensures type safety when working with the retrieved data.
