import { ActionItem } from '../../../shared/types';

/**
 * Calendar Service
 * 
 * Handles Google Calendar integration for calendar-type action items
 */

class CalendarService {
  private isConfigured = false;
  private clientId: string | null = null;
  private clientSecret: string | null = null;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize calendar service
   */
  private initialize() {
    this.clientId = process.env.GOOGLE_CLIENT_ID || null;
    this.clientSecret = process.env.GOOGLE_CLIENT_SECRET || null;

    if (!this.clientId || !this.clientSecret) {
      console.log('[Calendar] ⚠️  Google Calendar not configured');
      console.log('[Calendar] 📝 Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env');
      return;
    }

    this.isConfigured = true;
    console.log('[Calendar] ✅ Calendar service configured');
  }

  /**
   * Create calendar event for an action item
   * 
   * NOTE: This is a simplified version. Full implementation requires:
   * 1. Google OAuth2 flow for user authentication
   * 2. Access token management
   * 3. Google Calendar API calls
   */
  async createEvent(item: ActionItem, accessToken?: string): Promise<boolean> {
    if (!this.isConfigured) {
      console.log('[Calendar] ⚠️  Calendar service not configured');
      console.log('[Calendar] 📝 Would create event:', {
        title: item.title,
        start: item.dueDate,
        location: (item.metadata as any)?.location,
      });
      return false;
    }

    if (item.type !== 'calendar' || !item.metadata) {
      console.log('[Calendar] ⚠️  Invalid calendar action item');
      return false;
    }

    const { location, duration, attendees } = item.metadata as any;

    // Calculate end time
    const startDate = new Date(item.dueDate);
    const endDate = new Date(startDate.getTime() + (duration || 60) * 60000);

    const event = {
      summary: item.title,
      description: item.description || '',
      location: location || '',
      start: {
        dateTime: startDate.toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: endDate.toISOString(),
        timeZone: 'UTC',
      },
      attendees: (attendees || []).map((email: string) => ({ email })),
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 60 },
          { method: 'popup', minutes: 10 },
        ],
      },
    };

    if (!accessToken) {
      console.log('[Calendar] ⚠️  No access token provided');
      console.log('[Calendar] 📝 Event details:', event);
      return false;
    }

    try {
      // Make API call to Google Calendar
      const response = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(event),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        console.error('[Calendar] ❌ Error creating event:', error);
        return false;
      }

      const createdEvent = await response.json() as { id?: string };
      console.log('[Calendar] ✅ Event created:', createdEvent.id);
      return true;
    } catch (error) {
      console.error('[Calendar] ❌ Error creating calendar event:', error);
      return false;
    }
  }

  /**
   * Get OAuth2 authorization URL
   */
  getAuthUrl(): string | null {
    if (!this.clientId) {
      return null;
    }

    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback';
    const scope = 'https://www.googleapis.com/auth/calendar.events';

    return `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${this.clientId}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent(scope)}` +
      `&access_type=offline`;
  }

  /**
   * Exchange authorization code for access token
   */
  async getAccessToken(code: string): Promise<string | null> {
    if (!this.clientId || !this.clientSecret) {
      return null;
    }

    try {
      const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback';

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const data = await response.json() as { access_token?: string };
      return data.access_token || null;
    } catch (error) {
      console.error('[Calendar] Error getting access token:', error);
      return null;
    }
  }

  /**
   * Check if calendar service is configured
   */
  isReady(): boolean {
    return this.isConfigured;
  }
}

export const calendarService = new CalendarService();
