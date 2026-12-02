import 'react-native-url-polyfill/auto';
import { Account, Client, Databases, ID, Query, Storage } from 'react-native-appwrite';

export const APPWRITE_CONFIG = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT ?? 'https://cloud.appwrite.io/v1',
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID ?? '',
  platform: 'app.koneva.mobile',
  databaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID ?? 'koneva_db',
  bucketId: process.env.EXPO_PUBLIC_APPWRITE_BUCKET_ID ?? 'koneva_media',
  collections: {
    messages: 'messages',
    statuses: 'statuses',
    appointments: 'appointments',
    tasks: 'tasks',
    reels: 'reels',
    calls: 'calls',
    callSignals: 'call_signals',
  },
};

export const isAppwriteConfigured =
  Boolean(APPWRITE_CONFIG.projectId) &&
  !APPWRITE_CONFIG.projectId.includes('VOTRE_PROJECT_ID');

const client = new Client();

if (isAppwriteConfigured) {
  client
    .setEndpoint(APPWRITE_CONFIG.endpoint)
    .setProject(APPWRITE_CONFIG.projectId)
    .setPlatform(APPWRITE_CONFIG.platform);
}

export const appwriteClient = client;
export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
export { ID, Query };
