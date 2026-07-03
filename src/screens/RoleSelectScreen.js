import { Platform, SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function RoleSelectScreen({ navigation }) {
  const selectRole = (role) => {
    navigation.navigate('Login', { role });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        {/* Top spacer for visual balance */}
        <View style={styles.topSpacer} />

        {/* Header */}
        <View style={styles.headerSection}>
          <Text style={styles.welcomeLabel}>Welcome to</Text>
          <Text style={styles.appName}>Sense Stick</Text>
          <Text style={styles.subtext}>Please select your role to continue</Text>
        </View>

        {/* Cards */}
        <View style={styles.cardsSection}>
          <TouchableOpacity
            style={[styles.card, styles.userCard]}
            onPress={() => selectRole('user')}
            activeOpacity={0.75}
          >
            <View style={styles.cardContent}>
              <View style={styles.userIconCircle}>
                <Ionicons name="person" size={28} color="#FFFFFF" />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardLabel}>I am a</Text>
                <Text style={styles.cardTitleUser}>User</Text>
                <Text style={styles.cardSubLabel}>(Blind User)</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="rgba(255,255,255,0.5)" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.card, styles.guardianCard]}
            onPress={() => selectRole('guardian')}
            activeOpacity={0.75}
          >
            <View style={styles.cardContent}>
              <View style={styles.guardianIconCircle}>
                <Ionicons name="people" size={28} color="#555555" />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardLabelDark}>I am a</Text>
                <Text style={styles.cardTitleGuardian}>Guardian</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="rgba(0,0,0,0.2)" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footerSection}>
          <Text style={styles.footerText}>You can change this later in settings</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    paddingHorizontal: 28,
  },
  topSpacer: {
    flex: 1.2,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 36,
  },
  welcomeLabel: {
    fontSize: 18,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 4,
  },
  appName: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#1B1B3A',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtext: {
    fontSize: 15,
    color: '#999999',
    textAlign: 'center',
  },
  cardsSection: {
    marginBottom: 12,
  },
  card: {
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 20,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  userCard: {
    backgroundColor: '#7B5EBF',
  },
  guardianCard: {
    backgroundColor: '#F5F5F8',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  guardianIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,0,0,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    marginBottom: 2,
  },
  cardLabelDark: {
    color: '#999999',
    fontSize: 13,
    marginBottom: 2,
  },
  cardTitleUser: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  cardSubLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    marginTop: 2,
  },
  cardTitleGuardian: {
    color: '#1B1B3A',
    fontSize: 24,
    fontWeight: 'bold',
  },
  footerSection: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 32,
  },
  footerText: {
    color: '#BBBBBB',
    fontSize: 13,
    textAlign: 'center',
  },
});