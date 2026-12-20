import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Alert, Modal, TextInput, TouchableOpacity,
} from 'react-native';
import {
  collection, query, where, or, onSnapshot, doc,
  updateDoc, deleteDoc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR } from '../utils/format';
import { t } from '../utils/i18n';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import Card from '../components/Card';
import Button from '../components/Button';

export default function InboxScreen({ user, lang = 'en' }) {
  const [entries, setEntries] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'entries'),
      or(where('fromUid', '==', user.uid), where('toUid', '==', user.uid))
    );
    return onSnapshot(q, (snap) => {
      setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [user.uid]);

  const updateStatus = async (entryId, status) => {
    try {
      await updateDoc(doc(db, 'entries', entryId), { status, updatedAt: serverTimestamp() });
    } catch (err) {
      Alert.alert('Update failed', err.message);
    }
  };

  const removeEntry = (entryId) => {
    Alert.alert(t(lang, 'delete'), 'Delete this entry?', [
      { text: t(lang, 'cancel'), style: 'cancel' },
      {
        text: t(lang, 'delete'),
        style: 'destructive',
        onPress: () => deleteDoc(doc(db, 'entries', entryId)).catch((e) => Alert.alert('Error', e.message)),
      },
    ]);
  };

  const saveEdit = async () => {
    const amt = Number((parseFloat(editAmount) || 0).toFixed(2));
    if (amt <= 0) return Alert.alert('Invalid amount');
    try {
      await updateDoc(doc(db, 'entries', editing.id), {
        amount: amt,
        note: editNote.trim(),
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
      setEditing(null);
    } catch (err) {
      Alert.alert('Edit failed', err.message);
    }
  };

  const items = entries.filter(
    (e) => (e.status === 'pending' && e.creatorUid !== user.uid) || e.status === 'disputed'
  );

  return (
    <ScreenBackground>
      <View style={s.container}>
        <Text style={s.title}>Inbox</Text>

        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={<Text style={s.empty}>Nothing pending right now 🎉</Text>}
          renderItem={({ item }) => {
            const isDisputed = item.status === 'disputed';
            const isCreator = item.creatorUid === user.uid;
            const iAmCreditor = item.toUid === user.uid;
            const otherName = iAmCreditor ? (item.fromName || 'Friend') : (item.toName || 'Friend');

            const summary = item.isSettlement
              ? `${t(lang, 'didYouGet')} ${formatINR(item.amount)}?`
              : iAmCreditor
                ? `${otherName} ${t(lang, 'owesYou')} ${formatINR(item.amount)}`
                : `${t(lang, 'youOwe')} ${otherName} ${formatINR(item.amount)}`;

            return (
              <Card style={s.card}>
                <View style={s.rowBetween}>
                  <Text style={s.summary}>{summary}</Text>
                  {isDisputed && <Text style={s.disputeTag}>Disputed</Text>}
                </View>
                {!!item.note && <Text style={s.note}>{item.note}</Text>}

                {!isDisputed ? (
                  <View style={s.actions}>
                    <Button
                      title={item.isSettlement ? 'Yes, received' : t(lang, 'confirm')}
                      onPress={() => updateStatus(item.id, 'confirmed')}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={item.isSettlement ? 'Not received' : t(lang, 'dispute')}
                      variant="outline"
                      onPress={() => updateStatus(item.id, 'disputed')}
                      style={{ flex: 1 }}
                    />
                  </View>
                ) : isCreator ? (
                  <View style={s.actions}>
                    <Button
                      title={t(lang, 'edit')}
                      onPress={() => {
                        setEditing(item);
                        setEditAmount(String(item.amount));
                        setEditNote(item.note || '');
                      }}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={t(lang, 'delete')}
                      variant="ink"
                      onPress={() => removeEntry(item.id)}
                      style={{ flex: 1 }}
                    />
                  </View>
                ) : null}
              </Card>
            );
          }}
        />

        <Modal visible={!!editing} transparent animationType="fade">
          <View style={s.modalBg}>
            <View style={s.modalCard}>
              <Text style={s.modalTitle}>{t(lang, 'editEntry')}</Text>
              <TextInput
                style={s.input}
                keyboardType="numeric"
                value={editAmount}
                onChangeText={setEditAmount}
                placeholder={t(lang, 'totalAmount')}
                placeholderTextColor="#94A3B8"
              />
              <TextInput
                style={s.input}
                value={editNote}
                onChangeText={setEditNote}
                placeholder={t(lang, 'notePlaceholder')}
                placeholderTextColor="#94A3B8"
              />
              <View style={s.actions}>
                <TouchableOpacity style={[s.modalBtn, { backgroundColor: colors.muted }]} onPress={() => setEditing(null)}>
                  <Text style={s.modalBtnText}>{t(lang, 'cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.modalBtn, { backgroundColor: colors.primary }]} onPress={saveEdit}>
                  <Text style={s.modalBtnText}>{t(lang, 'save')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: 50 },
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.ink, marginBottom: spacing.lg },
  card: { marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summary: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, flex: 1 },
  disputeTag: {
    color: colors.red,
    backgroundColor: colors.redBg,
    fontFamily: fonts.bold,
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  note: { fontFamily: fonts.medium, color: colors.muted, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  empty: { textAlign: 'center', color: colors.muted, fontFamily: fonts.medium, marginTop: 40, fontSize: 15 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15, 42, 71, 0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 20 },
  modalTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, marginBottom: 12 },
  input: {
    minHeight: 46,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    marginBottom: 10,
    fontSize: 16,
    color: colors.ink,
  },
  modalBtn: { flex: 1, minHeight: 44, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
  modalBtnText: { color: colors.white, fontFamily: fonts.bold, fontSize: 15 },
});
