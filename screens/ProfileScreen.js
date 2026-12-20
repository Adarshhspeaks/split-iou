import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { t } from '../utils/i18n';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import Avatar from '../components/Avatar';
import Card from '../components/Card';
import Button from '../components/Button';
import SegmentedControl from '../components/SegmentedControl';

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
    return (
      <ScreenBackground>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 80 }} />
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={s.container}>
        <View style={s.header}>
          <Avatar name={name || user.email} size={64} />
          <Text style={s.title}>{name || t(lang, 'profile')}</Text>
          <Text style={s.email}>{user.email}</Text>
        </View>

        <Card style={{ marginBottom: spacing.lg }}>
          <Text style={s.label}>{t(lang, 'displayName')}</Text>
          <TextInput style={s.input} value={name} onChangeText={setName} />

          <Text style={s.label}>{t(lang, 'upiId')}</Text>
          <TextInput
            style={s.input}
            placeholder="name@upi"
            placeholderTextColor="#94A3B8"
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
          />

          <Button title={t(lang, 'saveProfile')} onPress={save} loading={saving} />
        </Card>

        <Card style={{ marginBottom: spacing.lg }}>
          <Text style={s.label}>{t(lang, 'language')}</Text>
          <SegmentedControl
            options={[
              { label: 'English', value: 'en' },
              { label: 'हिन्दी', value: 'hi' },
            ]}
            value={lang}
            onChange={setLang}
          />
        </Card>

        <Button title={t(lang, 'logout')} variant="outline" onPress={() => signOut(auth)} />
      </ScrollView>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { paddingHorizontal: spacing.xl, paddingTop: 54, paddingBottom: 40 },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.ink, marginTop: 10 },
  email: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginTop: 2 },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, marginBottom: 6 },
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
});
