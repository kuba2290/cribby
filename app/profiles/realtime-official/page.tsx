import RealTimeProfilesOfficial from '@/components/supabase-examples/RealTimeProfilesOfficial';

export const metadata = {
  title: 'Real-time Profiles - Official Supabase Integration',
  description: 'Real-time profile data streaming using the official Supabase integration',
};

export default function RealTimeProfilesOfficialPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Real-time Profile Data (Official Integration)</h1>
      <p className="mb-6 text-gray-600">
        This page demonstrates real-time data streaming from your Supabase profiles table
        using the official Supabase integration. Any changes to the profiles table will be 
        reflected here instantly.
      </p>
      <RealTimeProfilesOfficial />
    </div>
  );
}
