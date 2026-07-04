// src/screens/GuardianProfileScreen.js
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Alert,
  ScrollView,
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
  const [linkedLoading, setLinkedLoading] = useState(true);

  useEffect(() => {
    const fetchLinkedUser = async () => {
      if (!profile?.id) {
        setLinkedLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('linked_guardian_id', profile.id)
        .maybeSingle();
      if (!error && data) {
        setLinkedUserName(data.full_name);
      }
      setLinkedLoading(false);
    };
    fetchLinkedUser();
  }, [profile]);

  const handleLogout = async () => {
    await signOut();
    navigation.reset({ index: 0, routes: [{ name: 'RoleSelect' }] });
  };

  const handleComingSoon = () => {
    Alert.alert('Coming Soon', 'This feature will be available in a future update.');
  };

  // Format created_at → "July 2026" style
  const memberSince = (() => {
    if (!profile?.created_at) return null;
    try {
      return new Date(profile.created_at).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return null;
    }
  })();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F8FC" />

      {/* ── Top Bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle} textBreakStrategy="simple">
          Profile
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ── Profile Hero ── */}
        <View style={styles.heroSection}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={56} color="#FFFFFF" />
          </View>
          <Text style={styles.nameText} textBreakStrategy="simple">
            {profile?.full_name || 'Guardian'}
          </Text>
          <Text style={styles.emailText} textBreakStrategy="simple">
            {profile?.email || '—'}
          </Text>
          <View style={styles.rolePill}>
            <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" style={styles.pillIcon} />
            <Text style={styles.rolePillText}>Guardian</Text>
          </View>
        </View>

        {/* ── Linked User Card ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconCircle}>
              <Ionicons name="person-circle-outline" size={20} color="#1B8A5A" />
            </View>
            <Text style={styles.cardHeaderLabel}>Monitoring</Text>
          </View>
          <View style={styles.divider} />
          {linkedLoading ? (
            <Text style={styles.linkedLoadingText}>Loading...</Text>
          ) : linkedUserName ? (
            <View style={styles.linkedUserRow}>
              <View style={styles.linkedAvatarSmall}>
                <Ionicons name="person" size={18} color="#1B8A5A" />
              </View>
              <Text style={styles.linkedUserName} textBreakStrategy="simple">
                {linkedUserName}
              </Text>
              <View style={styles.linkedActivePill}>
                <Text style={styles.linkedActivePillText}>Active</Text>
              </View>
            </View>
          ) : (
            <View style={styles.noLinkedRow}>
              <Ionicons name="person-add-outline" size={18} color="#BBBBBB" style={{ marginRight: 10 }} />
              <Text style={styles.noLinkedText}>No user linked yet</Text>
            </View>
          )}
        </View>

        {/* ── Account Info Card ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconCircle}>
              <Ionicons name="information-circle-outline" size={20} color="#1B8A5A" />
            </View>
            <Text style={styles.cardHeaderLabel}>Account</Text>
          </View>
          <View style={styles.divider} />

          {/* Role row */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role</Text>
            <View style={styles.infoValueWrapper}>
              <Text style={styles.infoValue} textBreakStrategy="simple">
                Guardian
              </Text>
            </View>
          </View>

          {/* Member Since row — only shown when created_at is available */}
          {memberSince ? (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Member Since</Text>
                <View style={styles.infoValueWrapper}>
                  <Text style={styles.infoValue} textBreakStrategy="simple">
                    {memberSince}
                  </Text>
                </View>
              </View>
            </>
          ) : null}
        </View>

        {/* ── Settings / Support Card ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconCircle}>
              <Ionicons name="settings-outline" size={20} color="#1B8A5A" />
            </View>
            <Text style={styles.cardHeaderLabel}>Settings</Text>
          </View>
          <View style={styles.divider} />

          {/* Notification Preferences */}
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={handleComingSoon}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={20} color="#555555" style={styles.settingsIcon} />
            <Text style={styles.settingsLabel}>Notification Preferences</Text>
            <Ionicons name="chevron-forward" size={18} color="#CCCCCC" />
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Help & Support */}
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={handleComingSoon}
            activeOpacity={0.7}
          >
            <Ionicons name="help-circle-outline" size={20} color="#555555" style={styles.settingsIcon} />
            <Text style={styles.settingsLabel}>Help &amp; Support</Text>
            <Ionicons name="chevron-forward" size={18} color="#CCCCCC" />
          </TouchableOpacity>
        </View>

        {/* ── Logout Button ── */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color="#E74C3C" style={styles.logoutIcon} />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F8FC',
  },

  /* ── Top Bar ── */
  topBar: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#F8F8FC',
  },
  topBarTitle: {
    alignSelf: 'stretch',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 'bold',
    color: '#1B1B3A',
    includeFontPadding: false,
    textAlign: 'center',
  },

  /* ── Scroll ── */
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  /* ── Hero Section ── */
  heroSection: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 28,
  },
  avatarCircle: {
    width: 114,
    height: 114,
    borderRadius: 57,
    backgroundColor: '#1B8A5A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    overflow: 'visible',
    elevation: 6,
    shadowColor: '#1B8A5A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  nameText: {
    fontSize: 24,
    lineHeight: 32,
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
    color: '#999999',
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
    marginBottom: 14,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B8A5A',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  pillIcon: {
    marginRight: 5,
  },
  rolePillText: {
    minWidth: 80,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    includeFontPadding: false,
  },

  /* ── Shared Card ── */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 16,
    overflow: 'visible',
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  cardHeaderLabel: {
    minWidth: 100,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: '#1B1B3A',
    includeFontPadding: false,
  },

  /* ── Divider ── */
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },

  /* ── Linked User Card content ── */
  linkedLoadingText: {
    fontSize: 14,
    color: '#BBBBBB',
    includeFontPadding: false,
    paddingVertical: 4,
  },
  linkedUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  linkedAvatarSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  linkedUserName: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    color: '#1B1B3A',
    includeFontPadding: false,
  },
  linkedActivePill: {
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginLeft: 10,
  },
  linkedActivePillText: {
    minWidth: 50,
    color: '#1B8A5A',
    fontSize: 12,
    fontWeight: '700',
    includeFontPadding: false,
  },
  noLinkedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  noLinkedText: {
    minWidth: 140,
    fontSize: 14,
    color: '#BBBBBB',
    includeFontPadding: false,
  },

  /* ── Account Info rows ── */
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  infoLabel: {
    fontSize: 15,
    lineHeight: 22,
    color: '#777777',
    fontWeight: '500',
    includeFontPadding: false,
    flex: 1,
  },
  infoValueWrapper: {
    minWidth: 80,
    alignItems: 'flex-end',
  },
  infoValue: {
    alignSelf: 'stretch',
    fontSize: 15,
    lineHeight: 22,
    color: '#1B1B3A',
    fontWeight: '600',
    includeFontPadding: false,
    textAlign: 'right',
  },

  /* ── Settings rows ── */
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  settingsIcon: {
    marginRight: 14,
  },
  settingsLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: '#333333',
    includeFontPadding: false,
  },

  /* ── Logout ── */
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 24,
    marginTop: 4,
    borderWidth: 1.5,
    borderColor: '#E74C3C',
    overflow: 'visible',
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  logoutIcon: {
    marginRight: 8,
  },
  logoutButtonText: {
    minWidth: 70,
    color: '#E74C3C',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
