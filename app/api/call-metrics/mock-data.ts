// This file contains mock data for testing the call metrics API
// when Supabase connectivity is unavailable

export const mockCallMetrics = [
  {
    id: '1',
    created_at: '2025-03-25T10:00:00.000Z',
    User_Id: 'user1',
    callType: 'incoming',
    callCost: 1.25,
    startTime: '2025-03-25T10:00:00.000Z',
    duration: 120, // 2 minutes
    phoneNumber: '+1234567890',
    customerNumber: '+9876543210',
    dialogueTranscript: 'Hello, how can I help you today?',
    sessionId: 'session1'
  },
  {
    id: '2',
    created_at: '2025-03-25T11:30:00.000Z',
    User_Id: 'user1',
    callType: 'outgoing',
    callCost: 0.75,
    startTime: '2025-03-25T11:30:00.000Z',
    duration: 180, // 3 minutes
    phoneNumber: '+1234567890',
    customerNumber: '+9876543210',
    dialogueTranscript: 'I\'m calling about your property listing',
    sessionId: 'session2'
  },
  {
    id: '3',
    created_at: '2025-03-26T09:15:00.000Z',
    User_Id: 'user2',
    callType: 'missed',
    callCost: 0,
    startTime: '2025-03-26T09:15:00.000Z',
    duration: 0,
    phoneNumber: '+1234567890',
    customerNumber: '+5555555555',
    dialogueTranscript: '',
    sessionId: 'session3'
  },
  {
    id: '4',
    created_at: '2025-03-26T14:45:00.000Z',
    User_Id: 'user2',
    callType: 'incoming',
    callCost: 2.50,
    startTime: '2025-03-26T14:45:00.000Z',
    duration: 300, // 5 minutes
    phoneNumber: '+1234567890',
    customerNumber: '+5555555555',
    dialogueTranscript: 'I\'d like to schedule a viewing for the apartment',
    sessionId: 'session4'
  },
  {
    id: '5',
    created_at: '2025-03-27T16:20:00.000Z',
    User_Id: 'user1',
    callType: 'outgoing',
    callCost: 1.50,
    startTime: '2025-03-27T16:20:00.000Z',
    duration: 240, // 4 minutes
    phoneNumber: '+1234567890',
    customerNumber: '+9876543210',
    dialogueTranscript: 'Following up on our previous conversation about the property',
    sessionId: 'session5'
  }
];
