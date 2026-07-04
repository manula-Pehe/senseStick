import { useEffect, useRef } from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function SplashScreen({ navigation }) {
  const { session, profile, loading } = useAuth();
  const hasNavigated = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      // After branding delay, poll until auth loading resolves
      const checkAuth = () => {
        if (hasNavigated.current) return;
        if (loading) {
          // Auth still loading — re-check shortly
          setTimeout(checkAuth, 200);
          return;
        }
        hasNavigated.current = true;
        if (session && profile) {
          navigation.replace(
            profile.role === 'user' ? 'UserDashboard' : 'GuardianDashboard'
          );
        } else {
          navigation.replace('RoleSelect');
        }
      };
      checkAuth();
    }, 2000);
    return () => clearTimeout(timer);
  }, [loading, session, profile]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2D1B69" />

      <View style={styles.content}>
        <Text style={styles.title} textBreakStrategy="simple">SENSE STICK</Text>
        <Text style={styles.subtitle} textBreakStrategy="simple">Smart Guidance, Safer Life</Text>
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

  title: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 42,
    fontWeight: 'bold',
    letterSpacing: 2,
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
    marginBottom: 10,
  },
  subtitle: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
    letterSpacing: 0.5,
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
  },
});