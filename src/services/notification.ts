import { repo } from './repository';
import { audioEngine } from './audio';
import type { NotificationPreferences } from '../types';

class NotificationService {
  private lastAlerts = new Map<string, number>();

  private isQuietHour(prefs: NotificationPreferences, now = Date.now()): boolean {
    if (!prefs.quietHoursEnabled) return false;
    const hour = new Date(now).getHours();
    if (prefs.quietHoursStart <= prefs.quietHoursEnd) {
      return hour >= prefs.quietHoursStart && hour < prefs.quietHoursEnd;
    } else {
      // Over midnight, e.g. 22 to 7
      return hour >= prefs.quietHoursStart || hour < prefs.quietHoursEnd;
    }
  }

  async send(
    title: string,
    body: string,
    eventType?: keyof NotificationPreferences,
  ): Promise<boolean> {
    const settings = await repo.getSettings();
    if (!settings.notifications) return false;

    const prefs = settings.notificationPreferences;
    if (!prefs || !prefs.enabled) return false;

    // Check specific event toggle
    if (eventType && prefs[eventType] === false) {
      return false;
    }

    // Check Quiet Hours
    if (this.isQuietHour(prefs)) {
      return false;
    }

    // Deduplication check: max 1 notification per identical title within 10 seconds
    const now = Date.now();
    const last = this.lastAlerts.get(title) ?? 0;
    if (now - last < 10_000) {
      return false;
    }
    this.lastAlerts.set(title, now);

    // Audio chime if enabled
    if (prefs.soundEnabled !== false && settings.soundEnabled !== false) {
      audioEngine.playChime();
    }

    // Chrome Extension Notification
    if (typeof chrome !== 'undefined' && chrome.notifications?.create) {
      try {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon128.png',
          title,
          message: body,
          priority: 1,
        });
        return true;
      } catch {
        /* fallback below */
      }
    }

    // Standard HTML5 Web Notification
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'granted') {
          new Notification(title, { body, icon: '/icons/icon128.png' });
          return true;
        } else if (Notification.permission !== 'denied') {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification(title, { body, icon: '/icons/icon128.png' });
            return true;
          }
        }
      } catch {
        /* notification blocked or unsupported context */
      }
    }

    return false;
  }
}

export const notificationService = new NotificationService();
