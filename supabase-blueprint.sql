-- Migration: Initial setup for Let's Go Listen Chat
-- Create the chat table
CREATE TABLE IF NOT EXISTS public.chat (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    nome TEXT NOT NULL,
    mensagem TEXT NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.chat ENABLE ROW LEVEL SECURITY;

-- Create Policies
-- Allow anyone to read messages
CREATE POLICY "Allow public read access" 
ON public.chat FOR SELECT 
USING (true);

-- Allow anyone to insert messages (for this simple radio chat)
CREATE POLICY "Allow public insert access" 
ON public.chat FOR INSERT 
WITH CHECK (true);

-- Optional: Create a table for users if you decide to sync registration to Supabase later
CREATE TABLE IF NOT EXISTS public.users_registry (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    nome TEXT NOT NULL,
    apelido TEXT,
    email TEXT UNIQUE NOT NULL,
    foto TEXT
);

ALTER TABLE public.users_registry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert for registry" 
ON public.users_registry FOR INSERT 
WITH CHECK (true);
