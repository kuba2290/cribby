import { NextResponse } from 'next/server';

// Force dynamic rendering to fix server-side rendering errors
export const dynamic = 'force-dynamic';

export async function GET() {
  // Check environment variables (without exposing actual values)
  const envStatus = {
    hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    hasSupabaseAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    hasServiceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    nodeEnv: process.env.NODE_ENV,
    // Include partial values for debugging (first 4 chars only)
    supabaseUrlPrefix: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 4) || 'none',
    serviceRoleKeyPrefix: process.env.SUPABASE_SERVICE_ROLE_KEY?.substring(0, 4) || 'none'
  };

  return NextResponse.json(envStatus);
}
