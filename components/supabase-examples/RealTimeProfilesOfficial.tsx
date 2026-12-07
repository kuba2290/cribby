'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { SelectProfile } from '@/db/schema/profiles-schema';

export default function RealTimeProfilesOfficial() {
  const [profiles, setProfiles] = useState<SelectProfile[]>([]);
  const [newProfile, setNewProfile] = useState<SelectProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const supabase = createClient();
    
    // Fetch initial data
    const fetchProfiles = async () => {
      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('*');
          
        if (error) {
          throw error;
        }
        
        setProfiles(data || []);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch profiles');
        console.error('Error fetching profiles:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchProfiles();
    
    // Set up real-time subscription
    const channel = supabase
      .channel('profiles_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        (payload) => {
          console.log('Change received!', payload);
          const { eventType, new: newRecord, old: oldRecord } = payload;
          
          setNewProfile(newRecord as SelectProfile);
          
          // Update the profiles state based on the event type
          setProfiles((currentProfiles) => {
            switch (eventType) {
              case 'INSERT':
                return [...currentProfiles, newRecord as SelectProfile];
                
              case 'UPDATE':
                return currentProfiles.map((profile) => 
                  profile.userId === (newRecord as SelectProfile).userId 
                    ? (newRecord as SelectProfile) 
                    : profile
                );
                
              case 'DELETE':
                return currentProfiles.filter((profile) => 
                  profile.userId !== (oldRecord as SelectProfile).userId
                );
                
              default:
                return currentProfiles;
            }
          });
        }
      )
      .subscribe();
      
    // Clean up subscription when component unmounts
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  
  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-md">
        <h2 className="text-lg font-semibold text-red-700">Error</h2>
        <p className="text-red-600">{error}</p>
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
      <h2 className="text-2xl font-bold mb-4">Real-time Profiles (Official Integration)</h2>
      
      {newProfile && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
          <h3 className="text-lg font-semibold text-green-700">New Update</h3>
          <p className="text-green-600">
            Profile for user ID "{newProfile.userId}" was just updated!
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
