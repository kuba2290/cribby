"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import { createClient } from "@/utils/supabase/client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card"

import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart"

export const description = "An interactive bar chart"

const chartData = [
  { date: "2025-01-01", desktop: 250, mobile: 180 },
  { date: "2025-01-02", desktop: 120, mobile: 200 },
  { date: "2025-01-03", desktop: 200, mobile: 150 },
  { date: "2025-01-04", desktop: 300, mobile: 280 },
  { date: "2025-01-05", desktop: 400, mobile: 320 },
  { date: "2025-01-06", desktop: 350, mobile: 370 },
  { date: "2025-01-07", desktop: 280, mobile: 210 },
  { date: "2025-01-08", desktop: 450, mobile: 360 },
  { date: "2025-01-09", desktop: 70, mobile: 130 },
  { date: "2025-01-10", desktop: 300, mobile: 220 },
  { date: "2025-01-11", desktop: 360, mobile: 400 },
  { date: "2025-01-12", desktop: 310, mobile: 250 },
  { date: "2025-01-13", desktop: 370, mobile: 420 },
  { date: "2025-01-14", desktop: 150, mobile: 230 },
  { date: "2025-01-15", desktop: 130, mobile: 190 },
  { date: "2025-01-16", desktop: 150, mobile: 210 },
  { date: "2025-01-17", desktop: 480, mobile: 380 },
  { date: "2025-01-18", desktop: 400, mobile: 450 },
  { date: "2025-01-19", desktop: 270, mobile: 200 },
  { date: "2025-01-20", desktop: 200, mobile: 250 },
  { date: "2025-01-21", desktop: 90, mobile: 160 },
  { date: "2025-01-22", desktop: 90, mobile: 140 },
  { date: "2025-01-23", desktop: 300, mobile: 310 },
  { date: "2025-01-24", desktop: 350, mobile: 240 },
  { date: "2025-01-25", desktop: 250, mobile: 280 },
  { date: "2025-01-26", desktop: 260, mobile: 190 },
  { date: "2025-01-27", desktop: 450, mobile: 500 },
  { date: "2025-01-28", desktop: 250, mobile: 220 },
  { date: "2025-01-29", desktop: 350, mobile: 260 },
  { date: "2025-01-30", desktop: 500, mobile: 420 },
  { date: "2025-02-01", desktop: 180, mobile: 240 },
  { date: "2025-02-02", desktop: 300, mobile: 330 },
  { date: "2025-02-03", desktop: 250, mobile: 210 },
  { date: "2025-02-04", desktop: 400, mobile: 500 },
  { date: "2025-02-05", desktop: 500, mobile: 450 },
  { date: "2025-02-06", desktop: 520, mobile: 600 },
  { date: "2025-02-07", desktop: 400, mobile: 320 },
  { date: "2025-02-08", desktop: 160, mobile: 230 },
  { date: "2025-02-09", desktop: 250, mobile: 200 },
  { date: "2025-02-10", desktop: 300, mobile: 370 },
  { date: "2025-02-11", desktop: 350, mobile: 290 },
  { date: "2025-02-12", desktop: 210, mobile: 260 },
  { date: "2025-02-13", desktop: 210, mobile: 180 },
  { date: "2025-02-14", desktop: 480, mobile: 520 },
  { date: "2025-02-15", desktop: 500, mobile: 400 },
  { date: "2025-02-16", desktop: 350, mobile: 450 },
  { date: "2025-02-17", desktop: 500, mobile: 480 },
  { date: "2025-02-18", desktop: 320, mobile: 400 },
  { date: "2025-02-19", desktop: 250, mobile: 200 },
  { date: "2025-02-20", desktop: 200, mobile: 250 },
  { date: "2025-02-21", desktop: 90, mobile: 160 },
  { date: "2025-02-22", desktop: 90, mobile: 140 },
  { date: "2025-02-23", desktop: 300, mobile: 310 },
  { date: "2025-02-24", desktop: 350, mobile: 240 },
  { date: "2025-02-25", desktop: 250, mobile: 280 },
  { date: "2025-02-26", desktop: 260, mobile: 190 },
  { date: "2025-02-27", desktop: 450, mobile: 500 },
  { date: "2025-02-28", desktop: 250, mobile: 220 },
  { date: "2025-03-01", desktop: 80, mobile: 150 },
  { date: "2025-03-02", desktop: 350, mobile: 300 },
  { date: "2025-03-03", desktop: 200, mobile: 240 },
  { date: "2025-03-04", desktop: 200, mobile: 180 },
  { date: "2025-03-05", desktop: 500, mobile: 450 },
  { date: "2025-03-06", desktop: 100, mobile: 200 },
  { date: "2025-03-07", desktop: 400, mobile: 370 },
  { date: "2025-03-08", desktop: 400, mobile: 320 },
  { date: "2025-03-09", desktop: 450, mobile: 500 },
  { date: "2025-03-10", desktop: 160, mobile: 210 },
  { date: "2025-03-11", desktop: 100, mobile: 160 },
  { date: "2025-03-12", desktop: 500, mobile: 450 },
  { date: "2025-03-13", desktop: 90, mobile: 140 },
  { date: "2025-03-14", desktop: 450, mobile: 400 },
  { date: "2025-03-15", desktop: 320, mobile: 350 },
  { date: "2025-03-16", desktop: 400, mobile: 310 },
  { date: "2025-03-17", desktop: 500, mobile: 520 },
  { date: "2025-03-18", desktop: 120, mobile: 180 },
  { date: "2025-03-19", desktop: 350, mobile: 290 },
  { date: "2025-03-20", desktop: 420, mobile: 450 },
  { date: "2025-03-21", desktop: 180, mobile: 210 },
  { date: "2025-03-22", desktop: 320, mobile: 270 },
  { date: "2025-03-23", desktop: 500, mobile: 550 },
  { date: "2025-03-24", desktop: 150, mobile: 200 },
  { date: "2025-03-25", desktop: 160, mobile: 210 },
  { date: "2025-03-26", desktop: 450, mobile: 380 },
  { date: "2025-03-27", desktop: 460, mobile: 490 },
  { date: "2025-03-28", desktop: 160, mobile: 220 },
  { date: "2025-03-29", desktop: 110, mobile: 170 },
  { date: "2025-03-30", desktop: 450, mobile: 420 },
  { date: "2025-03-31", desktop: 200, mobile: 250 }
]

