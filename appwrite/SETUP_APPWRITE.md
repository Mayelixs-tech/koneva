# Configuration Appwrite Cloud pour Koneva (5 minutes)

1. Créez un compte gratuit sur https://cloud.appwrite.io et créez le projet **Koneva**.
2. Dans **Overview → Add a platform → Android** :
   - Name : `Koneva Android`
   - Package Name : `app.koneva.mobile`
3. Dans **Databases → Create database** :
   - Database ID : `koneva_db`
4. Créez les 6 collections suivantes dans `koneva_db` (Permissions : `Role: users` → Create, Read, Update, Delete) :
   - `messages` : `chatId` (string), `senderId` (string), `senderName` (string), `type` (string), `content` (string), `durationLabel` (string), `mediaUrl` (string)
   - `statuses` : `userId` (string), `authorName` (string), `caption` (string)
   - `appointments` : `creatorId` (string), `title` (string), `dayLabel` (string), `timeSlot` (string), `withName` (string), `status` (string)
   - `tasks` : `userId` (string), `dayLabel` (string), `title` (string), `reminderTime` (string), `done` (boolean)
   - `reels` : `authorId` (string), `authorHandle` (string), `caption` (string), `tags` (string), `videoUrl` (string), `likesCount` (integer)
   - `call_signals` (signalisation WebRTC temps réel) : `roomId` (string), `senderId` (string), `kind` (string), `data` (string, taille 8000)
   - `calls` : `callerId` (string), `calleeName` (string), `isVideo` (boolean), `direction` (string), `durationLabel` (string)
5. Dans **Storage → Create bucket** :
   - Bucket ID : `koneva_media` (Permissions : `Role: users` → Create/Read).
6. Copiez votre **Project ID** dans `.env` (`EXPO_PUBLIC_APPWRITE_PROJECT_ID=...`).
