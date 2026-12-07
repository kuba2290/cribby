-- Create call_data table for real-time call data
CREATE TABLE IF NOT EXISTS public.call_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  Phone_Number TEXT NOT NULL,
  Duration INTEGER NOT NULL,
  Appointment TEXT,
  flag TEXT,
  rating TEXT,
  status TEXT CHECK (status IN ('Active', 'Inactive', 'Pending')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable row level security
ALTER TABLE public.call_data ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all authenticated users to read call_data
CREATE POLICY "Allow authenticated users to read call_data" ON public.call_data
  FOR SELECT USING (auth.role() = 'authenticated');

-- Create policy to allow service role to insert, update, delete
CREATE POLICY "Allow service role to modify call_data" ON public.call_data
  USING (auth.role() = 'service_role');

-- Enable real-time for this table
ALTER PUBLICATION supabase_realtime ADD TABLE public.call_data;

-- Sample data
INSERT INTO public.call_data (Phone_Number, Duration, Appointment, flag, rating, status)
VALUES 
  ('+1234567890', 300, '2025-04-01T10:00:00Z', 'Important', '$120.00', 'Active'),
  ('+1987654321', 180, '2025-04-02T14:30:00Z', 'Follow-up', '$85.50', 'Pending'),
  ('+1555123456', 240, '2025-04-03T09:15:00Z', 'New Lead', '$200.00', 'Active'),
  ('+1444789123', 120, '2025-04-04T16:45:00Z', 'Complaint', '$0.00', 'Inactive'),
  ('+1333456789', 360, '2025-04-05T11:30:00Z', 'VIP Client', '$350.00', 'Active');
