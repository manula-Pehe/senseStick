// src/screens/GuardianDashboardScreen.js
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';

export default function GuardianDashboardScreen({ navigation }) {
  const { profile, loading } = useAuth();
  const [linkedUserProfile, setLinkedUserProfile] = useState(null);

  useEffect(() => {
    if (!profile?.id) return;
    
    let channel = null;

    const fetchLinkedUser = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('linked_guardian_id', profile.id)
        .maybeSingle();
      
      if (!error && data) {
        setLinkedUserProfile(data);

        channel = supabase
          .channel(`guardian-dashboard-status-${Date.now()}`)
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${data.id}` }, (payload) => {
            setLinkedUserProfile((prev) => ({ ...prev, ...payload.new }));
          })
          .subscribe();
      }
    };
    fetchLinkedUser();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8F8FC" />
        <ActivityIndicator size="large" color="#1B8A5A" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F8FC" />

      {/* ── Top Bar ── */}
      <View style={styles.topBar}>
        <View style={{ width: 40 }} />
        <Text style={styles.topBarTitle} textBreakStrategy="simple">Guardian Dashboard</Text>
        <TouchableOpacity
          style={styles.topBarIcon}
          onPress={() => Alert.alert('Coming Soon', 'Notifications will be available in a future update.')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="notifications-outline" size={24} color="#1B1B3A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ── User Status Card ── */}
        <View style={[styles.statusCard, linkedUserProfile?.connection_status === 'disconnected' && { backgroundColor: '#E74C3C', shadowColor: '#E74C3C' }]}>
          <View style={styles.statusCardContent}>
            <View style={styles.statusTextArea}>
              <Text style={styles.statusLabel}>User Status</Text>
              <Text style={styles.userName}>
                {linkedUserProfile?.full_name || 'User'}
              </Text>
              <View style={styles.statusRow}>
                <View style={[styles.onlineDot, linkedUserProfile?.connection_status === 'disconnected' && { backgroundColor: '#FFFFFF', opacity: 0.8 }]} />
                <View style={styles.statusValueWrapper}>
                  <Text style={styles.statusValue} textBreakStrategy="simple">{linkedUserProfile?.connection_status === 'disconnected' ? 'Offline' : 'Online'}</Text>
                </View>
              </View>
            </View>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={30} color={linkedUserProfile?.connection_status === 'disconnected' ? "#E74C3C" : "#1B8A5A"} />
            </View>
          </View>
        </View>

        {linkedUserProfile?.connection_status === 'disconnected' && (
          <View style={styles.warningCard}>
            <Ionicons name="warning-outline" size={20} color="#E74C3C" style={{ marginRight: 8, marginTop: 2 }} />
            <Text style={styles.warningText}>
              {linkedUserProfile?.full_name || 'User'}'s stick is currently disconnected. Location history is still available.
            </Text>
          </View>
        )}

        {/* ── Live Location Card ── */}
        <TouchableOpacity
          style={styles.liveLocationCard}
          onPress={() => navigation.navigate('LiveTracking')}
          activeOpacity={0.75}
        >
          <View style={styles.liveLocationContent}>
            <View style={styles.liveLocationTextArea}>
              <Text style={styles.liveLocationTitle}>Live Location</Text>
              <Text style={styles.liveLocationLink}>See on Map</Text>
            </View>
            <View style={styles.locationPinCircle}>
              <Ionicons name="location" size={26} color="#1B8A5A" />
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Info Cards Row ── */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Battery</Text>
            <View style={styles.infoValueRow}>
              <View style={[styles.infoIconCircle, linkedUserProfile?.connection_status === 'disconnected' ? { backgroundColor: '#F5F5F5' } : { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name={linkedUserProfile?.connection_status === 'disconnected' ? "battery-dead-outline" : "battery-half-outline"} size={16} color={linkedUserProfile?.connection_status === 'disconnected' ? "#999999" : "#2E7D32"} />
              </View>
              <View style={styles.infoValueWrapper}>
                <Text style={[styles.infoValue, linkedUserProfile?.connection_status === 'disconnected' && { color: '#999999', fontSize: 16 }]}>
                  {linkedUserProfile?.connection_status === 'disconnected' ? 'Unavailable' : '80%'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Last Update</Text>
            <Text style={styles.infoValue}>1 min ago</Text>
          </View>
        </View>

        {/* ── Quick Actions ── */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('LiveTracking')}
            activeOpacity={0.75}
          >
            <View style={[styles.actionIconCircle, { backgroundColor: '#E8F5E9' }]}>
              <Ionicons name="time-outline" size={26} color="#1B8A5A" />
            </View>
            <Text style={styles.actionText}>Location History</Text>
          </TouchableOpacity>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  topBarIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  topBarTitle: {
    flex: 1,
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
    paddingBottom: 32,
  },

  /* ── User Status Card ── */
  statusCard: {
    backgroundColor: '#1B8A5A',
    borderRadius: 20,
    padding: 22,
    marginBottom: 14,
    overflow: 'visible',
    elevation: 4,
    shadowColor: '#1B8A5A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  statusCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusTextArea: {
    flex: 1,
  },
  statusLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    marginBottom: 4,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 'bold',
    alignSelf: 'stretch',
    includeFontPadding: false,
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  onlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ADE80',
    marginRight: 8,
  },
  statusValueWrapper: {
    minWidth: 100,
  },
  statusValue: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    includeFontPadding: false,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
    overflow: 'visible',
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  /* ── Warning Card ── */
  warningCard: {
    backgroundColor: '#FDEDED',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F7C6C6',
  },
  warningText: {
    flex: 1,
    color: '#E74C3C',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    includeFontPadding: false,
  },

  /* ── Live Location Card ── */
  liveLocationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    overflow: 'visible',
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  liveLocationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveLocationTextArea: {
    flex: 1,
  },
  liveLocationTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    color: '#1B1B3A',
    includeFontPadding: false,
    marginBottom: 4,
  },
  liveLocationLink: {
    fontSize: 14,
    lineHeight: 20,
    color: '#1B8A5A',
    fontWeight: '600',
    includeFontPadding: false,
  },
  locationPinCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },

  /* ── Info Cards ── */
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    overflow: 'visible',
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  infoLabel: {
    color: '#999999',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    marginBottom: 8,
  },
  infoValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  infoValueWrapper: {
    minWidth: 90,
  },
  infoValue: {
    color: '#1B1B3A',
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 'bold',
    includeFontPadding: false,
  },

  /* ── Quick Actions ── */
  sectionTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700',
    color: '#1B1B3A',
    includeFontPadding: false,
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 22,
    paddingHorizontal: 14,
    alignItems: 'center',
    overflow: 'visible',
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  actionIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionText: {
    color: '#1B1B3A',
    fontWeight: '600',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
  },
});