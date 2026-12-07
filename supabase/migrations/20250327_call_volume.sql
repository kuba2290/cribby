-- Create call_volume table for real-time chart data
CREATE TABLE IF NOT EXISTS public.call_volume (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  desktop INTEGER NOT NULL,
  mobile INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable row level security
ALTER TABLE public.call_volume ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all authenticated users to read call_volume
CREATE POLICY "Allow authenticated users to read call_volume" ON public.call_volume
  FOR SELECT USING (auth.role() = 'authenticated');

-- Create policy to allow service role to insert, update, delete
CREATE POLICY "Allow service role to modify call_volume" ON public.call_volume
  USING (auth.role() = 'service_role');

-- Enable real-time for this table
ALTER PUBLICATION supabase_realtime ADD TABLE public.call_volume;

-- Sample data for the chart
INSERT INTO public.call_volume (date, desktop, mobile)
VALUES 
  ('2025-01-01', 250, 180),
  ('2025-01-02', 120, 200),
  ('2025-01-03', 200, 150),
  ('2025-01-04', 300, 280),
  ('2025-01-05', 400, 320),
  ('2025-01-06', 350, 370),
  ('2025-01-07', 280, 210),
  ('2025-01-08', 450, 360),
  ('2025-01-09', 70, 130),
  ('2025-01-10', 300, 220),
  ('2025-01-11', 360, 400),
  ('2025-01-12', 310, 250),
  ('2025-01-13', 370, 420),
  ('2025-01-14', 150, 230);
