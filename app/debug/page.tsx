"use client";

import { useEffect, useState } from "react";

type CallMetric = {
  id: string;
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
  [key: string]: any;
};

export default function DebugPage() {
  const [calls, setCalls] = useState<CallMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAllCalls() {
      try {
        setLoading(true);
        const response = await fetch("/api/debug/all-calls");
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        console.log("Debug data:", data);
        setCalls(data.data || []);
      } catch (err: any) {
        console.error("Error fetching all calls:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchAllCalls();
  }, []);

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">Debug: All Call Records</h1>
      
      {loading ? (
        <div className="flex justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md">
          <h2 className="text-lg font-semibold text-red-700">Error</h2>
          <p className="text-red-600">{error}</p>
        </div>
      ) : (
        <div>
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <p className="font-semibold">Total Records in Database: {calls.length}</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border p-2 text-left">ID</th>
                  <th className="border p-2 text-left">Created At</th>
                  <th className="border p-2 text-left">Start Time</th>
                  <th className="border p-2 text-left">Call Type</th>
                  <th className="border p-2 text-left">Duration</th>
                  <th className="border p-2 text-left">Cost</th>
                  <th className="border p-2 text-left">User ID</th>
                </tr>
              </thead>
              <tbody>
                {calls.map((call) => (
                  <tr key={call.id} className="hover:bg-gray-50">
                    <td className="border p-2">{call.id}</td>
                    <td className="border p-2">{new Date(call.created_at).toLocaleString()}</td>
                    <td className="border p-2">{call.startTime ? new Date(call.startTime).toLocaleString() : 'N/A'}</td>
                    <td className="border p-2">{call.callType}</td>
                    <td className="border p-2">{call.duration ? `${Math.floor(call.duration / 60)}m ${call.duration % 60}s` : 'N/A'}</td>
                    <td className="border p-2">${call.callCost?.toFixed(2) || '0.00'}</td>
                    <td className="border p-2">{call.User_Id?.substring(0, 8) || 'none'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {calls.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No call records found in the database
            </div>
          )}
          
          <div className="mt-8">
            <h2 className="text-xl font-semibold mb-4">Raw Data</h2>
            <pre className="bg-gray-100 p-4 rounded-md overflow-x-auto">
              {JSON.stringify(calls, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
