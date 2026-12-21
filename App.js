import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { registerForPushNotificationsAsync } from './utils/notifications';
import AuthScreen from './screens/AuthScreen';
import AddScreen from './screens/AddScreen';
import BalancesScreen from './screens/BalancesScreen';
import InboxScreen from './screens/InboxScreen';
import GroupsScreen from './screens/GroupsScreen';
import ProfileScreen from './screens/ProfileScreen';
import ScreenBackground from './components/ScreenBackground';
import { colors, fonts, radius } from './theme';
import { t } from './utils/i18n';

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [tab, setTab] = useState('home'); // 'home' | 'groups' | 'inbox' | 'profile' | 'add'
  const [groupEmails, setGroupEmails] = useState([]);
  const [lang, setLang] = useState('en');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setInitializing(false);
      if (u) registerForPushNotificationsAsync(u.uid);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (__DEV__) return;
    Updates.checkForUpdateAsync()
      .then((res) => {
        if (res.isAvailable) {
          Alert.alert('Update available', 'A new version of IOU is ready.', [
            { text: 'Later', style: 'cancel' },
            {
              text: 'Update',
              onPress: async () => {
                await Updates.fetchUpdateAsync();
                await Updates.reloadAsync();
              },
            },
          ]);
        }
      })
      .catch(() => {});
  }, []);

  if (!fontsLoaded || initializing) {
    return (
      <ScreenBackground style={s.center}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenBackground>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        <AuthScreen lang={lang} />
      </>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="dark" />

      <View style={{ flex: 1 }}>
        {tab === 'home' && (
          <BalancesScreen
            user={user}
            lang={lang}
            onOpenAdd={() => { setGroupEmails([]); setTab('add'); }}
            onOpenInbox={() => setTab('inbox')}
            onOpenProfile={() => setTab('profile')}
          />
        )}
        {tab === 'groups' && (
          <GroupsScreen
            user={user}
            onSplitInGroup={(emails) => {
              setGroupEmails(emails);
              setTab('add');
            }}
          />
        )}
        {tab === 'inbox' && <InboxScreen user={user} lang={lang} />}
        {tab === 'profile' && <ProfileScreen user={user} lang={lang} setLang={setLang} />}
        {tab === 'add' && (
          <AddScreen
            user={user}
            lang={lang}
            initialEmails={groupEmails}
            onSaved={() => { setGroupEmails([]); setTab('home'); }}
            onCancel={() => { setGroupEmails([]); setTab('home'); }}
          />
        )}
      </View>

      {tab !== 'add' && (
        <View style={s.tabBar}>
          <TabItem label="Home" active={tab === 'home'} onPress={() => setTab('home')} />
          <TabItem label="Groups" active={tab === 'groups'} onPress={() => setTab('groups')} />
          <TabItem label="Inbox" active={tab === 'inbox'} onPress={() => setTab('inbox')} />
          <TabItem
            label={t(lang, 'profile')}
            active={tab === 'profile'}
            onPress={() => setTab('profile')}
          />
        </View>
      )}
    </View>
  );
}

const TabItem = ({ label, active, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.85}
    style={[s.tabItem, active && s.tabActive]}
  >
    <Text style={[s.tabText, active && s.tabTextActive]}>{label}</Text>
  </TouchableOpacity>
);

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingBottom: 18,
    gap: 8,
  },
  tabItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.ink,
  },
  tabText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.muted,
  },
  tabTextActive: {
    color: colors.white,
  },
});
