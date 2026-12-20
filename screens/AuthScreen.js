import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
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

WebBrowser.maybeCompleteAuthSession();

export default function AuthScreen({ lang = 'en' }) {
  const [isSignUp, setIsSignUp] = useState(false);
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
    <View style={s.container}>
      <Text style={s.title}>{isSignUp ? t(lang, 'createAccount') : t(lang, 'welcomeBack')}</Text>
      <Text style={s.subtitle}>Split IOU — UPI-first expense tracker</Text>

      {isSignUp && (
        <>
          <TextInput
            style={s.input}
            placeholder={t(lang, 'displayName')}
            placeholderTextColor="#9ca3af"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
          <TextInput
            style={s.input}
            placeholder={t(lang, 'upiOptional')}
            placeholderTextColor="#9ca3af"
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
          />
        </>
      )}

      <TextInput
        style={s.input}
        placeholder={t(lang, 'email')}
        placeholderTextColor="#9ca3af"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <TextInput
        style={s.input}
        placeholder={t(lang, 'password')}
        placeholderTextColor="#9ca3af"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={s.button} onPress={submit} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.buttonText}>{isSignUp ? t(lang, 'signup') : t(lang, 'login')}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={s.googleBtn}
        onPress={() => promptAsync()}
        disabled={!request || loading}
      >
        <Text style={s.googleText}>Continue with Google</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)} style={s.switchBtn}>
        <Text style={s.switchText}>
          {isSignUp ? t(lang, 'switchToLogin') : t(lang, 'switchToSignup')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 6, color: '#111' },
  subtitle: { fontSize: 15, color: '#666', marginBottom: 24 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    padding: 14, marginBottom: 12, fontSize: 16, color: '#111827',
  },
  button: {
    backgroundColor: '#4f46e5', padding: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 6,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  googleBtn: {
    marginTop: 12, padding: 14, borderRadius: 12,
    borderWidth: 1, borderColor: '#ddd', alignItems: 'center', backgroundColor: '#fff',
  },
  googleText: { color: '#111827', fontSize: 16, fontWeight: '600' },
  switchBtn: { marginTop: 18, alignItems: 'center' },
  switchText: { color: '#4f46e5', fontWeight: '600', fontSize: 15 },
});
