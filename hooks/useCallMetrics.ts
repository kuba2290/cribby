import { useState, useEffect } from 'react';
import { format } from 'date-fns';

export type CallMetric = {
  created_at: string;
  User_Id: string;
  callType: string;
  callCost: number;
  startTime: string;
  duration: number;
  phoneNumber: string;
  customerNumber: string;
  dialogueTranscript: string;
  sessionId: string;
  appointmentBooked?: boolean;
  summary?: string;
  sentiment?: string;
  id?: string;
  [key: string]: any;
}

interface UseCallMetricsOptions {
  startDate?: Date;
  endDate?: Date;
  refreshInterval?: number; // in milliseconds, for polling
  debug?: boolean; // Enable additional debug logging
}

// Global cache to ensure consistent data across components
let globalCache: {
  data: CallMetric[] | null;
  timestamp: number;
  source: 'api' | 'mock' | 'error';
} = {
  data: null,
  timestamp: 0,
  source: 'api'
};

// Cache expiry time (5 seconds)
const CACHE_EXPIRY_MS = 5000;

export function useCallMetrics({ 
  startDate, 
  endDate, 
  refreshInterval = 30000, // Default to 30 seconds
  debug = false
}: UseCallMetricsOptions = {}) {
  const [data, setData] = useState<CallMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [dataSource, setDataSource] = useState<'api' | 'mock' | 'cache' | 'error'>('api');

  const fetchCallMetrics = async () => {
    try {
      if (isInitialLoad) {
        setIsLoading(true);
      }
      
      // Check if we can use the global cache
      const now = Date.now();
      const isCacheValid = globalCache.data && 
                         (now - globalCache.timestamp < CACHE_EXPIRY_MS);
      
      // Use cached data if valid and no date filters have changed
      if (isCacheValid && globalCache.data) {
        if (debug) {
          console.log('Using cached call metrics data', {
            cacheAge: (now - globalCache.timestamp) / 1000 + 's',
            records: globalCache.data.length,
            source: globalCache.source
          });
        }
        
        setData([...globalCache.data]); // Create a new array to avoid reference issues
        setDataSource('cache');
        setError(null);
        
        // Still proceed with the fetch in the background to update the cache
      }
      
      // Build the URL with query parameters if dates are provided
      let url = '/api/call-metrics';
      if (startDate && endDate) {
        const formattedStartDate = format(startDate, 'yyyy-MM-dd');
        const formattedEndDate = format(endDate, 'yyyy-MM-dd');
        url += `?startDate=${formattedStartDate}&endDate=${formattedEndDate}`;
      }
      
      if (debug) {
        console.log(`Fetching call metrics from ${url}`);
      }
      
      const response = await fetch(url);
      
      if (!response.ok) {
        // Try to parse the error response
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          // If we can't parse the JSON, use the status text
          throw new Error(`API error: ${response.status} ${response.statusText}`);
        }
        
        // Use the error message from the API if available
        if (errorData && errorData.error) {
          const errorDetails = errorData.details || errorData.message || '';
          throw new Error(`${errorData.error}${errorDetails ? ': ' + errorDetails : ''}`);
        } else {
          throw new Error(`API error: ${response.status}`);
        }
      }
      
      const result = await response.json();
      
      if (!result.data) {
        throw new Error('Invalid response format: missing data property');
      }
      
      // Check if we received mock data
      const isMockData = result._mockData === true;
      if (isMockData) {
        console.warn('⚠️ Using mock data instead of real Supabase data');
        setDataSource('mock');
      } else {
        setDataSource('api');
      }
      
      // Update the global cache
      globalCache = {
        data: result.data,
        timestamp: Date.now(),
        source: isMockData ? 'mock' : 'api'
      };
      
      console.log(`Received ${result.data.length} records from API, processing...`);
      
      // Log all records before processing
      if (debug) {
        console.log('Records before processing:');
        result.data.forEach((record: CallMetric, index: number) => {
          console.log(`Record ${index + 1}:`, {
            id: record.id,
            created_at: record.created_at,
            startTime: record.startTime,
            callType: record.callType,
            dateObj: new Date(record.startTime || record.created_at).toString()
          });
        });
      }
      
      // Apply client-side date filtering
      let filteredData = [...result.data];
      
      if (startDate && endDate) {
        // Convert dates to midnight for comparison (to include the full day)
        const startDateTime = new Date(startDate);
        startDateTime.setHours(0, 0, 0, 0);
        
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        
        if (debug) {
          console.log(`Applying client-side date filter: ${startDateTime.toISOString()} to ${endDateTime.toISOString()}`);
        }
        
        // Filter records by date
        filteredData = filteredData.filter(record => {
          const recordDate = new Date(record.startTime || record.created_at);
          return recordDate >= startDateTime && recordDate <= endDateTime;
        });
        
        if (debug) {
          console.log(`Date filtering: ${result.data.length} records -> ${filteredData.length} records`);
        }
      } else if (debug) {
        console.log('No date filtering applied - showing all records');
        console.log(`Total records being displayed: ${filteredData.length}`);
      }
      
      // Sort data consistently by date (newest first) before setting state
      const sortedData = [...filteredData].sort((a, b) => {
        const dateA = new Date(a.startTime || a.created_at);
        const dateB = new Date(b.startTime || b.created_at);
        return dateB.getTime() - dateA.getTime();
      });
      
      // Log all records after sorting
      if (debug) {
        console.log('Records after sorting:');
        sortedData.forEach((record: CallMetric, index: number) => {
          console.log(`Record ${index + 1}:`, {
            id: record.id,
            created_at: record.created_at,
            startTime: record.startTime,
            callType: record.callType,
            dateObj: new Date(record.startTime || record.created_at).toString()
          });
        });
      }
      
      console.log(`Processed ${sortedData.length} records, updating state...`);
      setData(sortedData);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching call metrics:', err);
      
      // Provide helpful error messages based on common issues
      if (err.message.includes('Failed to fetch')) {
        setError('Network error: Could not connect to the API. Please check your internet connection and ensure the server is running.');
      } else if (err.message.includes('500')) {
        setError('Server error: The API encountered an internal error. Please check that all environment variables are properly set in Vercel, especially SUPABASE_SERVICE_ROLE_KEY.');
      } else {
        setError(`Error: ${err.message}`);
      }
      
      setDataSource('error');
      
      // Update the global cache to indicate an error
      globalCache.source = 'error';
    } finally {
      if (isInitialLoad) {
        setIsLoading(false);
        setIsInitialLoad(false);
      }
    }
  };

  // Fetch data initially and whenever dates change
  useEffect(() => {
    // Reset loading state when date range changes
    setIsLoading(true);
    setIsInitialLoad(true);
    
    // Force cache invalidation when date range changes
    if (startDate || endDate) {
      globalCache.timestamp = 0; // Invalidate cache on date range change
      if (debug) {
        console.log('Date range changed, invalidating cache and fetching new data');
        console.log(`New date range: ${startDate?.toISOString() || 'none'} to ${endDate?.toISOString() || 'none'}`);
      }
    }
    
    // Immediate fetch
    fetchCallMetrics();
    
    // Set up polling if requested
    if (refreshInterval > 0) {
      const intervalId = setInterval(fetchCallMetrics, refreshInterval);
      
      // Clean up interval on unmount
      return () => clearInterval(intervalId);
    }
    
    return undefined;
  }, [startDate, endDate, refreshInterval]);

  return { 
    data, 
    isLoading, 
    error, 
    refetch: fetchCallMetrics,
    dataSource // Expose the data source for debugging
  };
}
