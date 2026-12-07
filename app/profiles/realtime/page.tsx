import RealTimeProfiles from '@/components/profiles/RealTimeProfiles';

export const metadata = {
  title: 'Real-time Profiles',
  description: 'Real-time profile data streaming from Supabase',
};

export default function RealTimeProfilesPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Real-time Profile Data</h1>
      <p className="mb-6 text-gray-600">
        This page demonstrates real-time data streaming from your Supabase profiles table. 
        Any changes to the profiles table will be reflected here instantly.
      </p>
      <RealTimeProfiles />
    </div>
  );
}
