import RealTimeDataExample from '@/components/examples/RealTimeDataExample';

export const metadata = {
  title: 'Real-time Data Streaming Example',
  description: 'Example of real-time data streaming from Supabase',
};

export default function RealTimePage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Real-time Data Streaming</h1>
      <p className="mb-6 text-gray-600">
        This example demonstrates real-time data streaming from Supabase. 
        Any changes to the properties table will be reflected here instantly.
      </p>
      <RealTimeDataExample />
    </div>
  );
}
