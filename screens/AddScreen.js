import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ScrollView, Switch, FlatList,
} from 'react-native';
import * as Contacts from 'expo-contacts/legacy';
import {
  collection, query, where, or, getDocs, addDoc, serverTimestamp, limit,
} from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR } from '../utils/format';
import { t } from '../utils/i18n';
import { sendPushNotification } from '../utils/notifications';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import SegmentedControl from '../components/SegmentedControl';
import Chip from '../components/Chip';
import Button from '../components/Button';
import BottomSheet from '../components/BottomSheet';

const NOTE_CHIPS = ['Chai', 'Milk', 'Food', 'Auto', 'Other'];
const NUMPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];

export default function AddScreen({ user, lang = 'en', initialEmails = [], onSaved, onCancel }) {
  const [emailInput, setEmailInput] = useState('');
  const [selectedEmails, setSelectedEmails] = useState(initialEmails);
  const [recentFriends, setRecentFriends] = useState([]);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contactsList, setContactsList] = useState([]);
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('Chai');
  const [payer, setPayer] = useState('me');
  const [split, setSplit] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'entries'),
      or(where('fromUid', '==', user.uid), where('toUid', '==', user.uid)),
      limit(20)
    );
    getDocs(q)
      .then((snap) => {
        const map = {};
        snap.docs.forEach((d) => {
          const e = d.data();
          const otherUid = e.fromUid === user.uid ? e.toUid : e.fromUid;
          const otherName = e.fromUid === user.uid ? e.toName : e.fromName;
          if (otherUid && otherName && !map[otherUid]) {
            map[otherUid] = { uid: otherUid, name: otherName };
          }
        });
        setRecentFriends(Object.values(map).slice(0, 5));
      })
      .catch(() => {});
  }, [user.uid]);

  const addEmailToGroup = (raw) => {
    const clean = raw.trim().toLowerCase();
    if (!clean) return;
    if (clean === user.email?.toLowerCase()) {
      return Alert.alert('Invalid email', 'You cannot add yourself.');
    }
    if (!selectedEmails.includes(clean)) {
      setSelectedEmails((prev) => [...prev, clean]);
    }
    setEmailInput('');
  };

  const openContacts = async () => {
    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== 'granted') {
      return Alert.alert('Permission needed', 'Allow contacts access to pick a friend.');
    }
    const { data } = await Contacts.getContactsAsync({
      fields: [Contacts.Fields.Emails, Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
    });
    const list = data
      .filter((c) => (c.emails && c.emails.length > 0) || (c.phoneNumbers && c.phoneNumbers.length > 0))
      .map((c) => ({
        id: c.id,
        name: c.name || 'Contact',
        email: c.emails?.[0]?.email?.toLowerCase() || '',
        phone: c.phoneNumbers?.[0]?.number || '',
      }));
    setContactsList(list);
    setContactsOpen(true);
  };

  const iPaid = payer === 'me';
  const total = Number((parseFloat(amountStr) || 0).toFixed(2));
  const targets = selectedEmails.length > 0
    ? selectedEmails
    : emailInput.trim()
      ? [emailInput.trim().toLowerCase()]
      : [];
  const isGroup = targets.length > 1;
  const divisor = isGroup ? targets.length + 1 : split ? 2 : 1;
  const share = Number((total / divisor).toFixed(2));

  const pressKey = (k) => {
    if (k === '⌫') return setAmountStr((p) => p.slice(0, -1));
    if (k === '.' && amountStr.includes('.')) return;
    if (amountStr.includes('.') && amountStr.split('.')[1]?.length >= 2) return;
    if (amountStr.length >= 8) return;
    setAmountStr((p) => p + k);
  };

  const preview = targets.length > 0 && total > 0
    ? isGroup
      ? `${targets.length} friends · ${formatINR(share)} each`
      : iPaid
        ? `${targets[0].split('@')[0]} ${t(lang, 'owesYou')} ${formatINR(share)}`
        : `${t(lang, 'youOwe')} ${targets[0].split('@')[0]} ${formatINR(share)}`
    : t(lang, 'fillDetails');

  const save = async () => {
    if (targets.length === 0 || total <= 0) {
      return Alert.alert('Missing details', 'Enter at least one friend email and an amount.');
    }
    if (targets.includes(user.email?.toLowerCase())) {
      return Alert.alert('Invalid email', 'You cannot add an entry with yourself.');
    }

    setSaving(true);
    try {
      const myName = user.displayName || user.email;
      for (const targetEmail of targets) {
        const q = query(collection(db, 'users'), where('email', '==', targetEmail));
        const snap = await getDocs(q);
        if (snap.empty) {
          setSaving(false);
          return Alert.alert('User not found', `No registered user with email ${targetEmail}.`);
        }
        const other = snap.docs[0].data();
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
          split: split || isGroup,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        sendPushNotification(
          other.uid,
          'New IOU on IOU',
          `${myName} added ${formatINR(share)} for ${note.trim() || 'IOU'}`
        );
      }

      setEmailInput('');
      setSelectedEmails([]);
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

        <View style={s.amtBox}>
          <Text style={s.amtText}>₹{amountStr || '0'}</Text>
          <Text style={s.preview}>{preview}</Text>
        </View>

        <View style={s.withHeader}>
          <Text style={s.label}>With (add 1 or more for group split)</Text>
          <TouchableOpacity onPress={openContacts}>
            <Text style={s.contactsLink}>+ Contacts</Text>
          </TouchableOpacity>
        </View>

        <View style={s.emailRow}>
          <TextInput
            style={[s.input, { flex: 1, marginBottom: 0 }]}
            placeholder={t(lang, 'friendEmail')}
            placeholderTextColor="#94A3B8"
            keyboardType="email-address"
            autoCapitalize="none"
            value={emailInput}
            onChangeText={setEmailInput}
            onSubmitEditing={() => addEmailToGroup(emailInput)}
          />
          <TouchableOpacity style={s.addChipBtn} onPress={() => addEmailToGroup(emailInput)}>
            <Text style={s.addChipText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {selectedEmails.length > 0 && (
          <View style={s.selectedRow}>
            {selectedEmails.map((em) => (
              <Chip
                key={em}
                label={`${em.split('@')[0]} ✕`}
                selected
                onPress={() => setSelectedEmails((p) => p.filter((x) => x !== em))}
              />
            ))}
          </View>
        )}

        {recentFriends.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={s.chipRow}>
              {recentFriends.map((f) => (
                <Chip
                  key={f.uid}
                  label={f.name}
                  selected={false}
                  onPress={async () => {
                    const snap = await getDocs(
                      query(collection(db, 'users'), where('uid', '==', f.uid))
                    );
                    if (!snap.empty) addEmailToGroup(snap.docs[0].data().email);
                  }}
                />
              ))}
            </View>
          </ScrollView>
        )}

        <Text style={s.label}>What for</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          <View style={s.chipRow}>
            {NOTE_CHIPS.map((c) => (
              <Chip key={c} label={c} selected={note === c} onPress={() => setNote(c)} />
            ))}
          </View>
        </ScrollView>

        {!isGroup && (
          <View style={s.splitRow}>
            <Text style={s.splitLabel}>{t(lang, 'splitEqually')}</Text>
            <Switch
              value={split}
              onValueChange={setSplit}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
        )}

        <View style={s.numpad}>
          {NUMPAD.map((k) => (
            <TouchableOpacity key={k} style={s.numKey} onPress={() => pressKey(k)} activeOpacity={0.7}>
              <Text style={s.numText}>{k}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title={isGroup ? `Split with ${targets.length} friends` : `Send to ${targets[0]?.split('@')[0] || 'friend'}`}
          onPress={save}
          loading={saving}
          style={{ marginTop: spacing.md }}
        />

        <BottomSheet visible={contactsOpen} onClose={() => setContactsOpen(false)}>
          <Text style={s.sheetTitle}>Pick from Contacts</Text>
          <FlatList
            data={contactsList}
            keyExtractor={(c) => c.id}
            style={{ maxHeight: 320 }}
            ListEmptyComponent={<Text style={s.emptyContacts}>No contacts with email found.</Text>}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={s.contactRow}
                onPress={() => {
                  if (item.email) {
                    addEmailToGroup(item.email);
                    setContactsOpen(false);
                  } else {
                    Alert.alert('No email', `${item.name} (${item.phone}) has no email saved. Enter their registered email manually.`);
                  }
                }}
              >
                <Text style={s.contactName}>{item.name}</Text>
                <Text style={s.contactEmail}>{item.email || item.phone}</Text>
              </TouchableOpacity>
            )}
          />
        </BottomSheet>
      </ScrollView>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { paddingHorizontal: spacing.xl, paddingTop: 48, paddingBottom: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  closeBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white,
    borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center',
  },
  closeText: { fontSize: 18, color: colors.ink, fontFamily: fonts.bold },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.ink },
  amtBox: { alignItems: 'center', marginVertical: spacing.sm },
  amtText: { fontFamily: fonts.extrabold, fontSize: 42, color: colors.ink },
  preview: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary, marginTop: 2 },
  withHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, marginBottom: 6 },
  contactsLink: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  emailRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  input: {
    minHeight: 46, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: 14, marginBottom: 12, fontSize: 15, fontFamily: fonts.medium,
    color: colors.ink, backgroundColor: colors.white,
  },
  addChipBtn: {
    minHeight: 46, paddingHorizontal: 14, borderRadius: radius.md,
    backgroundColor: colors.ink, justifyContent: 'center', alignItems: 'center',
  },
  addChipText: { color: colors.white, fontFamily: fonts.bold, fontSize: 14 },
  selectedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chipRow: { flexDirection: 'row', gap: 8 },
  splitRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 14, minHeight: 48, marginBottom: spacing.md,
  },
  splitLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  numpad: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  numKey: {
    width: '31.5%', minHeight: 48, borderRadius: radius.md, backgroundColor: colors.white,
    borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center',
  },
  numText: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.ink, marginBottom: 12 },
  emptyContacts: { textAlign: 'center', color: colors.muted, paddingVertical: 20 },
  contactRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  contactName: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  contactEmail: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
});
