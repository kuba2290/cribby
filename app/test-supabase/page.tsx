'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle, XCircle } from 'lucide-react';

export default function TestSupabasePage() {
  const [connectionStatus, setConnectionStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [supabaseUrl, setSupabaseUrl] = useState<string | null>(null);
  
  useEffect(() => {
    async function checkSupabaseConnection() {
      try {
        const supabase = createClient();
        
        // Store the URL (without the API key) for display
        setSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL || 'Not configured');
        
        // Test the connection with a simple query
        const { data, error } = await supabase.from('profiles').select('count').limit(1);
        
        if (error) {
          throw error;
        }
        
        setConnectionStatus('connected');
      } catch (error: any) {
        console.error('Supabase connection error:', error);
        setConnectionStatus('error');
        setErrorMessage(error.message || 'Failed to connect to Supabase');
      }
    }
    
    checkSupabaseConnection();
  }, []);
  
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Supabase Connection Test</h1>
      
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Supabase Connection Status</CardTitle>
          <CardDescription>
            Testing connection to your Supabase project
          </CardDescription>
        </CardHeader>
        <CardContent>
          {connectionStatus === 'checking' && (
            <div className="flex items-center space-x-2">
              <div className="animate-spin h-5 w-5 border-2 border-blue-500 rounded-full border-t-transparent"></div>
              <p>Checking connection to Supabase...</p>
            </div>
          )}
          
          {connectionStatus === 'connected' && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <AlertTitle className="text-green-700">Connected!</AlertTitle>
              <AlertDescription className="text-green-600">
                Successfully connected to Supabase at {supabaseUrl}
              </AlertDescription>
            </Alert>
          )}
          
          {connectionStatus === 'error' && (
            <Alert className="bg-red-50 border-red-200">
              <XCircle className="h-5 w-5 text-red-600" />
              <AlertTitle className="text-red-700">Connection Error</AlertTitle>
              <AlertDescription className="text-red-600">
                {errorMessage || 'Failed to connect to Supabase'}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter>
          <div className="text-sm text-gray-500">
            <p className="mb-2">If you're having connection issues, check:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Your .env file has the correct NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
              <li>Your Supabase project is running and accessible</li>
              <li>You've enabled real-time functionality in your Supabase dashboard</li>
            </ul>
          </div>
        </CardFooter>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Test Dashboard</CardTitle>
            <CardDescription>
              See real-time updates in action
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Visit the dashboard to see real-time updates to call data and call volume charts.
            </p>
          </CardContent>
          <CardFooter>
            <Button asChild className="w-full">
              <a href="/(marketing)/dashboard">View Dashboard</a>
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Generate Test Data</CardTitle>
            <CardDescription>
              Add test data to trigger real-time updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Use our test page to generate random data and see real-time updates in action.
            </p>
          </CardContent>
          <CardFooter>
            <Button asChild className="w-full">
              <a href="/test-realtime">Generate Test Data</a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
