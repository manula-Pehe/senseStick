// src/screens/UserDashboardScreen.js
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

export default function UserDashboardScreen({ navigation }) {
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigation.reset({ index: 0, routes: [{ name: 'RoleSelect' }] });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F8FC" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.topBarIcon}
          onPress={handleLogout}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="log-out-outline" size={24} color="#1B1B3A" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>User Dashboard</Text>
        <TouchableOpacity
          style={styles.topBarIcon}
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
        {/* Welcome Text */}
        <Text style={styles.welcome}>
          Welcome back, {profile?.full_name || 'User'} 👋
        </Text>

        {/* Stick Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusCardContent}>
            <View style={styles.statusTextArea}>
              <Text style={styles.statusLabel}>Stick Status</Text>
              <View style={styles.statusRow}>
                <View style={styles.dot} />
                <Text style={styles.statusValue}>
                  {profile?.status || 'Connected'}
                </Text>
              </View>
            </View>
            <View style={styles.statusIconArea}>
              <View style={styles.stickIconCircle}>
                <Ionicons name="cellular-outline" size={32} color="#FFFFFF" />
              </View>
            </View>
          </View>
        </View>

        {/* Info Cards Row */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <View style={styles.infoIconRow}>
              <View style={[styles.infoIconCircle, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="battery-half-outline" size={18} color="#2E7D32" />
              </View>
            </View>
            <Text style={styles.infoLabel}>Battery</Text>
            <Text style={styles.infoValue}>{profile?.battery_level ?? 80}%</Text>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoIconRow}>
              <View style={[styles.infoIconCircle, { backgroundColor: '#EDE7F6' }]}>
                <Ionicons name="location-outline" size={18} color="#6B4EFF" />
              </View>
            </View>
            <Text style={styles.infoLabel}>GPS</Text>
            <View style={styles.gpsActiveRow}>
              <View style={styles.gpsDot} />
              <Text style={styles.infoValue}>Active</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions Section */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('Navigation')}
            activeOpacity={0.75}
          >
            <View style={[styles.actionIconCircle, { backgroundColor: '#EDE7F6' }]}>
              <Ionicons name="navigate-outline" size={26} color="#6B4EFF" />
            </View>
            <Text style={styles.actionText}>Navigate</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('LiveTracking')}
            activeOpacity={0.75}
          >
            <View style={[styles.actionIconCircle, { backgroundColor: '#E3F2FD' }]}>
              <Ionicons name="radio-outline" size={26} color="#1565C0" />
            </View>
            <Text style={styles.actionText}>Live Tracking</Text>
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
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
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
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B1B3A',
  },

  /* ── Scroll ── */
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },

  /* ── Welcome ── */
  welcome: {
    fontSize: 16,
    color: '#777777',
    marginBottom: 20,
  },

  /* ── Status Card ── */
  statusCard: {
    backgroundColor: '#6B4EFF',
    borderRadius: 20,
    padding: 22,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#6B4EFF',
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
    fontSize: 14,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ADE80',
    marginRight: 8,
  },
  statusValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  statusIconArea: {
    marginLeft: 16,
  },
  stickIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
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
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  infoIconRow: {
    marginBottom: 10,
  },
  infoIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoLabel: {
    color: '#999999',
    fontSize: 13,
    marginBottom: 4,
  },
  infoValue: {
    color: '#1B1B3A',
    fontSize: 20,
    fontWeight: 'bold',
  },
  gpsActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
    marginRight: 6,
  },

  /* ── Quick Actions ── */
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1B1B3A',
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
    fontSize: 14,
  },
});