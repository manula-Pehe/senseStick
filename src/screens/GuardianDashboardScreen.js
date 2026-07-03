// src/screens/GuardianDashboardScreen.js
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function GuardianDashboardScreen({ navigation }) {
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigation.reset({ index: 0, routes: [{ name: 'RoleSelect' }] });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Guardian Dashboard</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.welcome}>Welcome, {profile?.full_name || 'Guardian'}</Text>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Linked User Status</Text>
        <View style={styles.statusRow}>
          <View style={styles.dot} />
          <Text style={styles.statusValue}>Online</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.trackCard}
        onPress={() => navigation.navigate('LiveTracking')}
      >
        <Text style={styles.trackText}>View Live Tracking</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1B1B3A' },
  logout: { color: '#E74C3C', fontWeight: '600' },
  welcome: { fontSize: 16, color: '#555555', marginBottom: 20 },
  statusCard: { backgroundColor: '#1B8A5A', borderRadius: 14, padding: 16, marginBottom: 16 },
  statusLabel: { color: '#D5F5E3', fontSize: 13, marginBottom: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80', marginRight: 8 },
  statusValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  trackCard: { backgroundColor: '#EAF7EF', borderRadius: 12, padding: 18, alignItems: 'center' },
  trackText: { color: '#1B8A5A', fontWeight: '600' },
});