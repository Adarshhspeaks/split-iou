import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, RefreshControl, TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, query, where, or, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { formatINR } from '../utils/format';
import { t } from '../utils/i18n';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import Avatar from '../components/Avatar';
import Chip from '../components/Chip';
import AmountText from '../components/AmountText';
import HistoryScreen from './HistoryScreen';

export default function BalancesScreen({
  user,
  lang = 'en',
  onOpenAdd,
  onOpenInbox,
  onOpenProfile,
}) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'get' | 'owe'
  const [search, setSearch] = useState('');
  const [selectedPerson, setSelectedPerson] = useState(null);

  useEffect(() => {
    const q = query(
      collection(db, 'entries'),
      or(where('fromUid', '==', user.uid), where('toUid', '==', user.uid))
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
        setRefreshing(false);
        setError(null);
      },
      () => {
        setError(t(lang, 'networkError'));
        setLoading(false);
        setRefreshing(false);
      }
    );
    return unsub;
  }, [user.uid, lang]);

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

  const pendingCount = entries.filter(
    (e) => e.status === 'pending' && e.creatorUid !== user.uid
  ).length;
  const hasReminder = entries.some(
    (e) => e.status === 'confirmed' && e.fromUid === user.uid && e.remindedAt
  );
  const confirmed = entries.filter((e) => e.status === 'confirmed');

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

  const allPeople = Object.values(balances).map((b) => ({
    ...b,
    amount: Number(b.amount.toFixed(2)),
  }));

  const totalGet = Number(
    allPeople.filter((p) => p.amount > 0).reduce((s, p) => s + p.amount, 0).toFixed(2)
  );
  const totalOwe = Number(
    allPeople.filter((p) => p.amount < 0).reduce((s, p) => s + Math.abs(p.amount), 0).toFixed(2)
  );
  const net = Number((totalGet - totalOwe).toFixed(2));

  const now = new Date();
  const thisMonthTotal = Number(
    confirmed
      .filter((e) => {
        const d = e.createdAt?.toDate?.();
        return d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, e) => sum + (e.amount || 0), 0)
      .toFixed(2)
  );

  const filtered = allPeople.filter((p) => {
    if (filter === 'get' && p.amount <= 0) return false;
    if (filter === 'owe' && p.amount >= 0) return false;
    if (search.trim() && !p.name.toLowerCase().includes(search.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  const firstName = (user.displayName || user.email || 'Friend').split(' ')[0];

  return (
    <ScreenBackground>
      <View style={s.container}>
        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>Hi, {firstName}</Text>
            <Text style={s.subGreeting}>IOU</Text>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity style={s.bellBtn} onPress={onOpenInbox} activeOpacity={0.8}>
              <Text style={s.bellIcon}>🔔</Text>
              {pendingCount > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{pendingCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={onOpenProfile} activeOpacity={0.8}>
              <Avatar name={user.displayName || user.email} size={44} />
            </TouchableOpacity>
          </View>
        </View>

        {error && <Text style={s.errorText}>{error}</Text>}

        {hasReminder && (
          <View style={s.reminderBanner}>
            <Text style={s.reminderText}>🔔 {t(lang, 'remindedBanner')}</Text>
          </View>
        )}

        {/* Gradient Balance Card */}
        <LinearGradient colors={colors.heroGradient} style={s.heroCard}>
          <Text style={s.heroLabel}>
            {net === 0
              ? t(lang, 'allSettled')
              : net > 0
                ? t(lang, 'overallGet')
                : t(lang, 'overallOwe')}
          </Text>
          <AmountText value={Math.abs(net)} style={s.heroAmount} />

          <View style={s.splitBar}>
            <View style={s.splitCol}>
              <Text style={s.splitLabel}>You get</Text>
              <Text style={s.splitVal}>{formatINR(totalGet)}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.splitCol}>
              <Text style={s.splitLabel}>You owe</Text>
              <Text style={s.splitVal}>{formatINR(totalOwe)}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.splitCol}>
              <Text style={s.splitLabel}>This month</Text>
              <Text style={s.splitVal}>{formatINR(thisMonthTotal)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Search */}
        <TextInput
          style={s.searchInput}
          placeholder="Search friend..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />

        {/* Filter Chips */}
        <View style={s.chips}>
          <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Owe you" selected={filter === 'get'} onPress={() => setFilter('get')} />
          <Chip label="You owe" selected={filter === 'owe'} onPress={() => setFilter('owe')} />
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(b) => b.uid}
            contentContainerStyle={{ paddingBottom: 100 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} />
            }
            ListEmptyComponent={<Text style={s.empty}>{t(lang, 'noBalances')}</Text>}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={s.personCard}
                onPress={() => setSelectedPerson(item)}
                activeOpacity={0.85}
              >
                <View style={s.personLeft}>
                  <Avatar name={item.name} size={44} />
                  <View>
                    <Text style={s.personName}>{item.name}</Text>
                    <Text style={s.personSub}>
                      {item.amount > 0
                        ? t(lang, 'owesYou')
                        : item.amount < 0
                          ? t(lang, 'youOwe')
                          : t(lang, 'settled')}
                    </Text>
                  </View>
                </View>
                <AmountText
                  value={Math.abs(item.amount)}
                  style={[
                    s.personAmt,
                    { color: item.amount >= 0 ? colors.green : colors.red },
                  ]}
                />
              </TouchableOpacity>
            )}
          />
        )}

        {/* FAB */}
        <TouchableOpacity style={s.fab} onPress={onOpenAdd} activeOpacity={0.85}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>
      </View>
    </ScreenBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: 50 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  greeting: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.ink },
  subGreeting: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellIcon: { fontSize: 18 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.red,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: colors.white, fontSize: 11, fontFamily: fonts.bold },
  errorText: { color: colors.red, fontFamily: fonts.semibold, marginBottom: 8 },
  reminderBanner: {
    backgroundColor: colors.amberBg,
    padding: 12,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  reminderText: { color: colors.amber, fontFamily: fonts.semibold, fontSize: 13 },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    shadowColor: colors.primary,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontFamily: fonts.semibold, fontSize: 14 },
  heroAmount: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 34, marginTop: 4 },
  splitBar: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.22)',
  },
  splitCol: { flex: 1 },
  splitLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.medium, fontSize: 12 },
  splitVal: { color: colors.white, fontFamily: fonts.bold, fontSize: 16, marginTop: 2 },
  divider: { width: 1, backgroundColor: 'rgba(255,255,255,0.25)', marginHorizontal: 12 },
  chips: { flexDirection: 'row', gap: 8, marginBottom: spacing.md },
  searchInput: {
    minHeight: 44,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    marginBottom: spacing.sm,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
  },
  personCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: 10,
    minHeight: 72,
  },
  personLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personName: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  personSub: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginTop: 2 },
  personAmt: { fontFamily: fonts.extrabold, fontSize: 18 },
  empty: {
    textAlign: 'center',
    color: colors.muted,
    fontFamily: fonts.medium,
    marginTop: 32,
    fontSize: 15,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabText: { color: colors.white, fontSize: 30, fontFamily: fonts.bold, lineHeight: 34 },
});
