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
import { sendPushNotification } from '../utils/notifications';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import Avatar from '../components/Avatar';
import Card from '../components/Card';
import Button from '../components/Button';
import BottomSheet from '../components/BottomSheet';
import AmountText from '../components/AmountText';

export default function HistoryScreen({ user, person, entries, lang = 'en', onBack }) {
  const [otherUpi, setOtherUpi] = useState('');
  const [upiSheetOpen, setUpiSheetOpen] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'users', person.uid))
      .then((snap) => {
        if (snap.exists()) setOtherUpi(snap.data().upiId || '');
      })
      .catch(() => {});
  }, [person.uid]);

  const history = entries
    .filter((e) => e.fromUid === person.uid || e.toUid === person.uid)
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));

  const absAmt = Number(Math.abs(person.amount).toFixed(2));

  const openUpiApp = async () => {
    if (!otherUpi) {
      return Alert.alert('No UPI ID', `${person.name} has not added a UPI ID yet.`);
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
      setUpiSheetOpen(false);
      Alert.alert('Sent', `Waiting for ${person.name} to confirm receiving ${formatINR(absAmt)}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const remind = async (entryId) => {
    try {
      await updateDoc(doc(db, 'entries', entryId), {
        remindedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      sendPushNotification(
        person.uid,
        'Payment reminder on IOU',
        `${user.displayName || 'Your friend'} reminded you about ${formatINR(absAmt)}`
      );
      Alert.alert('Reminded', 'Reminder sent.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const remindOnWhatsApp = () => {
    const msg = `Hey ${person.name}, gentle reminder: ${formatINR(absAmt)} is pending on IOU!`;
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`).catch(() =>
      Alert.alert('WhatsApp', 'Could not open WhatsApp.')
    );
  };

  const oldestDue = history.find(
    (e) => e.status === 'confirmed' && e.toUid === user.uid && isOlderThan7Days(e.createdAt)
  );

  return (
    <ScreenBackground>
      <View style={s.container}>
        <TouchableOpacity onPress={onBack} style={s.backBtn} activeOpacity={0.8}>
          <Text style={s.backText}>← {t(lang, 'back')}</Text>
        </TouchableOpacity>

        <View style={s.personHeader}>
          <Avatar name={person.name} size={52} />
          <View>
            <Text style={s.title}>{person.name}</Text>
            <Text style={[s.net, { color: person.amount >= 0 ? colors.green : colors.red }]}>
              {person.amount === 0
                ? t(lang, 'settled')
                : person.amount > 0
                  ? `${t(lang, 'owesYou')} ${formatINR(absAmt)}`
                  : `${t(lang, 'youOwe')} ${formatINR(absAmt)}`}
            </Text>
          </View>
        </View>

        {person.amount < 0 && (
          <View style={s.actionRow}>
            <Button
              title={t(lang, 'payViaUpi')}
              onPress={() => setUpiSheetOpen(true)}
              style={{ flex: 1 }}
            />
            <Button
              title="Mark as settled"
              variant="outline"
              onPress={markAsPaid}
              style={{ flex: 1 }}
            />
          </View>
        )}

        {person.amount > 0 && (
          <View style={s.actionRow}>
            {oldestDue && (
              <Button
                title={t(lang, 'remind')}
                variant="ink"
                onPress={() => remind(oldestDue.id)}
                style={{ flex: 1 }}
              />
            )}
            <Button
              title="WhatsApp"
              variant="outline"
              onPress={remindOnWhatsApp}
              style={{ flex: 1 }}
            />
          </View>
        )}

        <Text style={s.sectionTitle}>Activity</Text>

        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 30 }}
          renderItem={({ item }) => {
            const iAmCreditor = item.toUid === user.uid;
            const oldDue = item.status === 'confirmed' && isOlderThan7Days(item.createdAt);
            const badgeBg =
              item.status === 'confirmed'
                ? colors.greenBg
                : item.status === 'disputed'
                  ? colors.redBg
                  : colors.amberBg;
            const badgeColor =
              item.status === 'confirmed'
                ? colors.green
                : item.status === 'disputed'
                  ? colors.red
                  : colors.amber;

            return (
              <Card style={s.actCard}>
                <View style={{ flex: 1 }}>
                  <Text style={s.note}>{item.note || 'IOU'}</Text>
                  <View style={s.metaRow}>
                    <Text style={s.date}>{formatDate(item.createdAt)}</Text>
                    <View style={[s.statusPill, { backgroundColor: badgeBg }]}>
                      <Text style={[s.statusText, { color: badgeColor }]}>{item.status}</Text>
                    </View>
                    {oldDue && (
                      <View style={[s.statusPill, { backgroundColor: colors.amberBg }]}>
                        <Text style={[s.statusText, { color: colors.amber }]}>{t(lang, 'oldDue')}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <AmountText
                  value={item.amount}
                  prefix={iAmCreditor ? '+' : '-'}
                  style={[s.amt, { color: iAmCreditor ? colors.green : colors.red }]}
                />
              </Card>
            );
          }}
        />

        {/* UPI Bottom Sheet */}
        <BottomSheet visible={upiSheetOpen} onClose={() => setUpiSheetOpen(false)}>
          <Text style={s.sheetTitle}>Pay {person.name}</Text>
          <AmountText value={absAmt} style={s.sheetAmt} />
          <Text style={s.sheetUpi}>
            UPI ID: {otherUpi || 'Not set by user'}
          </Text>
          <Button title="Open UPI app" onPress={openUpiApp} style={{ marginBottom: 10 }} />
          <Button title="I have paid" variant="outline" onPress={markAsPaid} />
        </BottomSheet>
      </View>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: 50 },
  backBtn: { minHeight: 44, justifyContent: 'center', marginBottom: 4 },
  backText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 16 },
  personHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: spacing.lg },
  title: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.ink },
  net: { fontFamily: fonts.bold, fontSize: 15, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: spacing.lg },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.muted,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  actCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  note: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  date: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  statusText: { fontFamily: fonts.bold, fontSize: 11, textTransform: 'capitalize' },
  amt: { fontFamily: fonts.extrabold, fontSize: 17 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, textAlign: 'center' },
  sheetAmt: {
    fontFamily: fonts.extrabold,
    fontSize: 36,
    color: colors.primary,
    textAlign: 'center',
    marginVertical: 8,
  },
  sheetUpi: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 20,
  },
});
