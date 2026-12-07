'use client';

import { useState, useEffect } from 'react';
import { useRealtimeSubscription } from '@/supabase/hooks';
import { initializeStream } from '@/supabase/utils';
import { SelectProfile } from '@/db/schema/profiles-schema';

export default function RealTimeProfiles() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize the stream when the component mounts
  useEffect(() => {
    const init = async () => {
      try {
        await initializeStream({
          table: 'profiles', // Using your actual profiles table
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
        });
        setIsInitialized(true);
      } catch (err: any) {
        setError(err.message || 'Failed to initialize stream');
        console.error('Error initializing stream:', err);
      }
    };

    init();
  }, []);

  // Use the real-time subscription hook to get profiles data
  const { 
    data: profiles, 
    newItem, 
    error: subscriptionError, 
    isLoading 
  } = useRealtimeSubscription<SelectProfile>({
    table: 'profiles',
    event: '*',
  });

  if (error || subscriptionError) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-md">
        <h2 className="text-lg font-semibold text-red-700">Error</h2>
        <p className="text-red-600">{error || subscriptionError}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <div className="animate-spin h-10 w-10 border-4 border-blue-500 rounded-full border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Real-time Profiles</h2>
      
      {newItem && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
          <h3 className="text-lg font-semibold text-green-700">New Update</h3>
          <p className="text-green-600">
            Profile for user ID "{newItem.userId}" was just updated!
          </p>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map((profile) => (
          <div 
            key={profile.userId} 
            className="border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <h3 className="text-xl font-semibold">User ID: {profile.userId}</h3>
            <p className="text-gray-500">
              Membership: <span className="capitalize">{profile.membership}</span>
            </p>
            {profile.stripeCustomerId && (
              <p className="text-sm text-gray-500">
                Stripe Customer: {profile.stripeCustomerId}
              </p>
            )}
            {profile.stripeSubscriptionId && (
              <p className="text-sm text-gray-500">
                Subscription: {profile.stripeSubscriptionId}
              </p>
            )}
            <div className="mt-2 text-sm text-gray-400">
              Created: {new Date(profile.createdAt).toLocaleString()}
            </div>
            <div className="text-sm text-gray-400">
              Updated: {new Date(profile.updatedAt).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
      
      {profiles.length === 0 && (
        <div className="text-center p-8 text-gray-500">
          No profiles found. Add some to see real-time updates!
        </div>
      )}
    </div>
  );
}
