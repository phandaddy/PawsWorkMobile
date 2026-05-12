// LoginScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  Image, SafeAreaView, ActivityIndicator, Alert
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAPIUrl } from '../config/api'; // ← dùng từ config

const LoginScreen = ({ navigation }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [loading,      setLoading]      = useState(false);
  const [showIPInput,  setShowIPInput]  = useState(false);
  const [ipInput,      setIpInput]      = useState('');

  // Load IP đã lưu
  useEffect(() => {
    AsyncStorage.getItem('serverIP').then(ip => {
      if (ip) setIpInput(ip);
    });
  }, []);

  // ── Lưu IP ──
  const handleSaveIP = async () => {
    if (!ipInput.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập địa chỉ IP');
      return;
    }
    await AsyncStorage.setItem('serverIP', ipInput.trim());
    Alert.alert('✅ Đã lưu', `Server: http://${ipInput.trim()}:5003`);
    setShowIPInput(false);
  };

  // ── Đăng nhập ──
  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập email và mật khẩu');
      return;
    }

    setLoading(true);
    try {
      const API_URL = await getAPIUrl(); // ← lấy từ config, không hardcode

      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const text = await res.text();
      const data = JSON.parse(text);

      if (!res.ok) {
        Alert.alert('Đăng nhập thất bại', data.message || 'Có lỗi xảy ra');
        return;
      }

      await AsyncStorage.setItem('token',    data.token);
      await AsyncStorage.setItem('userId',   data.userId.toString());
      await AsyncStorage.setItem('fullName', data.fullName);
      await AsyncStorage.setItem('role',     data.role);

      navigation.replace('Dashboard');

    } catch (error) {
      Alert.alert('Lỗi kết nối', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Nút Back */}
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Onboarding')}>
        <Ionicons name="chevron-back" size={28} color="#333" />
      </TouchableOpacity>

      <View style={styles.content}>
        {/* Logo — nhấn giữ để hiện ô nhập IP */}
        <View style={styles.logoContainer}>
          <TouchableOpacity onLongPress={() => setShowIPInput(!showIPInput)}>
            <Image source={require('../../assets/images/logo.png')} style={styles.logo} />
          </TouchableOpacity>
          <Text style={styles.brandName}>PawsWork</Text>
        </View>

        {/* Ô nhập IP — chỉ hiện khi nhấn giữ logo */}
        {showIPInput && (
          <View style={styles.ipContainer}>
            <Text style={styles.ipLabel}>🌐 Địa chỉ IP Server</Text>
            <View style={styles.ipRow}>
              <TextInput
                style={styles.ipInput}
                placeholder="VD: 192.168.1.5"
                placeholderTextColor="#999"
                value={ipInput}
                onChangeText={setIpInput}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.ipSaveBtn} onPress={handleSaveIP}>
                <Text style={styles.ipSaveBtnText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Đăng nhập vào PawsWork</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Email của bạn" 
            placeholderTextColor="#999" 
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Mật khẩu</Text>
          <View style={styles.passwordContainer}>
            <TextInput 
              style={styles.passwordInput} 
              placeholder="********" 
              secureTextEntry={!showPassword}
              placeholderTextColor="#999"
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
              <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={22} color="#333" />
            </TouchableOpacity>
          </View>

          {/* Nút Đăng nhập */}
          <TouchableOpacity 
            style={[styles.mainButton, loading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.buttonText}>Đăng nhập ➝</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgotButton}>
            <Text style={styles.forgotText}>Quên mật khẩu?</Text>
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>hoặc đăng nhập bằng</Text>
            <View style={styles.line} />
          </View>

          <View style={styles.socialRow}>
            <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#E00000' }]}>
              <Ionicons name="logo-google" size={20} color="#FFF" />
              <Text style={styles.socialText}>Google</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#1877F2' }]}>
              <Ionicons name="logo-facebook" size={20} color="#FFF" />
              <Text style={styles.socialText}>Facebook</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#FFF8F0' }, 
  backButton:  { padding: 20, position: 'absolute', top: 0, left: 0, zIndex: 1 },
  content:     { paddingHorizontal: 20, alignItems: 'center', paddingTop: 50 },
  logoContainer: { alignItems: 'center', marginBottom: 20 },
  logo:        { width: 70, height: 70 },
  brandName:   { fontSize: 28, fontWeight: 'bold', color: '#8C6C58', marginTop: 10 },

  // ── IP Input ──
  ipContainer: {
    width: '100%', backgroundColor: '#FFF', borderRadius: 16,
    padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#BCAAA4',
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, elevation: 3,
  },
  ipLabel:       { fontSize: 13, fontWeight: 'bold', color: '#705341', marginBottom: 8 },
  ipRow:         { flexDirection: 'row', gap: 8 },
  ipInput:       {
    flex: 1, backgroundColor: '#FFF8F0', borderWidth: 1,
    borderColor: '#BCAAA4', borderRadius: 12, padding: 12,
    fontSize: 15, color: '#333',
  },
  ipSaveBtn:     {
    backgroundColor: '#7A5C4D', borderRadius: 12,
    paddingHorizontal: 16, justifyContent: 'center',
  },
  ipSaveBtnText: { color: '#FFF', fontWeight: 'bold' },

  // ── Form ──
  formCard: {
    backgroundColor: '#FFFFFF', width: '100%', borderRadius: 24, padding: 25,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 5,
  },
  sectionTitle:      { fontSize: 20, fontWeight: 'bold', color: '#5D4037', marginBottom: 25 },
  label:             { fontSize: 13, color: '#705341', marginBottom: 5, fontWeight: 'bold' },
  input:             { 
    backgroundColor: '#FFF8F0', borderWidth: 1, borderColor: '#BCAAA4',
    borderRadius: 12, padding: 14, marginBottom: 20, fontSize: 16, color: '#333',
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 2, elevation: 2,
  },
  passwordContainer: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF8F0',
    borderWidth: 1, borderColor: '#BCAAA4', borderRadius: 12, marginBottom: 25,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 2, elevation: 2,
  },
  passwordInput:     { flex: 1, padding: 14, fontSize: 16, color: '#333' },
  eyeIcon:           { paddingHorizontal: 15 },
  mainButton:        { 
    backgroundColor: '#7A5C4D', paddingVertical: 15,
    borderRadius: 25, alignItems: 'center', marginBottom: 15,
  },
  buttonText:        { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  forgotButton:      { 
    borderWidth: 1, borderColor: '#333', paddingVertical: 12,
    borderRadius: 25, alignItems: 'center', marginBottom: 20,
  },
  forgotText:        { color: '#333', fontSize: 14, fontWeight: '500' },
  dividerContainer:  { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  line:              { flex: 1, height: 1, backgroundColor: '#E0E0E0' },
  dividerText:       { marginHorizontal: 10, color: '#666', fontSize: 12 },
  socialRow:         { flexDirection: 'row', justifyContent: 'space-between' },
  socialButton:      { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    width: '48%', paddingVertical: 12, borderRadius: 12 
  },
  socialText:        { color: '#FFF', fontWeight: 'bold', marginLeft: 8 },
});

export default LoginScreen;