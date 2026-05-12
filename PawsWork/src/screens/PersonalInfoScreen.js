import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput, 
  TouchableOpacity, Alert, Image, ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { getAPIUrl, getHeaders } from '../config/api';

const PersonalInfoScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    fullName:  '',
    email:     '',
    phone:     '',
    address:   '',
    avatarUri: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [userId,  setUserId]  = useState(null);

  useEffect(() => { fetchProfile(); }, []);

  // ==========================================
  // FETCH
  // ==========================================
  const fetchProfile = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();
      const API_BASE = API_URL.replace('/api', '');

      const res = await fetch(`${API_URL}/Users/me`, { headers });

      if (res.status === 401) {
        navigation.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
        return;
      }

      if (res.ok) {
        const data = await res.json();
        setUserId(data.userId);
        setFormData({
          fullName:  data.fullName    ?? '',
          email:     data.email       ?? '',
          phone:     data.phoneNumber ?? '',
          address:   data.address     ?? '',
          avatarUri: data.avatarUrl
            ? `${API_BASE}${data.avatarUrl}`
            : null,
        });
      } else {
        Alert.alert('Lỗi', 'Không thể tải thông tin tài khoản.');
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Mất kết nối tới server.');
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // ĐỔI AVATAR
  // ==========================================
  const handlePickAvatar = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert("Cấp quyền", "Cần quyền truy cập thư viện ảnh để đổi Avatar!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const localUri = result.assets[0].uri;
      setFormData(prev => ({ ...prev, avatarUri: localUri }));

      try {
        const API_URL  = await getAPIUrl();
        const API_BASE = API_URL.replace('/api', '');
        const headers  = await getHeaders();

        const formDataUpload = new FormData();
        formDataUpload.append('file', {
          uri:  localUri,
          name: 'avatar.jpg',
          type: 'image/jpeg',
        });

        const res = await fetch(`${API_URL}/Users/me/avatar`, {
          method:  'POST',
          headers: {
            'Content-Type':  'multipart/form-data',
            'Authorization': headers.Authorization,
          },
          body: formDataUpload,
        });

        if (res.ok) {
          const data = await res.json();
          setFormData(prev => ({ ...prev, avatarUri: `${API_BASE}${data.avatarUrl}` }));
        } else {
          Alert.alert('Lỗi', 'Upload ảnh thất bại.');
        }
      } catch (error) {
        Alert.alert('Lỗi', 'Không thể upload ảnh.');
      }
    }
  };

  // ==========================================
  // LƯU
  // ==========================================
  const handleSave = async () => {
    if (!formData.fullName.trim()) {
      Alert.alert('Lỗi', 'Họ tên không được để trống.');
      return;
    }

    setSaving(true);
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const res = await fetch(`${API_URL}/Users/${userId}/profile`, {
        method:  'PATCH',
        headers,
        body: JSON.stringify({
          fullName:    formData.fullName,
          phoneNumber: formData.phone,
          address:     formData.address,
          avatarUrl:   formData.avatarUri ?? '',
        }),
      });

      if (res.ok) {
        Alert.alert('✅ Thành công', 'Thông tin cá nhân đã được cập nhật!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        const text = await res.text();
        Alert.alert('Lỗi ' + res.status, text);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Mất kết nối tới server.');
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#D4A373" />
        <Text style={{ color: '#8D6E63', marginTop: 10 }}>Đang tải...</Text>
      </SafeAreaView>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================
  const avatarInitials = formData.fullName?.slice(0, 2).toUpperCase() ?? '--';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#5D4037" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Quản lý tài khoản</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.card}>

          <View style={styles.cardHeader}>
            <Ionicons name="person" size={20} color="#5D4037" />
            <Text style={styles.cardTitle}>Thông Tin Cá Nhân</Text>
          </View>
          <View style={styles.divider} />

          {/* AVATAR */}
          <View style={styles.avatarSection}>
            <TouchableOpacity style={styles.avatarContainer} onPress={handlePickAvatar}>
              {formData.avatarUri ? (
                <Image source={{ uri: formData.avatarUri }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>{avatarInitials}</Text>
                </View>
              )}
              <View style={styles.editBadge}>
                <Ionicons name="camera" size={14} color="#FFF" />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarHint}>Chạm để thay đổi ảnh</Text>
          </View>

          {/* FORM */}
          <View style={styles.field}>
            <Text style={styles.label}>Họ và Tên</Text>
            <TextInput 
              style={styles.input} 
              value={formData.fullName}
              onChangeText={(text) => setFormData(prev => ({ ...prev, fullName: text }))}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput 
              style={[styles.input, styles.inputDisabled]}
              value={formData.email}
              keyboardType="email-address"
              editable={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Số Điện Thoại</Text>
            <TextInput 
              style={styles.input} 
              value={formData.phone}
              keyboardType="phone-pad"
              onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Địa Chỉ</Text>
            <TextInput 
              style={styles.input} 
              value={formData.address}
              onChangeText={(text) => setFormData(prev => ({ ...prev, address: text }))}
            />
          </View>

          <TouchableOpacity 
            style={[styles.saveBtn, saving && { opacity: 0.7 }]} 
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.saveBtnText}>Lưu Thay Đổi</Text>
            }
          </TouchableOpacity>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#FFF8F0' },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  headerTitle: { fontSize: 16, color: '#8D6E63', fontWeight: '600' },
  backBtn:     { padding: 5 },
  content:     { paddingHorizontal: 20, paddingBottom: 30 },

  card:       { backgroundColor: '#FFF', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#EFEBE9' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 15 },
  cardTitle:  { fontSize: 16, fontWeight: 'bold', color: '#5D4037' },
  divider:    { height: 1, backgroundColor: '#EFEBE9', marginBottom: 20 },

  avatarSection:     { alignItems: 'center', marginBottom: 20 },
  avatarContainer:   { position: 'relative', width: 80, height: 80, borderRadius: 40, elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  avatarImage:       { width: '100%', height: '100%', borderRadius: 40 },
  avatarPlaceholder: { width: '100%', height: '100%', borderRadius: 40, backgroundColor: '#8D6E63', justifyContent: 'center', alignItems: 'center' },
  avatarText:        { color: '#FFF', fontSize: 28, fontWeight: 'bold' },
  editBadge:         { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#D4A373', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  avatarHint:        { fontSize: 12, color: '#A1887F', marginTop: 8 },

  field:         { marginBottom: 16 },
  label:         { fontSize: 13, fontWeight: 'bold', color: '#5D4037', marginBottom: 6 },
  input:         { backgroundColor: '#FFF8F0', borderWidth: 1, borderColor: '#EFEBE9', borderRadius: 12, padding: 14, fontSize: 14, color: '#5D4037' },
  inputDisabled: { backgroundColor: '#F5F5F5', color: '#A1887F' },

  saveBtn:     { backgroundColor: '#8D6E63', borderRadius: 25, paddingVertical: 14, alignItems: 'center', marginTop: 10, alignSelf: 'flex-start', paddingHorizontal: 30 },
  saveBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
});

export default PersonalInfoScreen;