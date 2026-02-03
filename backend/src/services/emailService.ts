import nodemailer from 'nodemailer';
import { ActionItem } from '../../../shared/types';

/**
 * Email Service
 * 
 * Handles sending emails for email-type action items
 */

interface EmailConfig {
  service?: string;
  host?: string;
  port?: number;
  auth: {
    user: string;
    pass: string;
  };
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private isConfigured = false;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize email service with configuration
   */
  private initialize() {
    const emailService = process.env.EMAIL_SERVICE;
    const emailUser = process.env.EMAIL_USER;
    const emailPassword = process.env.EMAIL_PASSWORD;

    if (!emailUser || !emailPassword) {
      console.log('[Email] ⚠️  Email not configured. Set EMAIL_USER and EMAIL_PASSWORD in .env');
      return;
    }

    try {
      let config: EmailConfig;

      if (emailService === 'gmail') {
        // Gmail configuration
        config = {
          service: 'gmail',
          auth: {
            user: emailUser,
            pass: emailPassword,
          },
        };
      } else if (emailService === 'sendgrid') {
        // SendGrid configuration
        config = {
          host: 'smtp.sendgrid.net',
          port: 587,
          auth: {
            user: 'apikey',
            pass: process.env.SENDGRID_API_KEY || emailPassword,
          },
        };
      } else {
        // Custom SMTP configuration
        config = {
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: parseInt(process.env.SMTP_PORT || '587'),
          auth: {
            user: emailUser,
            pass: emailPassword,
          },
        };
      }

      this.transporter = nodemailer.createTransport(config);
      this.isConfigured = true;
      console.log('[Email] ✅ Email service configured');
    } catch (error) {
      console.error('[Email] ❌ Error initializing email service:', error);
    }
  }

  /**
   * Send email for an action item
   */
  async sendEmail(item: ActionItem): Promise<boolean> {
    if (!this.isConfigured || !this.transporter) {
      console.log('[Email] ⚠️  Email service not configured. Cannot send email.');
      console.log('[Email] 📝 Would send email:', {
        to: (item.metadata as any)?.recipient,
        subject: (item.metadata as any)?.subject,
        from: process.env.EMAIL_USER || 'not-configured',
      });
      return false;
    }

    if (item.type !== 'email' || !item.metadata) {
      console.log('[Email] ⚠️  Invalid email action item');
      return false;
    }

    const { recipient, subject, body } = item.metadata as any;

    if (!recipient || !subject) {
      console.log('[Email] ⚠️  Missing email recipient or subject');
      return false;
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Action Items" <${process.env.EMAIL_USER}>`,
        to: recipient,
        subject: subject,
        text: body || item.description || '',
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #2196F3;">Action Item Email</h2>
            <p><strong>Title:</strong> ${item.title}</p>
            ${item.description ? `<p><strong>Description:</strong> ${item.description}</p>` : ''}
            ${body ? `<div style="margin-top: 20px; padding: 15px; background-color: #f5f5f5; border-radius: 5px;">${body}</div>` : ''}
            <p style="margin-top: 20px; color: #666; font-size: 12px;">
              Sent via Action Items Manager
            </p>
          </div>
        `,
      });

      console.log('[Email] ✅ Email sent:', info.messageId);
      return true;
    } catch (error) {
      console.error('[Email] ❌ Error sending email:', error);
      return false;
    }
  }

  /**
   * Test email configuration
   */
  async testConnection(): Promise<boolean> {
    if (!this.isConfigured || !this.transporter) {
      console.log('[Email] ⚠️  Email not configured');
      return false;
    }

    try {
      await this.transporter.verify();
      console.log('[Email] ✅ Email service connection verified');
      return true;
    } catch (error) {
      console.error('[Email] ❌ Email service verification failed:', error);
      return false;
    }
  }

  /**
   * Check if email service is configured
   */
  isReady(): boolean {
    return this.isConfigured;
  }
}

export const emailService = new EmailService();
