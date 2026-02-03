/**
 * Core Data Model for Action Item Management System
 * 
 * Design Decisions:
 * - Using ISO 8601 date strings for cross-platform compatibility
 * - Extensible type system allows adding new action types without breaking changes
 * - Sync metadata tracks offline changes and conflict resolution
 */

export type ActionItemType = 'reminder' | 'email' | 'calendar' | 'task';

export type Priority = 'low' | 'medium' | 'high';

export type Status = 'pending' | 'completed';

export interface ActionItem {
  id: string;
  title: string;
  description?: string;
  type: ActionItemType;
  dueDate: string; // ISO 8601 format
  priority: Priority;
  status: Status;
  createdAt: string;
  updatedAt: string;
  
  // Type-specific metadata
  metadata?: EmailMetadata | CalendarMetadata | ReminderMetadata;
  
  // Sync tracking for offline support
  syncStatus?: 'synced' | 'pending' | 'conflict';
  locallyModified?: boolean;
  lastSyncedAt?: string;
}

export interface EmailMetadata {
  recipient: string;
  subject: string;
  body?: string;
  sent?: boolean;
}

export interface CalendarMetadata {
  location?: string;
  attendees?: string[];
  duration?: number; // minutes
  inviteSent?: boolean;
}

export interface ReminderMetadata {
  notificationSent?: boolean;
  repeatInterval?: 'daily' | 'weekly' | 'monthly' | 'none';
}

export interface CreateActionItemDTO {
  title: string;
  description?: string;
  type: ActionItemType;
  dueDate: string;
  priority: Priority;
  metadata?: EmailMetadata | CalendarMetadata | ReminderMetadata;
}

export interface UpdateActionItemDTO {
  title?: string;
  description?: string;
  type?: ActionItemType;
  dueDate?: string;
  priority?: Priority;
  status?: Status;
  metadata?: EmailMetadata | CalendarMetadata | ReminderMetadata;
}

export interface FilterOptions {
  status?: Status;
  priority?: Priority;
  type?: ActionItemType;
  dueDateFrom?: string;
  dueDateTo?: string;
}

export interface SortOptions {
  field: 'dueDate' | 'priority' | 'createdAt' | 'updatedAt';
  order: 'asc' | 'desc';
}

export interface SyncPayload {
  changes: ActionItem[];
  deletions: string[]; // IDs of deleted items
  lastSyncTimestamp: string;
}

export interface SyncResponse {
  updates: ActionItem[];
  conflicts: ActionItem[];
  deletions: string[];
  serverTimestamp: string;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
