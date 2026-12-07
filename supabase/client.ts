"use client";

import { createClient } from '@supabase/supabase-js';

// These environment variables are automatically injected by Next.js
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase credentials missing. Please check your environment variables:',
    !supabaseUrl ? 'NEXT_PUBLIC_SUPABASE_URL is missing' : '',
    !supabaseAnonKey ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing' : ''
  );
}

// Create a single supabase client for interacting with your database
export const supabase = createClient(
  supabaseUrl || '',
  supabaseAnonKey || '',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    global: {
      fetch: (...args) => fetch(...args),
    },
  }
);

// Helper function to check if Supabase connection is working
export async function checkSupabaseConnection() {
  try {
    // Use a simple query that doesn't use aggregate functions
    const { data, error } = await supabase.from('call_metrics').select('id').limit(1);
    
    if (error) throw error;
    return { 
      success: true, 
      message: 'Connected to Supabase successfully' 
    };
  } catch (error: any) {
    console.error('Supabase connection error:', error);
    return { 
      success: false, 
      message: `Failed to connect to Supabase: ${error.message || 'Unknown error'}` 
    };
  }
}
