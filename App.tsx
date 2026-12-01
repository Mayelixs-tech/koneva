import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/theme/theme';
import { KonevaProvider, useKoneva } from './src/context/KonevaStore';
import { ActiveCallSession, TabKey } from './src/types/models';
import { SplashScreen } from './src/screens/SplashScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { AgendaScreen } from './src/screens/AgendaScreen';
import { ReelsScreen } from './src/screens/ReelsScreen';
import { CallsScreen } from './src/screens/CallsScreen';
import { ActiveCallScreen } from './src/screens/ActiveCallScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { BottomTabBar } from './src/components/BottomTabBar';

type RouteState = 'splash' | 'login' | 'main' | 'chat' | 'call' | 'settings';

const KonevaNavigator: React.FC = () => {
  const { mode, colors } = useTheme();
  const { chats, setUser, addCallLog } = useKoneva();

  const [route, setRoute] = useState<RouteState>('splash');
  const [activeTab, setActiveTab] = useState<TabKey>('messages');
  const [activeChatId, setActiveChatId] = useState<string>('c1');
  const [callSession, setCallSession] = useState<ActiveCallSession | null>(null);

  const unreadTotal = chats.reduce((sum, c) => sum + c.unread, 0);

  const launchCall = (contactName: string, initials: string, isVideo: boolean, returnTo: 'main' | 'chat') => {
    setCallSession({ contactName, initials, isVideo, returnTo });
    setRoute('call');
  };

  if (route === 'splash') {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <SplashScreen onFinish={() => setRoute('login')} />
      </>
    );
  }

  if (route === 'login') {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <LoginScreen
          onReplaySplash={() => setRoute('splash')}
          onAuthenticated={(authUser) => {
            setUser(authUser);
            setRoute('main');
          }}
        />
      </>
    );
  }

  if (route === 'settings') {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <SettingsScreen
          onBack={() => setRoute('main')}
          onLogout={() => {
            setUser(null);
            setRoute('login');
          }}
        />
      </>
    );
  }

  if (route === 'chat') {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <ChatScreen
          chatId={activeChatId}
          onBack={() => setRoute('main')}
          onStartCall={(name, initials, isVideo) => launchCall(name, initials, isVideo, 'chat')}
        />
      </>
    );
  }

  if (route === 'call' && callSession) {
    return (
      <>
        <StatusBar style="light" />
        <ActiveCallScreen
          session={callSession}
          onEnd={(duration, isVideo) => {
            addCallLog({
              name: callSession.contactName,
              initials: callSession.initials,
              type: isVideo ? 'video' : 'audio',
              direction: 'outgoing',
              time: "À l'instant",
              duration,
            });
            const back = callSession.returnTo;
            setCallSession(null);
            setRoute(back);
          }}
        />
      </>
    );
  }

  const isReels = activeTab === 'reels';
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: isReels ? '#0B0D14' : colors.bg }]}>
      <StatusBar style={isReels || mode === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {activeTab === 'messages' && (
          <MessagesScreen
            onOpenChat={(id) => {
              setActiveChatId(id);
              setRoute('chat');
            }}
            onOpenSettings={() => setRoute('settings')}
            onLogout={() => {
              setUser(null);
              setRoute('login');
            }}
          />
        )}
        {activeTab === 'agenda' && (
          <AgendaScreen onJoinCall={(name, initials) => launchCall(name, initials, true, 'main')} />
        )}
        {activeTab === 'reels' && <ReelsScreen />}
        {activeTab === 'calls' && (
          <CallsScreen onStartCall={(name, initials, isVideo) => launchCall(name, initials, isVideo, 'main')} />
        )}
      </View>
      <BottomTabBar
        activeTab={activeTab}
        unreadCount={unreadTotal}
        forceDark={isReels}
        onSelect={setActiveTab}
      />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <KonevaProvider>
          <KonevaNavigator />
        </KonevaProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
