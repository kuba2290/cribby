'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

export default function TestRealtimePage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const triggerRealtimeUpdate = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/test-realtime');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to add test data');
      }
      
      setResult(data);
    } catch (err: any) {
      console.error('Error triggering realtime update:', err);
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Test Real-time Updates</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Dashboard with Real-time Updates</CardTitle>
            <CardDescription>
              Visit the dashboard to see real-time updates in action
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              The dashboard has been updated to use Supabase real-time subscriptions.
              Any changes to the call data or call volume tables will be reflected immediately.
            </p>
          </CardContent>
          <CardFooter>
            <Link href="/(marketing)/dashboard">
              <Button>View Dashboard</Button>
            </Link>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Generate Test Data</CardTitle>
            <CardDescription>
              Add random data to test real-time updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Click the button below to add random data to both the call data and call volume tables.
              This will trigger real-time updates on the dashboard.
            </p>
            
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md mb-4">
                {error}
              </div>
            )}
            
            {result && (
              <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-md mb-4">
                <p>Test data added successfully!</p>
                <p className="text-sm mt-1">Check the dashboard to see the updates.</p>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button 
              onClick={triggerRealtimeUpdate} 
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-b-transparent"></span>
                  Adding Data...
                </>
              ) : 'Add Random Data'}
            </Button>
          </CardFooter>
        </Card>
      </div>
      
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-md">
        <h2 className="text-lg font-semibold text-blue-700 mb-2">How Real-time Updates Work</h2>
        <p className="text-blue-600 mb-2">
          This implementation uses Supabase's real-time capabilities to stream data changes to your frontend.
        </p>
        <ul className="list-disc list-inside text-blue-600 space-y-1">
          <li>Changes to the database tables trigger events</li>
          <li>Your components subscribe to these events using Supabase channels</li>
          <li>When data changes, your UI updates automatically</li>
          <li>No need to manually refresh the page or poll for updates</li>
        </ul>
      </div>
    </div>
  );
}
