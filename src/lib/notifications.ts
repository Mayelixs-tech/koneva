import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { isSupabaseConfigured, supabase } from './supabase';

// Affichage propre des notifications même lorsque l'application est ouverte
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function setupAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all([
    Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages Koneva',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#2355BE',
    }),
    Notifications.setNotificationChannelAsync('calls', {
      name: 'Appels audio et vidéo',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 400, 250, 400],
      lightColor: '#2355BE',
    }),
    Notifications.setNotificationChannelAsync('appointments', {
      name: 'Rappels de rendez-vous et tâches',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#2355BE',
    }),
  ]);
}

/**
 * Demande l'autorisation de notifications, récupère le token Expo Push
 * sur un appareil physique et l'enregistre dans public.profiles (Supabase).
 */
export async function registerForPushNotifications(userId?: string): Promise<string | null> {
  try {
    await setupAndroidChannels();

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    if (!Device.isDevice) return null;

    const tokenRes = await Notifications.getExpoPushTokenAsync();
    const token = tokenRes.data;

    if (token && userId && userId !== 'local-user' && isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update({ expo_push_token: token }).eq('id', userId);
    }

    return token;
  } catch {
    return null;
  }
}

export async function notifyIncomingMessage(senderName: string, preview: string): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: senderName,
        body: preview,
        sound: true,
        data: { type: 'message' },
      },
      trigger: null,
    });
  } catch {
    // Silencieux si les notifications sont refusées
  }
}

export async function notifyIncomingCall(callerName: string, isVideo: boolean): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: isVideo ? `Appel vidéo entrant · ${callerName}` : `Appel audio entrant · ${callerName}`,
        body: 'Touchez pour répondre sur Koneva.',
        sound: true,
        data: { type: 'call', isVideo },
      },
      trigger: null,
    });
  } catch {
    // Silencieux si les notifications sont refusées
  }
}

export async function scheduleAppointmentReminder(
  title: string,
  dayLabel: string,
  timeSlot: string,
  secondsFromNow = 10
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `📅 Rappel Koneva · ${title}`,
        body: `Prévu ${dayLabel} (${timeSlot}). Prêt à rejoindre l'appel ?`,
        sound: true,
        data: { type: 'appointment', title },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(5, secondsFromNow),
      },
    });
  } catch {
    // Silencieux si les notifications sont refusées
  }
}
