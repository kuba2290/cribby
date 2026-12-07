import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from './client';

/**
 * Utility function to initialize a Supabase stream via the API
 * This is useful for validating stream parameters before subscribing
 */
export async function initializeStream(params: {
  table: string;
  event: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  schema?: string;
}) {
  try {
    const response = await fetch('/api/supabase', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to initialize stream');
    }

    return await response.json();
  } catch (error) {
    console.error('Error initializing stream:', error);
    throw error;
  }
}

/**
 * Utility function to manually subscribe to a table
 * This is an alternative to using the hooks if you need more control
 */
export function subscribeToTable<T extends { [key: string]: any }>(params: {
  table: string;
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  schema?: string;
  callback: (payload: RealtimePostgresChangesPayload<T>) => void;
}) {
  const { table, event = '*', schema = 'public', callback } = params;
  
  const channel = supabase
    .channel(`${schema}_${table}_changes`)
    .on(
      'postgres_changes' as any,
      {
        event,
        schema,
        table,
      },
      callback
    )
    .subscribe();
    
  // Return the channel so it can be unsubscribed later
  return channel;
}

/**
 * Utility function to unsubscribe from a channel
 */
export function unsubscribe(channel: any) {
  if (channel) {
    supabase.removeChannel(channel);
  }
}
