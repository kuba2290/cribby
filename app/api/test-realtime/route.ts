import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

// Force dynamic rendering to fix the 'cookies' usage error
export const dynamic = 'force-dynamic';

// Helper to generate random phone numbers
function generateRandomPhoneNumber() {
  return `+1${Math.floor(Math.random() * 9000000000) + 1000000000}`;
}

// Helper to generate random dates
function generateRandomDate() {
  const start = new Date('2025-01-01');
  const end = new Date('2025-02-01');
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime())).toISOString().split('T')[0];
}

// Helper to generate random status
function generateRandomStatus() {
  const statuses = ['Active', 'Inactive', 'Pending'];
  return statuses[Math.floor(Math.random() * statuses.length)];
}

export async function GET(request: Request) {
  try {
    const supabase = createClient();
    
    // Add a new call data record
    const { data: callData, error: callDataError } = await supabase
      .from('call_data')
      .insert([
        {
          Phone_Number: generateRandomPhoneNumber(),
          Duration: Math.floor(Math.random() * 500) + 60,
          Appointment: new Date(Date.now() + 86400000 * Math.floor(Math.random() * 14)).toISOString(),
          flag: ['Important', 'Follow-up', 'New Lead', 'Complaint', 'VIP Client'][Math.floor(Math.random() * 5)],
          rating: `$${(Math.random() * 500).toFixed(2)}`,
          status: generateRandomStatus()
        }
      ]);
    
    if (callDataError) {
      console.error('Error inserting call data:', callDataError);
    }
    
    // Add a new call volume record
    const { data: volumeData, error: volumeError } = await supabase
      .from('call_volume')
      .insert([
        {
          date: generateRandomDate(),
          desktop: Math.floor(Math.random() * 500) + 50,
          mobile: Math.floor(Math.random() * 400) + 100
        }
      ]);
    
    if (volumeError) {
      console.error('Error inserting volume data:', volumeError);
    }
    
    return NextResponse.json({
      success: true,
      message: 'Test data added successfully',
      callData,
      volumeData
    });
  } catch (error) {
    console.error('Error in test-realtime API:', error);
    return NextResponse.json(
      { error: 'Failed to add test data' },
      { status: 500 }
    );
  }
}
