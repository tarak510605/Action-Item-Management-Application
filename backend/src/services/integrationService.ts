import { ActionItem, EmailMetadata, CalendarMetadata, ReminderMetadata } from '../../../shared/types';
import { emailService } from './emailService';
import { calendarService } from './calendarService';

/**
 * External Integration Service
 * 
 * Handles email sending, calendar invites, and push notifications
 */

interface QueuedAction {
  id: string;
  actionItemId: string;
  type: 'email' | 'calendar' | 'notification';
  retries: number;
  createdAt: string;
}

class IntegrationService {
  private actionQueue: QueuedAction[] = [];
  private maxRetries = 3;
  
  /**
   * Send email for email-type action items
   */
  async sendEmail(item: ActionItem): Promise<boolean> {
    const metadata = item.metadata as EmailMetadata;
    if (!metadata || metadata.sent) return false;
    
    try {
      const sent = await emailService.sendEmail(item);
      if (sent) {
        metadata.sent = true;
        return true;
      }
      this.queueAction(item.id, 'email');
      return false;
    } catch (error) {
      console.error('[EMAIL] Failed to send:', error);
      this.queueAction(item.id, 'email');
      return false;
    }
  }
  
  /**
   * Create calendar invite for calendar-type action items
   */
  async createCalendarInvite(item: ActionItem): Promise<boolean> {
    const metadata = item.metadata as CalendarMetadata;
    if (!metadata || metadata.inviteSent) return false;
    
    try {
      // In production, integrate with Google Calendar API, Outlook, etc.
      console.log(`[CALENDAR] Creating invite for: ${item.title}`);
      console.log(`[CALENDAR] Date: ${item.dueDate}`);
      console.log(`[CALENDAR] Location: ${metadata.location}`);
      console.log(`[CALENDAR] Attendees: ${metadata.attendees?.join(', ')}`);
      
      // Simulate calendar API call
      await this.simulateDelay(1000);
      
      // Mark as sent
      metadata.inviteSent = true;
      return true;
    } catch (error) {
      console.error('[CALENDAR] Failed to create invite:', error);
      this.queueAction(item.id, 'calendar');
      return false;
    }
  }
  
  /**
   * Send push notification for reminders
   */
  async sendNotification(item: ActionItem): Promise<boolean> {
    const metadata = item.metadata as ReminderMetadata;
    
    try {
      // In production, integrate with Expo Push Notifications, FCM, or APNS
      console.log(`[NOTIFICATION] Sending reminder: ${item.title}`);
      console.log(`[NOTIFICATION] Due: ${item.dueDate}`);
      
      // Simulate notification sending
      await this.simulateDelay(500);
      
      if (metadata) {
        metadata.notificationSent = true;
      }
      return true;
    } catch (error) {
      console.error('[NOTIFICATION] Failed to send:', error);
      this.queueAction(item.id, 'notification');
      return false;
    }
  }
  
  /**
   * Process an action item based on its type
   */
  async processActionItem(item: ActionItem): Promise<void> {
    if (item.status === 'completed') return;
    
    switch (item.type) {
      case 'email':
        await this.sendEmail(item);
        break;
      case 'calendar':
        await this.createCalendarInvite(item);
        break;
      case 'reminder':
        // Check if due date is approaching (within 1 hour)
        const dueDate = new Date(item.dueDate);
        const now = new Date();
        const oneHour = 60 * 60 * 1000;
        
        if (dueDate.getTime() - now.getTime() <= oneHour && dueDate > now) {
          await this.sendNotification(item);
        }
        break;
    }
  }
  
  /**
   * Queue an action for retry
   */
  private queueAction(actionItemId: string, type: 'email' | 'calendar' | 'notification'): void {
    const queuedAction: QueuedAction = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      actionItemId,
      type,
      retries: 0,
      createdAt: new Date().toISOString()
    };
    
    this.actionQueue.push(queuedAction);
    console.log(`[QUEUE] Action queued: ${type} for item ${actionItemId}`);
  }
  
  /**
   * Process queued actions (called periodically)
   */
  async processQueue(): Promise<void> {
    console.log(`[QUEUE] Processing ${this.actionQueue.length} queued actions`);
    
    const actionsToRetry = [...this.actionQueue];
    this.actionQueue = [];
    
    for (const action of actionsToRetry) {
      if (action.retries >= this.maxRetries) {
        console.log(`[QUEUE] Max retries reached for action ${action.id}`);
        continue;
      }
      
      // Retry the action
      // In production, fetch the item from store and process it
      action.retries++;
      this.actionQueue.push(action);
    }
  }
  
  private simulateDelay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const integrationService = new IntegrationService();
