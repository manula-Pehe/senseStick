import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';

export default function LoginScreen({ navigation, route }) {
  const role = route?.params?.role || 'user';
  const { fetchProfile } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing info', 'Please enter your email and password.');
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      Alert.alert('Login failed', error.message);
      return;
    }

    // fetch the profile to know the role, then route accordingly
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    setLoading(false);

    if (profileError || !profileData) {
      Alert.alert('Error', 'Could not load your profile.');
      return;
    }

    navigation.replace(
      profileData.role === 'user' ? 'UserDashboard' : 'GuardianDashboard'
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>
        {role === 'user' ? 'User Login' : 'Guardian Login'}
      </Text>
      <Text style={styles.subtext}>Login to continue</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
        <Text style={styles.forgotText}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, role === 'guardian' && styles.buttonGuardian]}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register', { role })}>
        <Text style={styles.linkText}>
          Don't have an account? <Text style={styles.linkBold}>Register</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 24 },
  heading: { fontSize: 22, fontWeight: 'bold', color: '#1B1B3A', textAlign: 'center', marginBottom: 4 },
  subtext: { fontSize: 14, color: '#777777', textAlign: 'center', marginBottom: 28 },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 15,
  },
  forgotText: { textAlign: 'right', color: '#6B4EFF', marginBottom: 20, fontSize: 13 },
  button: {
    backgroundColor: '#6B4EFF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonGuardian: { backgroundColor: '#1B8A5A' },
  buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
  linkText: { textAlign: 'center', marginTop: 20, color: '#777777' },
  linkBold: { color: '#6B4EFF', fontWeight: '600' },
});