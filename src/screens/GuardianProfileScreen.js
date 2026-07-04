import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';
import { useEffect, useState } from 'react';

export default function GuardianProfileScreen({ navigation }) {
  const { profile, signOut } = useAuth();
  const [linkedUserName, setLinkedUserName] = useState(null);

  useEffect(() => {
    const fetchLinkedUser = async () => {
      if (!profile?.id) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('linked_guardian_id', profile.id)
        .maybeSingle();
      if (!error && data) {
        setLinkedUserName(data.full_name);
      }
    };
    fetchLinkedUser();
  }, [profile]);

  const handleLogout = async () => {
    await signOut();
    navigation.reset({ index: 0, routes: [{ name: 'RoleSelect' }] });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F8FC" />

      {/* ── Top Bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>Profile</Text>
      </View>

      <View style={styles.container}>
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={50} color="#FFFFFF" />
          </View>
          <Text style={styles.nameText} textBreakStrategy="simple">{profile?.full_name || 'Guardian'}</Text>
          <Text style={styles.emailText} textBreakStrategy="simple">{profile?.email}</Text>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role:</Text>
            <Text style={styles.infoValue}>Guardian</Text>
          </View>
          {linkedUserName || profile?.linked_guardian_id ? (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel} textBreakStrategy="simple">Linked User:</Text>
                <Text style={styles.infoValue} textBreakStrategy="simple">{linkedUserName || profile?.linked_guardian_id}</Text>
              </View>
            </>
          ) : null}
        </View>
        
        <View style={styles.spacer} />

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F8FC',
  },
  topBar: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: '#F8F8FC',
  },
  topBarTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 'bold',
    color: '#1B1B3A',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#1B8A5A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'visible',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  nameText: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 'bold',
    color: '#1B1B3A',
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
    marginBottom: 4,
  },
  emailText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    alignSelf: 'stretch',
    color: '#999999',
    includeFontPadding: false,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    overflow: 'visible',
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  infoLabel: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
    color: '#777777',
    fontWeight: '500',
    includeFontPadding: false,
  },
  infoValue: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
    color: '#1B1B3A',
    fontWeight: '600',
    includeFontPadding: false,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },
  spacer: {
    flex: 1,
  },
  logoutButton: {
    backgroundColor: '#E74C3C',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 30,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
    alignSelf: 'stretch',
  },
});
