import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Force dynamic rendering to fix server-side rendering errors
export const dynamic = 'force-dynamic';

// Create a direct Supabase client with the service role key
const createDirectClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable');
  }

  if (!supabaseServiceKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable');
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    },
    global: {
      fetch: (url, options) => {
        // Log the request for debugging
        console.log(`Fetching from Supabase: ${url}`);
        return fetch(url, {
          ...options,
          // Add any custom fetch options here if needed
        });
      }
    }
  });
};

export async function GET(request: Request) {
  try {
    // Log environment variables (without exposing the actual keys)
    console.log('Environment check:', {
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasServiceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      nodeEnv: process.env.NODE_ENV,
      // Include partial values for debugging (first 4 chars only)
      supabaseUrlPrefix: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 4) || 'none',
      serviceRoleKeyPrefix: process.env.SUPABASE_SERVICE_ROLE_KEY?.substring(0, 4) || 'none'
    });
    
    // Parse the URL to get query parameters
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    console.log('Fetching call metrics with date range:', { startDate, endDate });
    
    // Otherwise, try to fetch from Supabase
    try {
      // Create a direct client
      const supabaseAdmin = createDirectClient();
      
      // IMPORTANT: ALWAYS FETCH ALL RECORDS
      // We're disabling date filtering completely to ensure all records are always returned
      console.log('⚠️ IMPORTANT: Date filtering is disabled - fetching ALL records');
      
      // Build the query to fetch all records
      let query = supabaseAdmin.from('call_metrics').select('*');
      
      // Log the date range for reference, but don't apply it
      if (startDate && endDate) {
        console.log(`Note: Date range ${startDate} to ${endDate} is being ignored to ensure all records are returned`);
      }
      
      // Execute the query
      console.log('Executing Supabase query...');
      const { data, error } = await query;
      
      if (error) {
        throw error;
      }
      
      // Log each record for debugging
      console.log(`Successfully fetched ${data?.length || 0} call metrics records from Supabase`);
      if (data && data.length > 0) {
        console.log('Call records summary:');
        data.forEach((record, index) => {
          console.log(`Record ${index + 1}:`, {
            id: record.id,
            created_at: record.created_at,
            startTime: record.startTime,
            callType: record.callType,
            User_Id: record.User_Id?.substring(0, 8) || 'none'
          });
        });
      }
      
      return NextResponse.json({ data: data || [] });
    } catch (supabaseError: any) {
      console.error('Error fetching from Supabase:', supabaseError);
      
      // Return a proper error response instead of falling back to mock data
      return NextResponse.json(
        { 
          error: 'Failed to connect to Supabase',
          message: supabaseError.message,
          details: 'Please check your Supabase connection and credentials'
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Unexpected error in call metrics API:', error);
    return NextResponse.json(
      { 
        error: 'An unexpected error occurred',
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

// Add a subscription endpoint for real-time updates
export async function POST(request: Request) {
  try {
    // Always fetch from Supabase as requested by the user
    try {
      // Create a direct client
      const supabaseAdmin = createDirectClient();
      
      console.log('Fetching recent call metrics from Supabase');
      
      // This endpoint will be used to manually check for updates
      // since we can't directly proxy the Supabase real-time subscription
      const { data, error } = await supabaseAdmin
        .from('call_metrics')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) {
        throw error;
      }
      
      console.log(`Successfully fetched ${data?.length || 0} recent call metrics records from Supabase`);
      return NextResponse.json({ data: data || [] });
    } catch (supabaseError: any) {
      console.error('Error fetching from Supabase:', supabaseError);
      
      // Return a proper error response instead of falling back to mock data
      return NextResponse.json(
        { 
          error: 'Failed to connect to Supabase',
          message: supabaseError.message,
          details: 'Please check your Supabase connection and credentials'
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Unexpected error in call metrics API:', error);
    return NextResponse.json(
      { 
        error: 'An unexpected error occurred',
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