const chartConfig = {
  views: {
    label: "Page Views"
  },
  desktop: {
    label: "Desktop",
    color: "hsl(var(--chart-1))"
  },
  mobile: {
    label: "Mobile",
    color: "hsl(var(--chart-2))"
  }
} satisfies ChartConfig

export const ChartDemo = () => {
  const [activeChart, setActiveChart] =
    React.useState<keyof typeof chartConfig>("desktop")
  const [chartData, setChartData] = React.useState([] as any[])
  const [loading, setLoading] = React.useState(true)
  const [newDataAlert, setNewDataAlert] = React.useState(false)

  // Fetch and subscribe to real-time data
  React.useEffect(() => {
    // Create Supabase client
    const supabase = createClient()
    
    // Initial data fetch
    async function fetchChartData() {
      try {
        setLoading(true)
        
        // Fallback to the sample data if Supabase fetch fails
        let callVolumeData: any[] = []
        
        try {
          // Try to fetch from Supabase first
          const { data, error } = await supabase
            .from('call_volume') // Replace with your actual table name
            .select('*')
            .order('date', { ascending: true })
          
          if (error) {
            throw error
          }
          
          if (data && data.length > 0) {
            callVolumeData = data
          } else {
            // If no data in Supabase, use the sample data
            throw new Error('No data in Supabase')
          }
        } catch (supabaseError) {
          console.log('Falling back to sample chart data:', supabaseError)
          // Use the sample data defined above
          callVolumeData = chartData
        }
        
        setChartData(callVolumeData)
      } catch (error) {
        console.error('Error fetching chart data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchChartData()
    
    // Set up real-time subscription
    const channel = supabase
      .channel('call_volume_changes') // A unique channel name
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'call_volume', // Replace with your actual table name
        },
        (payload) => {
          console.log('Real-time chart update received:', payload)
          const { eventType, new: newRecord, old: oldRecord } = payload
          
          // Show notification for new data
          setNewDataAlert(true)
          
          // Clear notification after 3 seconds
          setTimeout(() => {
            setNewDataAlert(false)
          }, 3000)
          
          // Update the data state based on the event type
          setChartData((currentData) => {
            switch (eventType) {
              case 'INSERT':
                return [...currentData, newRecord as any]
                
              case 'UPDATE':
                return currentData.map((item) => 
                  item.id === (newRecord as any).id ? (newRecord as any) : item
                )
                
              case 'DELETE':
                return currentData.filter((item) => 
                  item.id !== (oldRecord as any).id
                )
                
              default:
                return currentData
            }
          })
        }
      )
      .subscribe()
    
    // Clean up subscription when component unmounts
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const total = React.useMemo(
    () => ({
      desktop: chartData.reduce((acc, curr) => acc + (curr.desktop || 0), 0),
      mobile: chartData.reduce((acc, curr) => acc + (curr.mobile || 0), 0)
    }),
    [chartData]
  )

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-col items-stretch space-y-0 border-b p-0 sm:flex-row">
          <div className="flex flex-1 flex-col justify-center gap-1 px-6 py-5 sm:py-6">
            <CardTitle>Bar Chart</CardTitle>
            <CardDescription>
              Loading call volume data...
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex justify-center items-center h-[250px]">
          <div className="animate-spin h-10 w-10 border-4 border-blue-500 rounded-full border-t-transparent"></div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-stretch space-y-0 border-b p-0 sm:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-1 px-6 py-5 sm:py-6">
          <CardTitle>Call Volume</CardTitle>
          <CardDescription>
            {newDataAlert && (
              <span className="text-green-600 font-medium">
                ● New data received!
              </span>
            )}
            {!newDataAlert && "Showing call volume for the last period"}
          </CardDescription>
        </div>
        <div className="flex">
          {["mobile"].map(key => {
            const chart = key as keyof typeof chartConfig
            return (
              <button
                key={chart}
                data-active={activeChart === chart}
                className="data-[active=true]:bg-muted/50 relative z-30 flex flex-1 flex-col justify-center gap-1 border-t px-6 py-4 text-left even:border-l sm:border-l sm:border-t-0 sm:px-8 sm:py-6"
                onClick={() => setActiveChart(chart)}
              >
                <span className="text-muted-foreground text-xs">
                  {chartConfig[chart].label}
                </span>
              </button>
            )
          })}
        </div>
      </CardHeader>
      <CardContent className="px-2 sm:p-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <BarChart
            accessibilityLayer
            data={chartData}
            margin={{
              left: 12,
              right: 12
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={value => {
                const date = new Date(value)
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric"
                })
              }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  className="w-[150px]"
                  nameKey="views"
                  labelFormatter={value => {
                    return new Date(value).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    })
                  }}
                />
              }
            />
            <Bar dataKey={activeChart} fill={`var(--color-${activeChart})`} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

const chartDataWithGrid = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 }
]

