import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { account, ID, isAppwriteConfigured } from '../lib/appwrite';
import { AuthUser } from '../types/models';

interface LoginScreenProps {
  onAuthenticated: (user: AuthUser) => void;
  onReplaySplash: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onAuthenticated, onReplaySplash }) => {
  const { colors, mode, toggleTheme } = useTheme();
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('Patrick M.');
  const [email, setEmail] = useState('patrick@koneva.app');
  const [password, setPassword] = useState('12345678');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Vérifie si une session Appwrite est déjà active au démarrage
  useEffect(() => {
    if (!isAppwriteConfigured) return;
    let mounted = true;
    (async () => {
      try {
        const me = await account.get();
        if (mounted && me?.$id) {
          onAuthenticated({
            id: me.$id,
            name: me.name || me.email.split('@')[0],
            contact: me.email,
            availability: 'Disponible',
            notifications: true,
          });
        }
      } catch {
        // Pas encore connecté
      }
    })();
    return () => { mounted = false; };
  }, []);

  const submit = async () => {
    setErrorMsg(null);
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();
    if (!cleanEmail) return setErrorMsg('Saisissez votre adresse e-mail.');
    if (isSignUp && !cleanName) return setErrorMsg('Saisissez votre nom complet.');
    if (password.length < 8) return setErrorMsg('Mot de passe de 8 caractères minimum (exigé par Appwrite).');

    if (!isAppwriteConfigured) {
      onAuthenticated({
        id: 'local-user',
        name: cleanName || cleanEmail.split('@')[0],
        contact: cleanEmail,
        availability: 'Disponible',
        notifications: true,
      });
      return;
    }

    try {
      setLoading(true);
      if (isSignUp) {
        await account.create(ID.unique(), cleanEmail, password, cleanName);
      }
      await account.createEmailPasswordSession(cleanEmail, password);
      const me = await account.get();
      onAuthenticated({
        id: me.$id,
        name: me.name || cleanName || cleanEmail.split('@')[0],
        contact: me.email,
        availability: 'Disponible',
        notifications: true,
      });
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Erreur de connexion Appwrite.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={styles.topRow}>
        <Pressable onPress={onReplaySplash} style={[styles.pill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="refresh" size={16} color={colors.primary} />
          <Text style={[styles.pillTxt, { color: colors.text }]}>Splash</Text>
        </Pressable>
        <Pressable onPress={toggleTheme} style={[styles.pill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'} size={16} color={colors.primary} />
          <Text style={[styles.pillTxt, { color: colors.text }]}>{mode === 'dark' ? 'Clair' : 'Sombre'}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image source={require('../../assets/images/koneva-logo.png')} style={styles.logo} resizeMode="contain" />
            <Text style={[TYPOGRAPHY.h1, { color: colors.text, marginTop: 14 }]}>Koneva</Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>Messages, appels, agenda et réels.</Text>
          </View>

          <View style={styles.form}>
            {isSignUp && (
              <View style={styles.group}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Nom complet</Text>
                <TextInput value={fullName} onChangeText={setFullName} placeholder="Patrick Mbala" placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]} />
              </View>
            )}
            <View style={styles.group}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Adresse e-mail</Text>
              <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
                placeholder="vous@exemple.com" placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]} />
            </View>
            <View style={styles.group}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Mot de passe (8 car. min.)</Text>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]} />
            </View>

            {errorMsg && <Text style={{ color: colors.danger, fontSize: 14, fontWeight: '600' }}>{errorMsg}</Text>}

            <Pressable onPress={submit} disabled={loading} style={[styles.primary, { backgroundColor: colors.primary }]}>
              {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryTxt}>{isSignUp ? 'Créer mon compte' : 'Continuer'}</Text>}
            </Pressable>

            <Pressable onPress={() => setIsSignUp((v) => !v)} style={[styles.secondary, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Text style={[styles.secondaryTxt, { color: colors.text }]}>{isSignUp ? 'J’ai déjà un compte' : 'Créer un compte'}</Text>
            </Pressable>

            {!isAppwriteConfigured && (
              <Text style={{ textAlign: 'center', fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                Mode cache local actif — ajoutez EXPO_PUBLIC_APPWRITE_PROJECT_ID dans .env pour synchroniser.
              </Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full, borderWidth: 1 },
  pillTxt: { fontSize: 13, fontWeight: '600' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 32 },
  brand: { alignItems: 'center', marginBottom: 28 },
  logo: { width: 84, height: 84 },
  sub: { fontSize: 15, marginTop: 6 },
  form: { gap: 14 },
  group: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500' },
  input: { borderWidth: 1, borderRadius: RADIUS.lg, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16 },
  primary: { borderRadius: RADIUS.lg, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  primaryTxt: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  secondary: { borderRadius: RADIUS.lg, borderWidth: 1, paddingVertical: 15, alignItems: 'center' },
  secondaryTxt: { fontSize: 15, fontWeight: '600' },
});
