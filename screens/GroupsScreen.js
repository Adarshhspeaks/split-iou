import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  TextInput, Alert, ActivityIndicator,
} from 'react-native';
import {
  collection, query, where, onSnapshot, addDoc, getDocs, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { colors, fonts, radius, spacing } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import Card from '../components/Card';
import Button from '../components/Button';
import Chip from '../components/Chip';
import BottomSheet from '../components/BottomSheet';

export default function GroupsScreen({ user, onSplitInGroup }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [memberEmails, setMemberEmails] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'groups'),
      where('memberUids', 'array-contains', user.uid)
    );
    return onSnapshot(
      q,
      (snap) => {
        setGroups(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [user.uid]);

  const addMember = () => {
    const clean = emailInput.trim().toLowerCase();
    if (!clean) return;
    if (clean === user.email?.toLowerCase()) {
      return Alert.alert('Note', 'You are automatically included in the group.');
    }
    if (!memberEmails.includes(clean)) {
      setMemberEmails((p) => [...p, clean]);
    }
    setEmailInput('');
  };

  const createGroup = async () => {
    if (!groupName.trim() || memberEmails.length === 0) {
      return Alert.alert('Missing details', 'Enter a group name and at least 1 friend email.');
    }
    setSaving(true);
    try {
      const memberUids = [user.uid];
      const memberNames = { [user.uid]: user.displayName || user.email };
      const allEmails = [user.email.toLowerCase()];

      for (const em of memberEmails) {
        const snap = await getDocs(query(collection(db, 'users'), where('email', '==', em)));
        if (snap.empty) {
          setSaving(false);
          return Alert.alert('User not found', `No registered user with email ${em}.`);
        }
        const u = snap.docs[0].data();
        if (!memberUids.includes(u.uid)) {
          memberUids.push(u.uid);
          memberNames[u.uid] = u.name || u.email;
          allEmails.push(em);
        }
      }

      await addDoc(collection(db, 'groups'), {
        name: groupName.trim(),
        creatorUid: user.uid,
        memberUids,
        memberEmails: allEmails,
        memberNames,
        createdAt: serverTimestamp(),
      });

      setGroupName('');
      setMemberEmails([]);
      setCreateOpen(false);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenBackground>
      <View style={s.container}>
        <View style={s.header}>
          <Text style={s.title}>Groups</Text>
          <TouchableOpacity style={s.newBtn} onPress={() => setCreateOpen(true)}>
            <Text style={s.newBtnText}>+ New Group</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={groups}
            keyExtractor={(g) => g.id}
            contentContainerStyle={{ paddingBottom: 30 }}
            ListEmptyComponent={
              <Text style={s.empty}>No groups yet. Create one for trips or flatmates!</Text>
            }
            renderItem={({ item }) => {
              const otherEmails = (item.memberEmails || []).filter(
                (em) => em !== user.email?.toLowerCase()
              );
              const names = Object.values(item.memberNames || {}).join(', ');
              return (
                <Card style={s.card}>
                  <Text style={s.groupName}>{item.name}</Text>
                  <Text style={s.members}>{names}</Text>
                  <Button
                    title="Split expense in group"
                    onPress={() => onSplitInGroup(otherEmails, item.id)}
                    style={{ marginTop: 12 }}
                  />
                </Card>
              );
            }}
          />
        )}

        <BottomSheet visible={createOpen} onClose={() => setCreateOpen(false)}>
          <Text style={s.sheetTitle}>New Group</Text>
          <TextInput
            style={s.input}
            placeholder="Group name (e.g. Goa Trip, Flat 302)"
            placeholderTextColor="#94A3B8"
            value={groupName}
            onChangeText={setGroupName}
          />
          <View style={s.emailRow}>
            <TextInput
              style={[s.input, { flex: 1, marginBottom: 0 }]}
              placeholder="Friend's email"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={emailInput}
              onChangeText={setEmailInput}
              onSubmitEditing={addMember}
            />
            <TouchableOpacity style={s.addBtn} onPress={addMember}>
              <Text style={s.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {memberEmails.length > 0 && (
            <View style={s.chips}>
              {memberEmails.map((em) => (
                <Chip
                  key={em}
                  label={`${em.split('@')[0]} ✕`}
                  selected
                  onPress={() => setMemberEmails((p) => p.filter((x) => x !== em))}
                />
              ))}
            </View>
          )}

          <Button title="Create Group" onPress={createGroup} loading={saving} />
        </BottomSheet>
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
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.ink },
  newBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: radius.full,
    justifyContent: 'center',
  },
  newBtnText: { color: colors.white, fontFamily: fonts.bold, fontSize: 14 },
  card: { marginBottom: 12 },
  groupName: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.ink },
  members: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginTop: 4 },
  empty: {
    textAlign: 'center',
    color: colors.muted,
    fontFamily: fonts.medium,
    marginTop: 40,
    fontSize: 15,
  },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.ink, marginBottom: 12 },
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
  emailRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  addBtn: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    justifyContent: 'center',
  },
  addBtnText: { color: colors.white, fontFamily: fonts.bold, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
});
