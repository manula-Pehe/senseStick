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
import { supabase } from '../services/supabase';

export default function RegisterScreen({ navigation, route }) {
  const initialRole = route?.params?.role || 'user';

  const [role, setRole] = useState(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName || !email || !password) {
      Alert.alert('Missing info', 'Please fill in all required fields.');
      return;
    }
    if (role === 'user' && !guardianEmail) {
      Alert.alert('Missing info', "Please enter your guardian's email.");
      return;
    }

    setLoading(true);

    // Step 1: create the auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      setLoading(false);
      Alert.alert('Registration failed', authError.message);
      return;
    }

    const newUserId = authData.user.id;
    let linkedGuardianId = null;

    // Step 2: if registering as User, look up the guardian by email
    if (role === 'user') {
          const { data: guardianProfile, error: guardianLookupError } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', guardianEmail)
            .eq('role', 'guardian')
            .single();

          console.log('GUARDIAN LOOKUP:', JSON.stringify(guardianProfile), guardianLookupError);

          if (guardianLookupError || !guardianProfile) {
            setLoading(false);
            Alert.alert(
              'Guardian not found',
              'No guardian found with that email — ask them to register first.'
            );
            return;
          }
          linkedGuardianId = guardianProfile.id;
        }

    // Step 3: create the profile row
    const { error: profileError } = await supabase.from('profiles').insert({
      id: newUserId,
      role,
      full_name: fullName,
      email,
      linked_guardian_id: linkedGuardianId,
    });

    setLoading(false);

    if (profileError) {
      console.log('PROFILE ERROR:', JSON.stringify(profileError, null, 2));
      Alert.alert('Profile creation failed', profileError.message);
      return;
    }

    Alert.alert('Success', 'Registration complete!', [
      {
        text: 'OK',
        onPress: () =>
          navigation.replace(role === 'user' ? 'UserDashboard' : 'GuardianDashboard'),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>
        {role === 'user' ? 'User Registration' : 'Guardian Registration'}
      </Text>

      <View style={styles.roleToggle}>
        <TouchableOpacity
          style={[styles.roleButton, role === 'user' && styles.roleButtonActiveUser]}
          onPress={() => setRole('user')}
        >
          <Text style={role === 'user' ? styles.roleTextActive : styles.roleText}>User</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.roleButton, role === 'guardian' && styles.roleButtonActiveGuardian]}
          onPress={() => setRole('guardian')}
        >
          <Text style={role === 'guardian' ? styles.roleTextActive : styles.roleText}>
            Guardian
          </Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Full Name"
        value={fullName}
        onChangeText={setFullName}
      />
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

      {role === 'user' && (
        <TextInput
          style={styles.input}
          placeholder="Guardian's Email"
          value={guardianEmail}
          onChangeText={setGuardianEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      )}

      <TouchableOpacity
        style={[styles.button, role === 'guardian' && styles.buttonGuardian]}
        onPress={handleRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login', { role })}>
        <Text style={styles.linkText}>
          Already have an account? <Text style={styles.linkBold}>Login</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 24 },
  heading: { fontSize: 22, fontWeight: 'bold', color: '#1B1B3A', textAlign: 'center', marginBottom: 24 },
  roleToggle: { flexDirection: 'row', marginBottom: 20, backgroundColor: '#F0F0F5', borderRadius: 12, padding: 4 },
  roleButton: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  roleButtonActiveUser: { backgroundColor: '#6B4EFF' },
  roleButtonActiveGuardian: { backgroundColor: '#1B8A5A' },
  roleText: { color: '#555555', fontWeight: '600' },
  roleTextActive: { color: '#FFFFFF', fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#6B4EFF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonGuardian: { backgroundColor: '#1B8A5A' },
  buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
  linkText: { textAlign: 'center', marginTop: 20, color: '#777777' },
  linkBold: { color: '#6B4EFF', fontWeight: '600' },
});