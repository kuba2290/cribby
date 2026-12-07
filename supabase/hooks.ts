import { useState, useEffect } from 'react';
import { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from './client';

type SupabaseEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*';

interface UseRealtimeSubscriptionOptions {
  table: string;
  event?: SupabaseEvent;
  schema?: string;
  filter?: string;
  filterValue?: any;
}

/**
 * A hook for subscribing to Supabase real-time updates
 */
export function useRealtimeSubscription<T extends { [key: string]: any }>({
  table,
  event = '*',
  schema = 'public',
  filter,
  filterValue,
}: UseRealtimeSubscriptionOptions) {
  const [data, setData] = useState<T[]>([]);
  const [newItem, setNewItem] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [subscription, setSubscription] = useState<RealtimeChannel | null>(null);

  // Initial data fetch
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      try {
        let query = supabase.from(table).select('*');

        if (filter && filterValue !== undefined) {
          query = query.eq(filter, filterValue);
        }

        const { data: initialData, error: fetchError } = await query;

        if (fetchError) {
          throw fetchError;
        }

        setData(initialData || []);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch initial data');
        console.error('Error fetching initial data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInitialData();
  }, [table, filter, filterValue]);

  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel(`${schema}_${table}_changes`)
      .on(
        'postgres_changes' as any,
        {
          event,
          schema,
          table,
        },
        (payload: RealtimePostgresChangesPayload<T>) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;

          setNewItem(newRecord as T);

          // Update the data state based on the event type
          setData((currentData) => {
            switch (eventType) {
              case 'INSERT':
                // Only add if it matches our filter criteria
                if (filter && filterValue !== undefined) {
                  if ((newRecord as any)[filter] === filterValue) {
                    return [...currentData, newRecord as T];
                  }
                  return currentData;
                }
                return [...currentData, newRecord as T];

              case 'UPDATE':
                return currentData.map((item) => 
                  (item as any).id === (newRecord as any).id ? (newRecord as T) : item
                );

              case 'DELETE':
                return currentData.filter((item) => 
                  (item as any).id !== (oldRecord as any).id
                );

              default:
                return currentData;
            }
          });
        }
      )
      .subscribe();

    setSubscription(channel);

    // Cleanup subscription on unmount
    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [table, event, schema, filter, filterValue]);

  return { data, newItem, error, isLoading, subscription };
}

/**
 * A hook for subscribing to a specific row in a Supabase table
 */
export function useRealtimeRow<T extends { [key: string]: any }>({
  table,
  schema = 'public',
  rowId,
}: {
  table: string;
  schema?: string;
  rowId: string | number;
}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [subscription, setSubscription] = useState<RealtimeChannel | null>(null);

  // Initial data fetch
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      try {
        const { data: initialData, error: fetchError } = await supabase
          .from(table)
          .select('*')
          .eq('id', rowId)
          .single();

        if (fetchError) {
          throw fetchError;
        }

        setData(initialData);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch row data');
        console.error('Error fetching row data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (rowId) {
      fetchInitialData();
    }
  }, [table, rowId]);

  // Set up real-time subscription
  useEffect(() => {
    if (!rowId) return;

    const channel = supabase
      .channel(`${schema}_${table}_row_${rowId}`)
      .on(
        'postgres_changes' as any,
        {
          event: '*',
          schema,
          table,
          filter: `id=eq.${rowId}`,
        },
        (payload: RealtimePostgresChangesPayload<T>) => {
          const { eventType, new: newRecord } = payload;

          if (eventType === 'UPDATE') {
            setData(newRecord as T);
          } else if (eventType === 'DELETE') {
            setData(null);
          }
        }
      )
      .subscribe();

    setSubscription(channel);

    // Cleanup subscription on unmount
    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [table, schema, rowId]);

  return { data, error, isLoading, subscription };
}
