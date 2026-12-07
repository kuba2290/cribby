import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/supabase/client';
// This endpoint will be used to initialize a Supabase stream
export async function POST(request: NextRequest) {
  try {
    const { table, event, schema = 'public' } = await request.json();
    
    // Validate required parameters
    if (!table || !event) {
      return NextResponse.json(
        { error: 'Missing required parameters: table and event' },
        { status: 400 }
      );
    }
    
    // Initialize the subscription (this is just for validation, actual subscription happens client-side)
    const validEvents = ['INSERT', 'UPDATE', 'DELETE', '*'];
    if (!validEvents.includes(event)) {
      return NextResponse.json(
        { error: `Invalid event type. Must be one of: ${validEvents.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Check if the table exists
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .limit(1);
      
    if (error) {
      return NextResponse.json(
        { error: `Error accessing table: ${error.message}` },
        { status: 400 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: `Stream initialized for ${schema}.${table} with event: ${event}`,
    });
  } catch (error) {
    console.error('Error initializing stream:', error);
    return NextResponse.json(
      { error: 'Failed to initialize stream' },
      { status: 500 }
    );
  }
}
