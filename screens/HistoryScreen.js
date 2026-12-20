import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, Alert, Linking,
} from 'react-native';
import {
  doc, getDoc, addDoc, updateDoc, collection, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR, formatDate, isOlderThan7Days } from '../utils/format';
import { t } from '../utils/i18n';

export default function HistoryScreen({ user, person, entries, lang = 'en', onBack }) {
  const [otherUpi, setOtherUpi] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'users', person.uid))
      .then((snap) => {
        if (snap.exists()) setOtherUpi(snap.data().upiId || '');
      })
      .catch(() => {});
  }, [person.uid]);

  const history = entries
    .filter((e) => e.fromUid === person.uid || e.toUid === person.uid)
    .sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || 0;
      const tb = b.createdAt?.toMillis?.() || 0;
      return tb - ta;
    });

  const absAmt = Number(Math.abs(person.amount).toFixed(2));

  const payViaUpi = async () => {
    if (!otherUpi) {
      return Alert.alert('No UPI ID', `${person.name} has not added a UPI ID in their profile yet.`);
    }
    const url = `upi://pay?pa=${encodeURIComponent(otherUpi)}&pn=${encodeURIComponent(person.name)}&am=${absAmt}&cu=INR&tn=${encodeURIComponent('IOU settle')}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        return Alert.alert('UPI', t(lang, 'noUpiApp'));
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('UPI', t(lang, 'noUpiApp'));
    }
  };

  const markAsPaid = async () => {
    try {
      await addDoc(collection(db, 'entries'), {
        creatorUid: user.uid,
        fromUid: person.uid,
        toUid: user.uid,
        fromName: person.name,
        toName: user.displayName || user.email,
        amount: absAmt,
        totalAmount: absAmt,
        note: 'UPI settlement',
        split: false,
        isSettlement: true,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      Alert.alert('Sent', `Waiting for ${person.name} to confirm receiving ${formatINR(absAmt)}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const remind = async (entryId) => {
    try {
      // TODO: Send push notification when dev build is added
      await updateDoc(doc(db, 'entries', entryId), {
        remindedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      Alert.alert('Reminded', 'In-app reminder sent.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <TouchableOpacity onPress={onBack} style={s.backBtn}>
        <Text style={s.backText}>← {t(lang, 'back')}</Text>
      </TouchableOpacity>

      <Text style={s.title}>{person.name}</Text>
      <Text style={[s.net, { color: person.amount >= 0 ? '#16a34a' : '#dc2626' }]}>
        {person.amount === 0
          ? t(lang, 'settled')
          : person.amount > 0
            ? `${t(lang, 'owesYou')} ${formatINR(absAmt)}`
            : `${t(lang, 'youOwe')} ${formatINR(absAmt)}`}
      </Text>

      {person.amount < 0 && (
        <View style={s.upiRow}>
          <TouchableOpacity style={s.upiBtn} onPress={payViaUpi}>
            <Text style={s.upiText}>{t(lang, 'payViaUpi')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.paidBtn} onPress={markAsPaid}>
            <Text style={s.paidText}>{t(lang, 'markAsPaid')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const iAmCreditor = item.toUid === user.uid;
          const oldDue = item.status === 'confirmed' && isOlderThan7Days(item.createdAt);
          return (
            <View style={s.card}>
              <View style={{ flex: 1 }}>
                <Text style={s.note}>{item.note || 'IOU'}</Text>
                <Text style={s.meta}>
                  {formatDate(item.createdAt)} · {item.status}
                </Text>
                {oldDue && (
                  <View style={s.badgeRow}>
                    <Text style={s.oldBadge}>{t(lang, 'oldDue')}</Text>
                    {iAmCreditor && (
                      <TouchableOpacity onPress={() => remind(item.id)}>
                        <Text style={s.remindLink}>{t(lang, 'remind')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
              <Text style={[s.amt, { color: iAmCreditor ? '#16a34a' : '#dc2626' }]}>
                {iAmCreditor ? '+' : '-'}{formatINR(item.amount)}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  backBtn: { marginBottom: 8 },
  backText: { color: '#4f46e5', fontWeight: '600', fontSize: 16 },
  title: { fontSize: 26, fontWeight: '700' },
  net: { fontSize: 18, fontWeight: '600', marginBottom: 14 },
  upiRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  upiBtn: { flex: 1, backgroundColor: '#4f46e5', padding: 14, borderRadius: 12, alignItems: 'center' },
  upiText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  paidBtn: { flex: 1, backgroundColor: '#16a34a', padding: 14, borderRadius: 12, alignItems: 'center' },
  paidText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  card: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14, borderRadius: 12, backgroundColor: '#f5f5f7', marginBottom: 10,
  },
  note: { fontSize: 16, fontWeight: '600' },
  meta: { color: '#666', fontSize: 13, marginTop: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  oldBadge: {
    backgroundColor: '#fef3c7', color: '#b45309', fontSize: 12,
    fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6,
  },
  remindLink: { color: '#4f46e5', fontWeight: '700', fontSize: 13 },
  amt: { fontSize: 18, fontWeight: '700' },
});
