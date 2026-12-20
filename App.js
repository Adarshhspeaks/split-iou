import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import * as Updates from 'expo-updates';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import AuthScreen from './screens/AuthScreen';
import AddScreen from './screens/AddScreen';
import BalancesScreen from './screens/BalancesScreen';
import ProfileScreen from './screens/ProfileScreen';
import { t } from './utils/i18n';

export default function App() {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [tab, setTab] = useState('add');
  const [lang, setLang] = useState('en');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setInitializing(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (__DEV__) return;
    Updates.checkForUpdateAsync()
      .then((res) => {
        if (res.isAvailable) {
          Alert.alert('Update available', 'A new version of Split IOU is ready.', [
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

  if (initializing) {
    return (
      <SafeAreaView style={s.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={s.container}>
        <AuthScreen lang={lang} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container}>
      <View style={s.tabs}>
        <Tab label={t(lang, 'add')} active={tab === 'add'} onPress={() => setTab('add')} />
        <Tab label={t(lang, 'balances')} active={tab === 'balances'} onPress={() => setTab('balances')} />
        <Tab label={t(lang, 'profile')} active={tab === 'profile'} onPress={() => setTab('profile')} />
      </View>

      {tab === 'add' && (
        <AddScreen user={user} lang={lang} onSaved={() => setTab('balances')} />
      )}
      {tab === 'balances' && (
        <BalancesScreen user={user} lang={lang} />
      )}
      {tab === 'profile' && (
        <ProfileScreen user={user} lang={lang} setLang={setLang} />
      )}
    </SafeAreaView>
  );
}

const Tab = ({ label, active, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.tab, active && s.tabActive]}>
    <Text style={[s.tabText, active && { color: '#4f46e5' }]}>{label}</Text>
  </TouchableOpacity>
);

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  container: { flex: 1, padding: 20, paddingTop: 50, backgroundColor: '#fff' },
  tabs: { flexDirection: 'row', marginBottom: 20 },
  tab: {
    flex: 1, paddingVertical: 12, alignItems: 'center',
    borderBottomWidth: 2, borderBottomColor: '#eee',
  },
  tabActive: { borderBottomColor: '#4f46e5' },
  tabText: { fontWeight: '600', color: '#888' },
});
