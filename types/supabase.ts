// Supabase database type definitions

// Define your database types here
export type Database = {
  public: {
    Tables: {
      call_metrics: {
        Row: {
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
        };
        Insert: {
          id?: string;
          created_at?: string;
          User_Id: string;
          callType: string;
          callCost: number;
          startTime: string;
          duration: number;
          phoneNumber: string;
          customerNumber: string;
          dialogueTranscript: string;
          sessionId: string;
        };
        Update: {
          id?: string;
          created_at?: string;
          User_Id?: string;
          callType?: string;
          callCost?: number;
          startTime?: string;
          duration?: number;
          phoneNumber?: string;
          customerNumber?: string;
          dialogueTranscript?: string;
          sessionId?: string;
        };
      };
      // Add other tables as needed
    };
    Views: {
      // Add views as needed
    };
    Functions: {
      // Add functions as needed
    };
    Enums: {
      // Add enums as needed
    };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];

// Add Enums type if you have enums in your database
export type Enums = {
  // Define your enums here
};