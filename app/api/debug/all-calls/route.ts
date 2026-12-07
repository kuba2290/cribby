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
    }
  });
};

export async function GET() {
  try {
    console.log('Debug endpoint: Fetching ALL call metrics without filtering');
    
    // Create a direct client
    const supabaseAdmin = createDirectClient();
    
    // Query all records without any filtering
    const { data, error } = await supabaseAdmin
      .from('call_metrics')
      .select('*');
    
    if (error) {
      throw error;
    }
    
    // Log detailed information about each record
    console.log(`Found ${data?.length || 0} total call metrics records in Supabase`);
    if (data && data.length > 0) {
      console.log('All call records:');
      data.forEach((record, index) => {
        console.log(`Record ${index + 1}:`, {
          id: record.id,
          created_at: record.created_at,
          startTime: record.startTime,
          callType: record.callType,
          User_Id: record.User_Id?.substring(0, 8) || 'none',
          // Include all fields to help identify why a record might be filtered out
          allFields: Object.keys(record)
        });
      });
    }
    
    return NextResponse.json({ 
      total: data?.length || 0,
      data: data || [] 
    });
  } catch (error: any) {
    console.error('Error in debug endpoint:', error);
    return NextResponse.json(
      { 
        error: 'An error occurred',
        message: error.message
      },
      { status: 500 }
    );
  }
}
