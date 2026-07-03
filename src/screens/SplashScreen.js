import { useEffect } from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('RoleSelect');
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2D1B69" />

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="walk-outline" size={100} color="#FFFFFF" />
          {/* Signal waves */}
          <View style={styles.signalContainer}>
            <View style={[styles.signalArc, styles.signalArc1]} />
            <View style={[styles.signalArc, styles.signalArc2]} />
            <View style={[styles.signalArc, styles.signalArc3]} />
          </View>
        </View>

        <Text style={styles.title}>SENSE STICK</Text>
        <Text style={styles.subtitle}>Smart Guidance, Safer Life</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2D1B69',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  iconContainer: {
    position: 'relative',
    marginBottom: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signalContainer: {
    position: 'absolute',
    top: 5,
    right: -30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signalArc: {
    borderColor: '#FFFFFF',
    borderWidth: 2,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 50,
    position: 'absolute',
  },
  signalArc1: {
    width: 18,
    height: 18,
    top: 10,
    right: 0,
    opacity: 1,
  },
  signalArc2: {
    width: 30,
    height: 30,
    top: 4,
    right: -6,
    opacity: 0.7,
  },
  signalArc3: {
    width: 42,
    height: 42,
    top: -2,
    right: -12,
    opacity: 0.4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: 4,
    marginBottom: 10,
  },
  subtitle: {
    color: '#B8B8D1',
    fontSize: 15,
    letterSpacing: 1,
  },
});