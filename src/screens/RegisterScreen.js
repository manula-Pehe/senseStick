import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

export default function RegisterScreen({ navigation, route }) {
  const initialRole = route?.params?.role || 'user';

  const [role, setRole] = useState(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [secureEntry, setSecureEntry] = useState(true);

  const isGuardian = role === 'guardian';
  const accentColor = isGuardian ? '#1B8A5A' : '#6B4EFF';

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

    let linkedGuardianId = null;

    // Step 1: if registering as User, look up the guardian by email FIRST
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

    // Step 2: create the auth user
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.navigate('RoleSelect')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="arrow-back" size={24} color="#1B1B3A" />
          </TouchableOpacity>

          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={[styles.heading, { color: accentColor }]}>
              {isGuardian ? 'Guardian Registration' : 'User Registration'}
            </Text>
            <Text style={styles.subtext}>Create your account to get started</Text>

            {/* Avatar Circle */}
            <View style={[styles.avatarCircle, { backgroundColor: accentColor }]}>
              <Ionicons
                name={isGuardian ? 'people' : 'person-add'}
                size={34}
                color="#FFFFFF"
              />
            </View>
          </View>

          {/* Role Toggle */}
          <View style={styles.roleToggle}>
            <TouchableOpacity
              style={[
                styles.roleButton,
                role === 'user' && { backgroundColor: '#6B4EFF' },
              ]}
              onPress={() => setRole('user')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="person"
                size={16}
                color={role === 'user' ? '#FFFFFF' : '#777777'}
                style={styles.roleIcon}
              />
              <Text style={role === 'user' ? styles.roleTextActive : styles.roleText}>
                User
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.roleButton,
                role === 'guardian' && { backgroundColor: '#1B8A5A' },
              ]}
              onPress={() => setRole('guardian')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="people"
                size={16}
                color={role === 'guardian' ? '#FFFFFF' : '#777777'}
                style={styles.roleIcon}
              />
              <Text style={role === 'guardian' ? styles.roleTextActive : styles.roleText}>
                Guardian
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            {/* Full Name Input */}
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#AAAAAA" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#BBBBBB"
                value={fullName}
                onChangeText={setFullName}
                returnKeyType="next"
              />
            </View>

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#AAAAAA" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#BBBBBB"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                returnKeyType="next"
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#AAAAAA" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#BBBBBB"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={secureEntry}
                returnKeyType={role === 'user' ? 'next' : 'done'}
              />
              <TouchableOpacity
                onPress={() => setSecureEntry(!secureEntry)}
                style={styles.eyeButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={secureEntry ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color="#AAAAAA"
                />
              </TouchableOpacity>
            </View>

            {/* Guardian Email Input (only for user role) */}
            {role === 'user' && (
              <View style={styles.inputContainer}>
                <Ionicons name="shield-outline" size={20} color="#AAAAAA" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Guardian's Email"
                  placeholderTextColor="#BBBBBB"
                  value={guardianEmail}
                  onChangeText={setGuardianEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />
              </View>
            )}

            {/* Register Button */}
            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: accentColor },
                loading && styles.buttonDisabled,
              ]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Register</Text>
              )}
            </TouchableOpacity>

            {/* Login Link */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Login', { role })}
              style={styles.loginLink}
              hitSlop={{ top: 8, bottom: 8 }}
            >
              <Text style={styles.linkText}>
                Already have an account?{' '}
                <Text style={[styles.linkBold, { color: accentColor }]}>Login</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 16,
    paddingBottom: 32,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingRight: 16,
    marginBottom: 8,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 28,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtext: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    marginBottom: 20,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  roleToggle: {
    flexDirection: 'row',
    marginBottom: 28,
    backgroundColor: '#F4F4F7',
    borderRadius: 14,
    padding: 4,
  },
  roleButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIcon: {
    marginRight: 6,
  },
  roleText: {
    color: '#777777',
    fontWeight: '600',
    fontSize: 14,
  },
  roleTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  formSection: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#EEEEEE',
    marginBottom: 22,
    paddingBottom: 10,
  },
  inputIcon: {
    marginRight: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#333333',
    paddingVertical: 4,
  },
  eyeButton: {
    padding: 6,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 17,
  },
  loginLink: {
    paddingVertical: 8,
  },
  linkText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#999999',
    fontSize: 14,
  },
  linkBold: {
    fontWeight: '700',
  },
});