import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  Alert, ActivityIndicator, RefreshControl, Modal, TextInput,
} from 'react-native';
import {
  collection, query, where, or, onSnapshot, doc,
  updateDoc, deleteDoc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR } from '../utils/format';
import { t } from '../utils/i18n';
import HistoryScreen from './HistoryScreen';

export default function BalancesScreen({ user, lang = 'en' }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'entries'),
      or(where('fromUid', '==', user.uid), where('toUid', '==', user.uid))
    );

    const unsub = onSnapshot(q, (snap) => {
      setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
      setRefreshing(false);
      setError(null);
    }, () => {
      setError(t(lang, 'networkError'));
      setLoading(false);
      setRefreshing(false);
    });

    return unsub;
  }, [user.uid, lang]);

  const updateStatus = async (entryId, status) => {
    try {
      await updateDoc(doc(db, 'entries', entryId), {
        status,
        updatedAt: serverTimestamp(),
      });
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
        onPress: async () => {
          try {
            await deleteDoc(doc(db, 'entries', entryId));
          } catch (err) {
            Alert.alert('Delete failed', err.message);
          }
        },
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

  if (selectedPerson) {
    return (
      <HistoryScreen
        user={user}
        person={selectedPerson}
        entries={entries}
        lang={lang}
        onBack={() => setSelectedPerson(null)}
      />
    );
  }

  if (loading) {
    return <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 40 }} />;
  }

  const hasReminder = entries.some(
    (e) => e.status === 'confirmed' && e.fromUid === user.uid && e.remindedAt
  );
  const needsResponse = entries.filter(
    (e) => e.status === 'pending' && e.creatorUid !== user.uid
  );
  const disputed = entries.filter((e) => e.status === 'disputed');
  const confirmed = entries.filter((e) => e.status === 'confirmed');

  // fromUid = debtor (owes), toUid = creditor (is owed)
  const balances = {};
  confirmed.forEach((e) => {
    const iAmCreditor = e.toUid === user.uid;
    const otherUid = iAmCreditor ? e.fromUid : e.toUid;
    const otherName = iAmCreditor ? (e.fromName || 'Friend') : (e.toName || 'Friend');

    if (!balances[otherUid]) {
      balances[otherUid] = { uid: otherUid, name: otherName, amount: 0 };
    }
    balances[otherUid].amount += iAmCreditor ? e.amount : -e.amount;
  });

  const list = Object.values(balances).map((b) => ({
    ...b,
    amount: Number(b.amount.toFixed(2)),
  }));
  const net = Number(list.reduce((sum, b) => sum + b.amount, 0).toFixed(2));

  return (
    <View style={{ flex: 1 }}>
      <Text style={s.title}>{t(lang, 'balances')}</Text>
      {error && <Text style={s.errorText}>{error}</Text>}

      {hasReminder && (
        <View style={s.reminderBanner}>
          <Text style={s.reminderText}>🔔 {t(lang, 'remindedBanner')}</Text>
        </View>
      )}

      <Text style={[s.net, { color: net >= 0 ? '#16a34a' : '#dc2626' }]}>
        {net === 0
          ? t(lang, 'allSettled')
          : net > 0
            ? `${t(lang, 'overallGet')} ${formatINR(net)}`
            : `${t(lang, 'overallOwe')} ${formatINR(Math.abs(net))}`}
      </Text>

      <FlatList
        data={list}
        keyExtractor={(b) => b.uid}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} />
        }
        ListHeaderComponent={
          <>
            {needsResponse.length > 0 && (
              <View style={s.section}>
                <Text style={s.sectionTitle}>{t(lang, 'needsResponse')}</Text>
                {needsResponse.map((item) => {
                  const iAmCreditor = item.toUid === user.uid;
                  const otherName = iAmCreditor ? (item.fromName || 'Friend') : (item.toName || 'Friend');
                  const summary = item.isSettlement
                    ? `${t(lang, 'didYouGet')} ${formatINR(item.amount)}?`
                    : iAmCreditor
                      ? `${otherName} ${t(lang, 'owesYou')} ${formatINR(item.amount)}`
                      : `${t(lang, 'youOwe')} ${otherName} ${formatINR(item.amount)}`;

                  return (
                    <View key={item.id} style={s.pendingCard}>
                      <View>
                        <Text style={s.cardName}>{summary}</Text>
                        {!!item.note && <Text style={s.cardSub}>{item.note}</Text>}
                      </View>
                      <View style={s.actions}>
                        <TouchableOpacity
                          style={[s.actionBtn, s.confirmBtn]}
                          onPress={() => updateStatus(item.id, 'confirmed')}
                        >
                          <Text style={s.actionText}>{t(lang, 'confirm')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[s.actionBtn, s.disputeBtn]}
                          onPress={() => updateStatus(item.id, 'disputed')}
                        >
                          <Text style={s.actionText}>{t(lang, 'dispute')}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {disputed.length > 0 && (
              <View style={s.section}>
                <Text style={[s.sectionTitle, { color: '#dc2626' }]}>{t(lang, 'disputedEntries')}</Text>
                {disputed.map((item) => {
                  const isCreator = item.creatorUid === user.uid;
                  return (
                    <View key={item.id} style={s.disputedCard}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={s.cardName}>{item.note || 'IOU'} · {formatINR(item.amount)}</Text>
                        <Text style={s.disputeTag}>{t(lang, 'dispute')}</Text>
                      </View>
                      {isCreator && (
                        <View style={s.actions}>
                          <TouchableOpacity
                            style={[s.actionBtn, { backgroundColor: '#4f46e5' }]}
                            onPress={() => {
                              setEditing(item);
                              setEditAmount(String(item.amount));
                              setEditNote(item.note || '');
                            }}
                          >
                            <Text style={s.actionText}>{t(lang, 'edit')}</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[s.actionBtn, s.disputeBtn]}
                            onPress={() => removeEntry(item.id)}
                          >
                            <Text style={s.actionText}>{t(lang, 'delete')}</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </>
        }
        ListEmptyComponent={<Text style={s.empty}>{t(lang, 'noBalances')}</Text>}
        renderItem={({ item }) => {
          const initial = (item.name || '?').trim()[0].toUpperCase();
          return (
            <TouchableOpacity style={s.card} onPress={() => setSelectedPerson(item)}>
              <View style={s.cardLeft}>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{initial}</Text>
                </View>
                <View>
                  <Text style={s.cardName}>{item.name}</Text>
                  <Text style={s.cardSub}>
                    {item.amount > 0 ? t(lang, 'owesYou') : item.amount < 0 ? t(lang, 'youOwe') : t(lang, 'settled')}
                  </Text>
                </View>
              </View>
              <Text style={[s.cardAmt, { color: item.amount >= 0 ? '#16a34a' : '#dc2626' }]}>
                {formatINR(Math.abs(item.amount))}
              </Text>
            </TouchableOpacity>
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
              placeholderTextColor="#9ca3af"
            />
            <TextInput
              style={s.input}
              value={editNote}
              onChangeText={setEditNote}
              placeholder={t(lang, 'notePlaceholder')}
              placeholderTextColor="#9ca3af"
            />
            <View style={s.actions}>
              <TouchableOpacity style={[s.actionBtn, { backgroundColor: '#888' }]} onPress={() => setEditing(null)}>
                <Text style={s.actionText}>{t(lang, 'cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.actionBtn, { backgroundColor: '#4f46e5' }]} onPress={saveEdit}>
                <Text style={s.actionText}>{t(lang, 'save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', marginBottom: 12 },
  net: { fontSize: 18, fontWeight: '600', marginBottom: 16 },
  errorText: { color: '#dc2626', marginBottom: 10, fontWeight: '600' },
  reminderBanner: {
    backgroundColor: '#fef3c7', padding: 12, borderRadius: 10, marginBottom: 12,
  },
  reminderText: { color: '#92400e', fontWeight: '600' },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#4f46e5', marginBottom: 8, textTransform: 'uppercase' },
  pendingCard: {
    padding: 14, borderRadius: 12, backgroundColor: '#eef2ff',
    marginBottom: 8, borderWidth: 1, borderColor: '#c7d2fe',
  },
  disputedCard: {
    padding: 14, borderRadius: 12, backgroundColor: '#fef2f2',
    marginBottom: 8, borderWidth: 1, borderColor: '#fecaca',
  },
  disputeTag: { color: '#dc2626', fontWeight: '700', fontSize: 12, textTransform: 'uppercase' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  confirmBtn: { backgroundColor: '#16a34a' },
  disputeBtn: { backgroundColor: '#dc2626' },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  card: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, borderRadius: 14, backgroundColor: '#fff', marginBottom: 10,
    borderWidth: 1, borderColor: '#f1f5f9',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: '#eef2ff',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#4f46e5', fontSize: 18, fontWeight: '700' },
  cardName: { fontSize: 18, fontWeight: '700' },
  cardSub: { color: '#666', marginTop: 2 },
  cardAmt: { fontSize: 22, fontWeight: '700' },
  empty: { color: '#888', marginTop: 20, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, marginBottom: 10, fontSize: 16, color: '#111827' },
});
