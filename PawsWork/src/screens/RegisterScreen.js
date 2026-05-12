// RegisterScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Image, SafeAreaView, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAPIUrl } from '../config/api';

const RegisterScreen = ({ navigation }) => {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName:    '',
    email:       '',
    phoneNumber: '',
    address:     '',
    password:    '',
  });
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (key, value) =>
    setForm(prev => ({ ...prev, [key]: value }));

  // ==========================================
  // VALIDATE
  // ==========================================
  const validate = () => {
    const { fullName, email, password } = form;
    if (!fullName.trim())  { Alert.alert('Lỗi', 'Vui lòng nhập họ tên');      return false; }
    if (!email.trim())     { Alert.alert('Lỗi', 'Vui lòng nhập email');       return false; }
    if (!/\S+@\S+\.\S+/.test(email)) {
      Alert.alert('Lỗi', 'Email không hợp lệ'); return false;
    }
    if (!password || password.length < 6) {
      Alert.alert('Lỗi', 'Mật khẩu tối thiểu 6 ký tự'); return false;
    }
    return true;
  };

  // ==========================================
  // GỬI API — POST /api/auth/register
  // ==========================================
  const handleRegister = async () => {
    if (!validate()) return;

    setSubmitting(true);
    try {
      const API_URL = await getAPIUrl();

      const res = await fetch(`${API_URL}/auth/register`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName:    form.fullName.trim(),
          email:       form.email.trim().toLowerCase(),
          phoneNumber: form.phoneNumber.trim() || null,
          address:     form.address.trim()     || null,
          password:    form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Thất bại', data.message || 'Có lỗi xảy ra');
        return;
      }

      // Lưu token giống Login
      await AsyncStorage.setItem('token',    data.token);
      await AsyncStorage.setItem('userId',   data.userId.toString());
      await AsyncStorage.setItem('fullName', data.fullName);
      await AsyncStorage.setItem('email',    data.email);
      await AsyncStorage.setItem('role',     data.role);

      Alert.alert('✅ Thành công', 'Tài khoản đã được tạo!', [
        { text: 'OK', onPress: () => navigation.replace('Login') }
      ]);
    } catch (err) {
      Alert.alert('Lỗi kết nối', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.navigate('Onboarding')}
      >
        <Ionicons name="chevron-back" size={28} color="#333" />
      </TouchableOpacity>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
          />
          <Text style={styles.brandName}>PawsWork</Text>
        </View>

        <Text style={styles.sectionTitle}>Đăng Ký</Text>

        <View style={styles.form}>

          {/* Họ tên */}
          <Text style={styles.label}>Họ tên <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="Nguyễn Văn A"
            value={form.fullName}
            onChangeText={(v) => handleChange('fullName', v)}
          />

          {/* Email */}
          <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="example@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={(v) => handleChange('email', v)}
          />

          {/* Số điện thoại */}
          <Text style={styles.label}>Số điện thoại</Text>
          <TextInput
            style={styles.input}
            placeholder="090xxxxxxx"
            keyboardType="phone-pad"
            value={form.phoneNumber}
            onChangeText={(v) => handleChange('phoneNumber', v)}
          />

          {/* Địa chỉ */}
          <Text style={styles.label}>Địa chỉ</Text>
          <TextInput
            style={styles.input}
            placeholder="Số nhà, tên đường..."
            value={form.address}
            onChangeText={(v) => handleChange('address', v)}
          />

          {/* Mật khẩu */}
          <Text style={styles.label}>Mật khẩu <Text style={styles.required}>*</Text></Text>
          <View style={styles.passwordBox}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Tối thiểu 6 ký tự"
              secureTextEntry={!showPassword}
              value={form.password}
              onChangeText={(v) => handleChange('password', v)}
            />
            <TouchableOpacity onPress={() => setShowPassword(p => !p)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color="#8D6E63"
              />
            </TouchableOpacity>
          </View>

          {/* Nút đăng ký */}
          <TouchableOpacity
            style={[styles.mainButton, submitting && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={submitting}
          >
            {submitting
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.buttonText}>Đăng Ký ngay ➝</Text>
            }
          </TouchableOpacity>

          {/* Link đăng nhập */}
          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginLinkText}>
              Đã có tài khoản?{' '}
              <Text style={styles.loginLinkBold}>Đăng nhập</Text>
            </Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#FFF8F0' },
  backButton:    { padding: 20 },
  scrollContent: { paddingHorizontal: 30, paddingBottom: 40, alignItems: 'center' },

  logoContainer: { alignItems: 'center', marginBottom: 20 },
  logo:          { width: 60, height: 60 },
  brandName:     { fontSize: 28, fontWeight: 'bold', color: '#8D6E63', marginTop: 5 },

  sectionTitle: { fontSize: 22, fontWeight: 'bold', color: '#444', marginBottom: 20, alignSelf: 'flex-start' },

  form:     { width: '100%' },
  label:    { fontSize: 14, color: '#666', marginBottom: 5, fontWeight: '600' },
  required: { color: '#D4A373' },

  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D4A373',
    borderRadius: 12,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },

  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D4A373',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 15,
  },
  passwordInput: { flex: 1, fontSize: 16, paddingVertical: 12 },

  mainButton: {
    backgroundColor: '#A67B5B',
    padding: 18,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },

  loginLink:     { marginTop: 20, alignItems: 'center' },
  loginLinkText: { fontSize: 14, color: '#8D6E63' },
  loginLinkBold: { fontWeight: 'bold', color: '#5D4037' },
});

export default RegisterScreen;