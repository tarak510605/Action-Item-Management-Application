import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { ActionItem } from '../shared/types';

/**
 * Notification Service
 * 
 * Handles push notifications and reminders
 */

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

class NotificationService {
  private pushToken: string | null = null;

  /**
   * Request notification permissions and get push token
   */
  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) {
      console.log('[Notifications] Must use physical device for push notifications');
      return null;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('[Notifications] Permission not granted');
        return null;
      }

      // Note: Push token registration removed - not needed for local notifications
      // Remote push requires development build, not available in Expo Go
      console.log('[Notifications] Local notifications enabled');

      // Configure Android channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      return null;
    } catch (error) {
      console.error('[Notifications] Error registering:', error);
      return null;
    }
  }

  /**
   * Schedule a local notification for an action item
   */
  async scheduleActionItemReminder(item: ActionItem): Promise<string | null> {
    try {
      const dueDate = new Date(item.dueDate);
      const now = new Date();

      // Don't schedule if already past due
      if (dueDate <= now) {
        console.log('[Notifications] Item already past due, skipping notification');
        return null;
      }

      // Calculate trigger time (1 hour before due date)
      const triggerDate = new Date(dueDate.getTime() - 60 * 60 * 1000);

      // If trigger time is in the past, notify immediately
      const trigger = triggerDate <= now 
        ? null // Immediate notification
        : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate } as const;

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `⏰ ${item.title}`,
          body: `Due ${this.formatRelativeTime(dueDate)}${item.description ? `: ${item.description}` : ''}`,
          data: { itemId: item.id, type: item.type },
          sound: true,
          priority: item.priority === 'high' ? Notifications.AndroidNotificationPriority.HIGH : Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger,
      });

      console.log('[Notifications] Scheduled notification:', notificationId);
      return notificationId;
    } catch (error) {
      console.error('[Notifications] Error scheduling:', error);
      return null;
    }
  }

  /**
   * Send immediate notification
   */
  async sendImmediateNotification(title: string, body: string, data?: any): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
        },
        trigger: null, // Immediate
      });
    } catch (error) {
      console.error('[Notifications] Error sending immediate notification:', error);
    }
  }

  /**
   * Cancel a scheduled notification
   */
  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      console.log('[Notifications] Cancelled notification:', notificationId);
    } catch (error) {
      console.error('[Notifications] Error cancelling:', error);
    }
  }

  /**
   * Cancel all notifications for an action item
   */
  async cancelAllNotificationsForItem(itemId: string): Promise<void> {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      const itemNotifications = scheduled.filter(
        (notif) => notif.content.data?.itemId === itemId
      );

      for (const notif of itemNotifications) {
        await Notifications.cancelScheduledNotificationAsync(notif.identifier);
      }

      console.log(`[Notifications] Cancelled ${itemNotifications.length} notifications for item ${itemId}`);
    } catch (error) {
      console.error('[Notifications] Error cancelling item notifications:', error);
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  /**
   * Add listener for notification taps
   */
  addNotificationResponseListener(callback: (response: Notifications.NotificationResponse) => void) {
    return Notifications.addNotificationResponseReceivedListener(callback);
  }

  /**
   * Add listener for received notifications
   */
  addNotificationReceivedListener(callback: (notification: Notifications.Notification) => void) {
    return Notifications.addNotificationReceivedListener(callback);
  }

  /**
   * Format relative time for notifications
   */
  private formatRelativeTime(date: Date): string {
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `in ${days} day${days > 1 ? 's' : ''}`;
    } else if (hours > 0) {
      return `in ${hours} hour${hours > 1 ? 's' : ''}`;
    } else {
      return 'soon';
    }
  }

  /**
   * Get push token
   */
  getPushToken(): string | null {
    return this.pushToken;
  }
}

export const notificationService = new NotificationService();
