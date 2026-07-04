import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';

export default function LoginScreen({ navigation, route }) {
  const role = route?.params?.role || 'user';
  const { fetchProfile } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [secureEntry, setSecureEntry] = useState(true);

  const isGuardian = role === 'guardian';
  const accentColor = isGuardian ? '#1B8A5A' : '#6B4EFF';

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
            <Text style={[styles.heading, { color: accentColor }]} textBreakStrategy="simple">
              {isGuardian ? 'Guardian Login' : 'User Login'}
            </Text>
            <Text style={styles.subtext} textBreakStrategy="simple">Login to continue</Text>

            {/* Avatar Circle */}
            <View style={[styles.avatarCircle, { backgroundColor: accentColor }]}>
              <Ionicons
                name={isGuardian ? 'people' : 'person'}
                size={36}
                color="#FFFFFF"
              />
            </View>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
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
                returnKeyType="done"
                onSubmitEditing={handleLogin}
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

            {/* Forgot Password */}
            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.forgotText} textBreakStrategy="simple">Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: accentColor },
                loading && styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText} textBreakStrategy="simple">Login</Text>
              )}
            </TouchableOpacity>

            {/* Register Link */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Register', { role })}
              style={styles.registerLink}
              hitSlop={{ top: 8, bottom: 8 }}
            >
              <Text style={styles.linkText}>
                Don't have an account?{' '}
                <Text style={[styles.linkBold, { color: accentColor }]}>Register</Text>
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
    marginBottom: 12,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  heading: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 'bold',
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
    marginBottom: 6,
  },
  subtext: {
    fontSize: 14,
    lineHeight: 20,
    color: '#999999',
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
    marginBottom: 24,
  },
  avatarCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  formSection: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#EEEEEE',
    marginBottom: 24,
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
  forgotText: {
    textAlign: 'center',
    color: '#999999',
    marginBottom: 32,
    fontSize: 14,
    includeFontPadding: false,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
    alignSelf: 'stretch',
    includeFontPadding: false,
  },
  registerLink: {
    paddingVertical: 8,
  },
  linkText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#999999',
    fontSize: 14,
    includeFontPadding: false,
  },
  linkBold: {
    fontWeight: '700',
  },
});