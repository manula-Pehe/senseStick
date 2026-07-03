// src/screens/UserDashboardScreen.js
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function UserDashboardScreen({ navigation }) {
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigation.reset({ index: 0, routes: [{ name: 'RoleSelect' }] });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>User Dashboard</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.welcome}>Welcome, {profile?.full_name || 'User'}</Text>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Stick Status</Text>
        <View style={styles.statusRow}>
          <View style={styles.dot} />
          <Text style={styles.statusValue}>{profile?.status || 'Connected'}</Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>Battery</Text>
          <Text style={styles.infoValue}>{profile?.battery_level ?? 80}%</Text>
        </View>
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>GPS</Text>
          <Text style={styles.infoValue}>Active</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Navigation')}
        >
          <Text style={styles.actionText}>Navigate</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('LiveTracking')}
        >
          <Text style={styles.actionText}>Live Tracking</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1B1B3A' },
  logout: { color: '#E74C3C', fontWeight: '600' },
  welcome: { fontSize: 16, color: '#555555', marginBottom: 20 },
  statusCard: { backgroundColor: '#6B4EFF', borderRadius: 14, padding: 16, marginBottom: 16 },
  statusLabel: { color: '#E0D9FF', fontSize: 13, marginBottom: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80', marginRight: 8 },
  statusValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  infoCard: { flex: 1, backgroundColor: '#F5F5FA', borderRadius: 12, padding: 14 },
  infoLabel: { color: '#888888', fontSize: 12, marginBottom: 4 },
  infoValue: { color: '#1B1B3A', fontSize: 18, fontWeight: 'bold' },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: '#1B1B3A', marginBottom: 10 },
  actionCard: { flex: 1, backgroundColor: '#F0EEFF', borderRadius: 12, padding: 18, alignItems: 'center' },
  actionText: { color: '#6B4EFF', fontWeight: '600' },
});