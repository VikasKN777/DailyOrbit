import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAt: Timestamp;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  energyLevel?: number; // 1-5
  userId: string;
  dueDate?: Timestamp;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface Reminder {
  id: string;
  title: string;
  description?: string;
  reminderTime: Timestamp;
  userId: string;
  status: 'pending' | 'dismissed';
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface AIInsight {
  id: string;
  content: string;
  type: 'scheduling' | 'wellness' | 'productivity';
  createdAt: Timestamp;
}
