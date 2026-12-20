import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ScrollView, Switch,
} from 'react-native';
import {
  collection, query, where, getDocs, addDoc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR } from '../utils/format';
import { t } from '../utils/i18n';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import SegmentedControl from '../components/SegmentedControl';
import Chip from '../components/Chip';
import Button from '../components/Button';

const NOTE_CHIPS = ['Chai', 'Milk', 'Food', 'Auto', 'Other'];
const NUMPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];

export default function AddScreen({ user, lang = 'en', onSaved, onCancel }) {
  const [email, setEmail] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('Chai');
  const [payer, setPayer] = useState('me'); // 'me' | 'them'
  const [split, setSplit] = useState(false);
  const [saving, setSaving] = useState(false);

  const iPaid = payer === 'me';
  const total = Number((parseFloat(amountStr) || 0).toFixed(2));
  const share = Number((split ? total / 2 : total).toFixed(2));
  const cleanEmail = email.trim().toLowerCase();
  const displayFriend = cleanEmail ? cleanEmail.split('@')[0] : 'friend';

  const pressKey = (k) => {
    if (k === '⌫') {
      setAmountStr((prev) => prev.slice(0, -1));
      return;
    }
    if (k === '.' && amountStr.includes('.')) return;
    if (amountStr.includes('.') && amountStr.split('.')[1]?.length >= 2) return;
    if (amountStr.length >= 8) return;
    setAmountStr((prev) => prev + k);
  };

  const preview = cleanEmail && total > 0
    ? iPaid
      ? `${displayFriend} ${t(lang, 'owesYou')} ${formatINR(share)}`
      : `${t(lang, 'youOwe')} ${displayFriend} ${formatINR(share)}`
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
      setAmountStr('');
      setNote('Chai');
      setSplit(false);
      onSaved();
    } catch (err) {
      Alert.alert('Error saving entry', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <View style={s.topBar}>
          <TouchableOpacity onPress={onCancel} style={s.closeBtn}>
            <Text style={s.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={s.title}>{t(lang, 'addEntry')}</Text>
          <View style={{ width: 44 }} />
        </View>

        <SegmentedControl
          options={[
            { label: t(lang, 'iPaid'), value: 'me' },
            { label: t(lang, 'theyPaid'), value: 'them' },
          ]}
          value={payer}
          onChange={setPayer}
          style={{ marginBottom: spacing.md }}
        />

        {/* Big Amount */}
        <View style={s.amtBox}>
          <Text style={s.amtText}>₹{amountStr || '0'}</Text>
          <Text style={s.preview}>{preview}</Text>
        </View>

        {/* With (email) */}
        <Text style={s.label}>With</Text>
        <TextInput
          style={s.input}
          placeholder={t(lang, 'friendEmail')}
          placeholderTextColor="#94A3B8"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        {/* What for chips */}
        <Text style={s.label}>What for</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          <View style={s.chipRow}>
            {NOTE_CHIPS.map((c) => (
              <Chip key={c} label={c} selected={note === c} onPress={() => setNote(c)} />
            ))}
          </View>
        </ScrollView>

        {/* Split Switch */}
        <View style={s.splitRow}>
          <Text style={s.splitLabel}>{t(lang, 'splitEqually')}</Text>
          <Switch
            value={split}
            onValueChange={setSplit}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>

        {/* Custom Numpad */}
        <View style={s.numpad}>
          {NUMPAD.map((k) => (
            <TouchableOpacity
              key={k}
              style={s.numKey}
              onPress={() => pressKey(k)}
              activeOpacity={0.7}
            >
              <Text style={s.numText}>{k}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title={`Send to ${displayFriend}`}
          onPress={save}
          loading={saving}
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { paddingHorizontal: spacing.xl, paddingTop: 48, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: { fontSize: 18, color: colors.ink, fontFamily: fonts.bold },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.ink },
  amtBox: { alignItems: 'center', marginVertical: spacing.sm },
  amtText: { fontFamily: fonts.extrabold, fontSize: 42, color: colors.ink },
  preview: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary, marginTop: 2 },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, marginBottom: 6 },
  input: {
    minHeight: 46,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    marginBottom: 12,
    fontSize: 15,
    fontFamily: fonts.medium,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  chipRow: { flexDirection: 'row', gap: 8 },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 48,
    marginBottom: spacing.md,
  },
  splitLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  numpad: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  numKey: {
    width: '31.5%',
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numText: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
});
