import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { t } from '../utils/i18n';

export default function ProfileScreen({ user, lang, setLang }) {
  const [name, setName] = useState(user.displayName || '');
  const [upiId, setUpiId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setName(data.name || user.displayName || '');
          setUpiId(data.upiId || '');
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user.uid, user.displayName]);

  const save = async () => {
    if (!name.trim()) return Alert.alert('Name required');
    setSaving(true);
    try {
      await updateProfile(user, { displayName: name.trim() });
      await updateDoc(doc(db, 'users', user.uid), {
        name: name.trim(),
        upiId: upiId.trim(),
      });
      Alert.alert('Saved', 'Profile updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 40 }} />;
  }

  return (
    <View>
      <Text style={s.title}>{t(lang, 'profile')}</Text>
      <Text style={s.email}>{user.email}</Text>

      <Text style={s.label}>{t(lang, 'displayName')}</Text>
      <TextInput style={s.input} value={name} onChangeText={setName} />

      <Text style={s.label}>{t(lang, 'upiId')}</Text>
      <TextInput
        style={s.input}
        placeholder="name@upi"
        placeholderTextColor="#9ca3af"
        value={upiId}
        onChangeText={setUpiId}
        autoCapitalize="none"
      />

      <TouchableOpacity style={s.button} onPress={save} disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.buttonText}>{t(lang, 'saveProfile')}</Text>
        )}
      </TouchableOpacity>

      <View style={s.langRow}>
        <Text style={s.label}>{t(lang, 'language')}</Text>
        <View style={s.langBtns}>
          <TouchableOpacity
            style={[s.langBtn, lang === 'en' && s.langActive]}
            onPress={() => setLang('en')}
          >
            <Text style={[s.langText, lang === 'en' && { color: '#fff' }]}>English</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.langBtn, lang === 'hi' && s.langActive]}
            onPress={() => setLang('hi')}
          >
            <Text style={[s.langText, lang === 'hi' && { color: '#fff' }]}>हिन्दी</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={s.logoutBtn} onPress={() => signOut(auth)}>
        <Text style={s.logoutText}>{t(lang, 'logout')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', marginBottom: 4 },
  email: { color: '#666', marginBottom: 20, fontSize: 15 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    padding: 14, marginBottom: 14, fontSize: 16, color: '#111827',
  },
  button: {
    backgroundColor: '#4f46e5', padding: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 4,
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  langRow: { marginTop: 24 },
  langBtns: { flexDirection: 'row', gap: 10, marginTop: 6 },
  langBtn: {
    flex: 1, padding: 12, borderRadius: 10, borderWidth: 1,
    borderColor: '#ccc', alignItems: 'center',
  },
  langActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  langText: { fontWeight: '600' },
  logoutBtn: {
    marginTop: 28, padding: 14, borderRadius: 12,
    backgroundColor: '#fee2e2', alignItems: 'center',
  },
  logoutText: { color: '#dc2626', fontWeight: '700', fontSize: 16 },
});