const chartConfigWithGrid = {
  desktop: {
    label: "Desktop",
    color: "#2563eb"
  },
  mobile: {
    label: "Mobile",
    color: "#60a5fa"
  }
} satisfies ChartConfig

export function ChartWithGrid() {
  return (
    <ChartContainer
      config={chartConfigWithGrid}
      className="min-h-[200px] w-full"
    >
      <BarChart accessibilityLayer data={chartDataWithGrid}>
        <CartesianGrid vertical={false} />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

const chartDataWithXAxis = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 }
]

const chartConfigWithXAxis = {
  desktop: {
    label: "Desktop",
    color: "#2563eb"
  },
  mobile: {
    label: "Mobile",
    color: "#60a5fa"
  }
} satisfies ChartConfig

export function ChartWithXAxis() {
  return (
    <ChartContainer
      config={chartConfigWithXAxis}
      className="min-h-[200px] w-full"
    >
      <BarChart accessibilityLayer data={chartDataWithXAxis}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={value => value.slice(0, 3)}
        />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

const chartDataWithTooltip = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 }
]

const chartConfigWithTooltip = {
  desktop: {
    label: "Desktop",
    color: "#2563eb"
  },
  mobile: {
    label: "Mobile",
    color: "#60a5fa"
  }
} satisfies ChartConfig

export function ChartWithTooltip() {
  return (
    <ChartContainer
      config={chartConfigWithTooltip}
      className="min-h-[200px] w-full"
    >
      <BarChart accessibilityLayer data={chartDataWithTooltip}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={value => value.slice(0, 3)}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

const chartDataWithLegend = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 }
]

const chartConfigWithLegend = {
  desktop: {
    label: "Desktop",
    color: "#2563eb"
  },
  mobile: {
    label: "Mobile",
    color: "#60a5fa"
  }
} satisfies ChartConfig

export function ChartWithLegend() {
  return (
    <ChartContainer
      config={chartConfigWithLegend}
      className="min-h-[200px] w-full"
    >
      <BarChart accessibilityLayer data={chartDataWithLegend}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={value => value.slice(0, 3)}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

export default {
  ChartDemo,
  ChartWithGrid,
  ChartWithXAxis,
  ChartWithTooltip,
  ChartWithLegend
}
