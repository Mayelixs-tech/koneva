import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@koneva_cache_v1:';

export async function loadCache<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function saveCache<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently
  }
}

export async function clearAllCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const own = keys.filter((k) => k.startsWith(PREFIX));
    if (own.length) await AsyncStorage.multiRemove(own);
  } catch {
    // Ignore
  }
}
