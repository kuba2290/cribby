"use client";

import { useState, useEffect } from 'react';
import { useRealtimeSubscription } from '@/supabase/hooks';
import { initializeStream } from '@/supabase/utils';

interface CallMetric {
  created_at: string;
  User_Id: string;
  callType: string;
  callCost: number;
  startTime: string;
  duration: number;
  phoneNumber: string;
  customerNumber: string;
  transcript: Record<string, any>;
  dialogueTranscript: string;
  sessionId: string;
  limCost: number;
  sttCost: number;
  ttsCost: number;
  promptTokens: number;
  completionTokens: number;
  sttDurationSeconds: number;
  tsDurationSeconds: number;
  ttsCharacters: number;
}

export default function RealTimeDataExample() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        await initializeStream({
          table: 'call_metrics',
          event: '*',
        });
        setIsInitialized(true);
      } catch (err: any) {
        setError(err.message || 'Failed to initialize stream');
        console.error('Error initializing stream:', err);
      }
    };
    init();
  }, []);

  const { 
    data: callMetrics, 
    newItem, 
    error: subscriptionError, 
    isLoading 
  } = useRealtimeSubscription<CallMetric>({
    table: 'call_metrics',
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
      <h2 className="text-2xl font-bold mb-4">Real-time Call Metrics</h2>
      {newItem && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
          <h3 className="text-lg font-semibold text-green-700">New Update</h3>
          <p className="text-green-600">
            Call metric with session ID "{newItem.sessionId || newItem.User_Id}" was just updated!
          </p>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 rounded-lg">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-2 px-4 border-b text-left">Created At</th>
              <th className="py-2 px-4 border-b text-left">User ID</th>
              <th className="py-2 px-4 border-b text-left">Call Type</th>
              <th className="py-2 px-4 border-b text-left">Call Cost</th>
              <th className="py-2 px-4 border-b text-left">Start Time</th>
              <th className="py-2 px-4 border-b text-left">Duration</th>
              <th className="py-2 px-4 border-b text-left">Phone Number</th>
              <th className="py-2 px-4 border-b text-left">Customer Number</th>
              <th className="py-2 px-4 border-b text-left">Session ID</th>
              <th className="py-2 px-4 border-b text-left">Prompt Tokens</th>
              <th className="py-2 px-4 border-b text-left">Completion Tokens</th>
              <th className="py-2 px-4 border-b text-left">Transcript</th>
            </tr>
          </thead>
          <tbody>
            {callMetrics.map((metric) => (
              <tr key={metric.sessionId || metric.User_Id} className="hover:bg-gray-50">
                <td className="py-2 px-4 border-b">{new Date(metric.created_at).toLocaleString()}</td>
                <td className="py-2 px-4 border-b">{metric.User_Id}</td>
                <td className="py-2 px-4 border-b">{metric.callType}</td>
                <td className="py-2 px-4 border-b">${metric.callCost?.toFixed(2)}</td>
                <td className="py-2 px-4 border-b">{new Date(metric.startTime).toLocaleString()}</td>
                <td className="py-2 px-4 border-b">{metric.duration}s</td>
                <td className="py-2 px-4 border-b">{metric.phoneNumber}</td>
                <td className="py-2 px-4 border-b">{metric.customerNumber}</td>
                <td className="py-2 px-4 border-b">{metric.sessionId}</td>
                <td className="py-2 px-4 border-b">{metric.promptTokens}</td>
                <td className="py-2 px-4 border-b">{metric.completionTokens}</td>
                <td className="py-2 px-4 border-b">{JSON.stringify(metric.transcript)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {callMetrics.length === 0 && (
        <div className="text-center p-8 text-gray-500">
          No call metrics found. Add some to see real-time updates!
        </div>
      )}
    </div>
  );
}