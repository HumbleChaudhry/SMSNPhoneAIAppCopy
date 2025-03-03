-- Enable vector extension if not already enabled
create extension if not exists vector;

-- Create table for knowledge embeddings
create table if not exists company_knowledge_embeddings (
  id bigint generated always as identity primary key,
  company_id uuid references companies(id) on delete cascade,
  chunk_text text not null,
  embedding vector(1536) not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create vector index
create index if not exists company_knowledge_embeddings_embedding_idx 
on company_knowledge_embeddings 
using ivfflat (embedding vector_cosine_ops)
with (lists = 100);

-- Create similarity search function
create or replace function match_company_knowledge(
  query_embedding vector(1536),
  company_id uuid,
  match_threshold float,
  match_count int
)
returns table (
  id bigint,
  chunk_text text,
  similarity float,
  metadata jsonb
)
language plpgsql
as $$
begin
  return query
  select
    ke.id,
    ke.chunk_text,
    1 - (ke.embedding <=> query_embedding) as similarity,
    ke.metadata
  from company_knowledge_embeddings ke
  where ke.company_id = match_company_knowledge.company_id
  and 1 - (ke.embedding <=> query_embedding) > match_threshold
  order by ke.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Add indexes for performance
create index if not exists company_knowledge_embeddings_company_id_idx 
on company_knowledge_embeddings(company_id);

create index if not exists company_knowledge_embeddings_created_at_idx 
on company_knowledge_embeddings(created_at); 