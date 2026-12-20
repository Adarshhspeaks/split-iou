import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import {
  collection, query, where, getDocs, addDoc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR } from '../utils/format';
import { t } from '../utils/i18n';

export default function AddScreen({ user, lang = 'en', onSaved }) {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [iPaid, setIPaid] = useState(true);
  const [split, setSplit] = useState(false);
  const [saving, setSaving] = useState(false);

  const total = Number((parseFloat(amount) || 0).toFixed(2));
  const share = Number((split ? total / 2 : total).toFixed(2));
  const cleanEmail = email.trim().toLowerCase();

  const preview = cleanEmail && total > 0
    ? iPaid
      ? `${cleanEmail} ${t(lang, 'owesYou')} ${formatINR(share)}`
      : `${t(lang, 'youOwe')} ${cleanEmail} ${formatINR(share)}`
    : t(lang, 'fillDetails');

  const save = async () => {
    if (!cleanEmail || total <= 0) {
      return Alert.alert('Missing details', 'Enter a valid email and amount.');
    }
    if (cleanEmail === user.email?.toLowerCase()) {
      return Alert.alert('Invalid email', 'You cannot add an entry with yourself.');
    }

    setSaving(true);
    try {
      const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
      const snap = await getDocs(q);
      if (snap.empty) {
        setSaving(false);
        return Alert.alert('User not found', `No registered user with email ${cleanEmail}.`);
      }

      const other = snap.docs[0].data();
      const myName = user.displayName || user.email;
      const otherName = other.name || other.displayName || other.email;

      // fromUid = debtor (who owes), toUid = creditor (who is owed)
      await addDoc(collection(db, 'entries'), {
        creatorUid: user.uid,
        fromUid: iPaid ? other.uid : user.uid,
        toUid: iPaid ? user.uid : other.uid,
        fromName: iPaid ? otherName : myName,
        toName: iPaid ? myName : otherName,
        amount: share,
        totalAmount: total,
        note: note.trim(),
        split,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setEmail('');
      setAmount('');
      setNote('');
      setSplit(false);
      onSaved();
    } catch (err) {
      Alert.alert('Error saving entry', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View>
      <Text style={s.title}>{t(lang, 'addEntry')}</Text>
      <View style={s.row}>
        <Toggle label={t(lang, 'iPaid')} active={iPaid} onPress={() => setIPaid(true)} />
        <Toggle label={t(lang, 'theyPaid')} active={!iPaid} onPress={() => setIPaid(false)} />
      </View>

      <TextInput
        style={s.input}
        placeholder={t(lang, 'friendEmail')}
        placeholderTextColor="#9ca3af"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={s.input}
        placeholder={t(lang, 'totalAmount')}
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />
      <TextInput
        style={s.input}
        placeholder={t(lang, 'notePlaceholder')}
        placeholderTextColor="#9ca3af"
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity style={s.splitRow} onPress={() => setSplit(!split)}>
        <Text style={s.splitText}>{split ? '☑' : '☐'} {t(lang, 'splitEqually')}</Text>
      </TouchableOpacity>

      <Text style={s.preview}>{preview}</Text>

      <TouchableOpacity style={s.button} onPress={save} disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.buttonText}>{t(lang, 'save')}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const Toggle = ({ label, active, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.toggle, active && s.toggleActive]}>
    <Text style={[s.toggleText, active && { color: '#fff' }]}>{label}</Text>
  </TouchableOpacity>
);

const s = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', marginBottom: 16 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  toggle: {
    flex: 1, padding: 12, borderRadius: 10, borderWidth: 1,
    borderColor: '#ccc', alignItems: 'center',
  },
  toggleActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  toggleText: { fontWeight: '600' },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    padding: 14, marginBottom: 12, fontSize: 16, color: '#111827',
  },
  splitRow: { paddingVertical: 8 },
  splitText: { fontSize: 16 },
  preview: { fontSize: 18, fontWeight: '600', marginVertical: 16, color: '#4f46e5' },
  button: { backgroundColor: '#4f46e5', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
