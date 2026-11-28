import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let hapticsEnabledRef = true;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabledRef = enabled;
}

export async function impactLight(): Promise<void> {
  if (!hapticsEnabledRef) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore haptics errors on unsupported runtimes
  }
}

export async function impactMedium(): Promise<void> {
  if (!hapticsEnabledRef) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
  } catch {
    // Ignore haptics errors on unsupported runtimes
  }
}

export async function notifySuccess(): Promise<void> {
  if (!hapticsEnabledRef) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
  } catch {
    // Ignore haptics errors on unsupported runtimes
  }
}

export async function notifyWarning(): Promise<void> {
  if (!hapticsEnabledRef) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Warning });
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([15, 30, 15]);
    }
  } catch {
    // Ignore haptics errors on unsupported runtimes
  }
}
