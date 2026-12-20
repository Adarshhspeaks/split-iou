import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithCredential,
  GoogleAuthProvider,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { t } from '../utils/i18n';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import Button from '../components/Button';
import SegmentedControl from '../components/SegmentedControl';

WebBrowser.maybeCompleteAuthSession();

export default function AuthScreen({ lang = 'en' }) {
  const [mode, setMode] = useState('login');
  const isSignUp = mode === 'signup';
  const [name, setName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken || response.params?.id_token;
      if (!idToken) return;
      setLoading(true);
      const cred = GoogleAuthProvider.credential(idToken);
      signInWithCredential(auth, cred)
        .then(async (res) => {
          const ref = doc(db, 'users', res.user.uid);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              uid: res.user.uid,
              name: res.user.displayName || 'User',
              email: (res.user.email || '').toLowerCase(),
              upiId: '',
              createdAt: serverTimestamp(),
            });
          }
        })
        .catch((err) => Alert.alert('Google Sign-In error', err.message))
        .finally(() => setLoading(false));
    }
  }, [response]);

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return Alert.alert('Missing fields', 'Please enter email and password.');
    }
    if (isSignUp && !name.trim()) {
      return Alert.alert('Missing name', 'Please enter your display name.');
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          name: name.trim(),
          email: cleanEmail,
          upiId: upiId.trim(),
          createdAt: serverTimestamp(),
        });
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      Alert.alert('Authentication error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {/* Sky Hero */}
          <View style={s.hero}>
            <View style={s.logoBadge}>
              <Text style={s.logoText}>IOU</Text>
            </View>

            <View style={s.demoCards}>
              <View style={[s.demoCard, { transform: [{ rotate: '-4deg' }] }]}>
                <Text style={s.demoLabel}>Chai · Split</Text>
                <Text style={[s.demoAmt, { color: colors.green }]}>+₹20</Text>
              </View>
              <View style={[s.demoCard, { transform: [{ rotate: '4deg' }], marginTop: 12 }]}>
                <Text style={s.demoLabel}>UPI Settle</Text>
                <Text style={[s.demoAmt, { color: colors.primary }]}>₹120</Text>
              </View>
            </View>

            <Text style={s.headline}>Track IOUs.{'\n'}Settle on UPI.</Text>
          </View>

          {/* Rounded White Sheet */}
          <View style={s.sheet}>
            <SegmentedControl
              options={[
                { label: t(lang, 'login'), value: 'login' },
                { label: t(lang, 'signup'), value: 'signup' },
              ]}
              value={mode}
              onChange={setMode}
              style={{ marginBottom: spacing.lg }}
            />

            {isSignUp && (
              <>
                <Text style={s.label}>{t(lang, 'displayName')}</Text>
                <TextInput
                  style={s.input}
                  placeholder="Adarsh"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />

                <Text style={s.label}>{t(lang, 'upiOptional')}</Text>
                <TextInput
                  style={s.input}
                  placeholder="name@upi"
                  placeholderTextColor="#94A3B8"
                  value={upiId}
                  onChangeText={setUpiId}
                  autoCapitalize="none"
                />
              </>
            )}

            <Text style={s.label}>{t(lang, 'email')}</Text>
            <TextInput
              style={s.input}
              placeholder="you@example.com"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={s.label}>{t(lang, 'password')}</Text>
            <TextInput
              style={s.input}
              placeholder="••••••••"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Button
              title={isSignUp ? t(lang, 'signup') : t(lang, 'login')}
              onPress={submit}
              loading={loading}
              style={{ marginTop: spacing.sm }}
            />

            <TouchableOpacity
              style={s.googleBtn}
              onPress={() => promptAsync()}
              disabled={!request || loading}
              activeOpacity={0.8}
            >
              <Text style={s.googleText}>Continue with Google</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'space-between', paddingTop: 54 },
  hero: { paddingHorizontal: spacing.xxl, paddingBottom: spacing.xl, alignItems: 'center' },
  logoBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginBottom: spacing.lg,
  },
  logoText: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 16, letterSpacing: 1 },
  demoCards: { flexDirection: 'row', gap: 14, marginBottom: spacing.lg },
  demoCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  demoLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  demoAmt: { fontFamily: fonts.extrabold, fontSize: 18, marginTop: 2 },
  headline: {
    fontFamily: fonts.extrabold,
    fontSize: 28,
    color: colors.ink,
    textAlign: 'center',
    lineHeight: 34,
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xxl,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.muted,
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    marginBottom: 14,
    fontSize: 16,
    fontFamily: fonts.medium,
    color: colors.ink,
    backgroundColor: '#FAFBFD',
  },
  googleBtn: {
    minHeight: 48,
    marginTop: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.white,
  },
  googleText: { color: colors.ink, fontFamily: fonts.bold, fontSize: 15 },
});
