import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function RoleSelectScreen({ navigation }) {
  const selectRole = (role) => {
    navigation.navigate('Login', { role });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Welcome to{'\n'}Sense Stick</Text>
      <Text style={styles.subtext}>Please select your role to continue</Text>

      <TouchableOpacity
        style={[styles.card, styles.userCard]}
        onPress={() => selectRole('user')}
      >
        <Text style={styles.cardTitleUser}>I am a User{'\n'}(Blind User)</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.card, styles.guardianCard]}
        onPress={() => selectRole('guardian')}
      >
        <Text style={styles.cardTitleGuardian}>I am a Guardian</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 24 },
  heading: { fontSize: 24, fontWeight: 'bold', color: '#1B1B3A', textAlign: 'center', marginBottom: 8 },
  subtext: { fontSize: 14, color: '#777777', textAlign: 'center', marginBottom: 32 },
  card: { borderRadius: 16, padding: 20, marginBottom: 16 },
  userCard: { backgroundColor: '#6B4EFF' },
  guardianCard: { backgroundColor: '#F0F0F5' },
  cardTitleUser: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  cardTitleGuardian: { color: '#1B1B3A', fontSize: 18, fontWeight: '600' },
});