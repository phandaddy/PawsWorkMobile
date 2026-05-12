// AddPetScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput,
  TouchableOpacity, Alert, Image, Modal, ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { getAPIUrl, getHeaders } from '../config/api';

// ==========================================
// DỮ LIỆU PICKER
// ==========================================
const speciesOptions = [
  { label: 'Mèo',     value: 'cat'     },
  { label: 'Chó',     value: 'dog'     },
  { label: 'Thỏ',     value: 'rabbit'  },
  { label: 'Hamster', value: 'hamster' },
  { label: 'Chim',    value: 'bird'    },
  { label: 'Khác',    value: 'other'   },
];
const genderOptions = [
  { label: 'Đực', value: 'male'   },
  { label: 'Cái', value: 'female' },
];

// ==========================================
// PICKER MODAL
// ==========================================
const PickerModal = ({ visible, title, options, onSelect, onClose }) => (
  <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
    <TouchableOpacity style={modalStyles.overlay} activeOpacity={1} onPress={onClose}>
      <View style={modalStyles.sheet}>
        <Text style={modalStyles.title}>{title}</Text>
        {options.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={modalStyles.option}
            onPress={() => { onSelect(opt); onClose(); }}
          >
            <Text style={modalStyles.optionText}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={modalStyles.cancelBtn} onPress={onClose}>
          <Text style={modalStyles.cancelText}>Hủy</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  </Modal>
);

const modalStyles = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36 },
  title:      { fontSize: 16, fontWeight: 'bold', color: '#5D4037', marginBottom: 16, textAlign: 'center' },
  option:     { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F5F5F5', alignItems: 'center' },
  optionText: { fontSize: 16, color: '#4E342E' },
  cancelBtn:  { marginTop: 10, paddingVertical: 14, alignItems: 'center', backgroundColor: '#FFF8F0', borderRadius: 12 },
  cancelText: { fontSize: 15, color: '#A1887F', fontWeight: '600' },
});

// ==========================================
// COMPONENT CHÍNH
// ==========================================
const AddPetScreen = ({ navigation }) => {
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name:        '',
    species:     null,   // { label, value }
    breed:       '',
    gender:      null,   // { label, value }
    age:         '',
    weight:      '',
    color:       '',
    notes:       '',
    isVaccinated: false,
    imageUri:    null,
  });

  const [pickerVisible, setPickerVisible] = useState({ species: false, gender: false });
  const openPicker  = (key) => setPickerVisible(prev => ({ ...prev, [key]: true }));
  const closePicker = (key) => setPickerVisible(prev => ({ ...prev, [key]: false }));

  // ── CHỌN ẢNH ──
  const handlePickImage = async () => {
    try {
      const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) {
        Alert.alert('Cấp quyền', 'Bạn cần cho phép truy cập thư viện ảnh!');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) {
        setFormData(prev => ({ ...prev, imageUri: result.assets[0].uri }));
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể chọn ảnh');
    }
  };

  // ── VALIDATE ──
  const validate = () => {
    const { name, species, breed, gender, age, isVaccinated } = formData;
    if (!name.trim())    { Alert.alert('Lỗi', 'Vui lòng nhập tên thú cưng'); return false; }
    if (!species)        { Alert.alert('Lỗi', 'Vui lòng chọn loài'); return false; }
    if (!breed.trim())   { Alert.alert('Lỗi', 'Vui lòng nhập giống'); return false; }
    if (!gender)         { Alert.alert('Lỗi', 'Vui lòng chọn giới tính'); return false; }
    if (!age.trim() || isNaN(Number(age)) || Number(age) <= 0) {
      Alert.alert('Lỗi', 'Tuổi không hợp lệ'); return false;
    }
    if (!isVaccinated)   { Alert.alert('Lỗi', 'Thú cưng cần đã tiêm chủng đầy đủ mới được duyệt'); return false; }
    return true;
  };

  // ── GỬI API ──
  const handleRegister = async () => {
    if (!validate()) return;

    setSubmitting(true);
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const body = {
        name:       formData.name.trim(),
        species:    formData.species.value,
        breed:      formData.breed.trim(),
        gender:     formData.gender.value,
        ageMonths:  parseInt(formData.age, 10),
        weightKg:   formData.weight ? parseFloat(formData.weight) : null,
        color:      formData.color.trim() || null,
        notes:      formData.notes.trim() || null,
        vaccinated: formData.isVaccinated,
        health:     'good',    // mặc định, có thể cho user chọn sau
        status:     'pending', // chờ duyệt
        photoUrl:   null,      // upload ảnh riêng nếu cần, để null trước
      };

      const res = await fetch(`${API_URL}/Pets`, {
        method:  'POST',
        headers,
        body:    JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Thất bại', data.message || data.title || 'Có lỗi xảy ra');
        return;
      }

      Alert.alert('✅ Thành công', 'Thú cưng đã được gửi xét duyệt!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const Label = ({ text, required }) => (
    <Text style={styles.label}>
      {text}{required ? <Text style={styles.required}> *</Text> : null}
    </Text>
  );

  const SelectBox = ({ value, placeholder, onPress }) => (
    <TouchableOpacity style={styles.selectBox} onPress={onPress} activeOpacity={0.7}>
      <Text style={[styles.selectText, value && styles.selectTextSelected]}>
        {value?.label || placeholder}
      </Text>
      <Ionicons name="chevron-down" size={18} color="#8D6E63" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>

        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Thêm Thú Cưng Mới 🐾</Text>
            <Text style={styles.headerSubtitle}>Điền đầy đủ thông tin để đăng ký</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color="#A1887F" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formContent}>

          {/* HÀNG 1: Tên & Loài */}
          <View style={styles.row}>
            <View style={styles.flex1}>
              <Label text="Tên thú cưng" required />
              <TextInput
                style={styles.input}
                placeholder="Vd: Mochi, Bông..."
                value={formData.name}
                onChangeText={(val) => setFormData(prev => ({ ...prev, name: val }))}
              />
            </View>
            <View style={[styles.flex1, { marginLeft: 15 }]}>
              <Label text="Loài" required />
              <SelectBox
                value={formData.species}
                placeholder="Chọn loài"
                onPress={() => openPicker('species')}
              />
            </View>
          </View>

          {/* HÀNG 2: Giống & Giới tính */}
          <View style={styles.row}>
            <View style={styles.flex1}>
              <Label text="Giống" required />
              <TextInput
                style={styles.input}
                placeholder="Vd: Corgi..."
                value={formData.breed}
                onChangeText={(val) => setFormData(prev => ({ ...prev, breed: val }))}
              />
            </View>
            <View style={[styles.flex1, { marginLeft: 15 }]}>
              <Label text="Giới tính" required />
              <SelectBox
                value={formData.gender}
                placeholder="Chọn"
                onPress={() => openPicker('gender')}
              />
            </View>
          </View>

          {/* HÀNG 3: Tuổi, Cân nặng, Màu lông */}
          <View style={styles.row}>
            <View style={styles.flex1}>
              <Label text="Tuổi (tháng)" required />
              <TextInput
                style={styles.input}
                placeholder="Vd: 24"
                keyboardType="numeric"
                value={formData.age}
                onChangeText={(val) => setFormData(prev => ({ ...prev, age: val }))}
              />
            </View>
            <View style={[styles.flex1, { marginLeft: 10 }]}>
              <Label text="Cân nặng (kg)" />
              <TextInput
                style={styles.input}
                placeholder="Vd: 4.5"
                keyboardType="numeric"
                value={formData.weight}
                onChangeText={(val) => setFormData(prev => ({ ...prev, weight: val }))}
              />
            </View>
            <View style={[styles.flex1, { marginLeft: 10 }]}>
              <Label text="Màu lông" />
              <TextInput
                style={styles.input}
                placeholder="Vd: Cam..."
                value={formData.color}
                onChangeText={(val) => setFormData(prev => ({ ...prev, color: val }))}
              />
            </View>
          </View>

          {/* Ghi chú */}
          <View style={styles.fieldContainer}>
            <Label text="Đặc điểm / Ghi chú" />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Mô tả tính cách, thói quen..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={formData.notes}
              onChangeText={(val) => setFormData(prev => ({ ...prev, notes: val }))}
            />
          </View>

          

          {/* CHECKBOX TIÊM CHỦNG */}
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setFormData(prev => ({ ...prev, isVaccinated: !prev.isVaccinated }))}
          >
            <View style={[styles.checkbox, formData.isVaccinated && styles.checkboxActive]}>
              {formData.isVaccinated && <Ionicons name="checkmark" size={16} color="#FFF" />}
            </View>
            <Text style={styles.checkboxLabel}>
              Đã tiêm chủng đầy đủ{' '}
              <Text style={styles.required}>(Bắt buộc để được duyệt)</Text>
            </Text>
          </TouchableOpacity>

          {/* FOOTER */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => navigation.goBack()}
              disabled={submitting}
            >
              <Text style={styles.cancelBtnText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleRegister}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.submitBtnText}>Đăng Ký Thú Cưng ➝</Text>
              }
            </TouchableOpacity>
          </View>

        </ScrollView>
      </View>

      {/* MODALS */}
      <PickerModal
        visible={pickerVisible.species}
        title="Chọn loài"
        options={speciesOptions}
        onSelect={(val) => setFormData(prev => ({ ...prev, species: val }))}
        onClose={() => closePicker('species')}
      />
      <PickerModal
        visible={pickerVisible.gender}
        title="Chọn giới tính"
        options={genderOptions}
        onSelect={(val) => setFormData(prev => ({ ...prev, gender: val }))}
        onClose={() => closePicker('gender')}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#FFF8F0', padding: 15 },
  card:         { flex: 1, backgroundColor: '#FFF', borderRadius: 25, overflow: 'hidden', borderWidth: 1, borderColor: '#EFEBE9' },

  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  headerTitle:   { fontSize: 20, fontWeight: 'bold', color: '#5D4037' },
  headerSubtitle:{ fontSize: 13, color: '#8D6E63', marginTop: 4 },
  closeBtn:      { padding: 5 },

  formContent:   { padding: 20 },
  row:           { flexDirection: 'row', marginBottom: 15 },
  flex1:         { flex: 1 },
  fieldContainer:{ marginBottom: 15 },
  label:         { fontSize: 13, fontWeight: 'bold', color: '#5D4037', marginBottom: 8 },
  required:      { color: '#D4A373' },

  input: {
    backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EFEBE9',
    borderRadius: 12, padding: 12, fontSize: 14, color: '#333',
  },
  textArea: { height: 100, paddingTop: 12 },

  selectBox: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EFEBE9',
    borderRadius: 12, padding: 12, minHeight: 46,
  },
  selectText:         { color: '#999', fontSize: 14, flex: 1 },
  selectTextSelected: { color: '#333' },

  uploadArea: {
    borderWidth: 1, borderColor: '#D4A373', borderStyle: 'dashed',
    borderRadius: 15, padding: 30, alignItems: 'center', backgroundColor: '#FEF6ED',
    minHeight: 140, justifyContent: 'center',
  },
  uploadAreaHasImage:   { padding: 10, borderStyle: 'solid', borderColor: '#EFEBE9' },
  uploadIconCircle:     { width: 50, height: 50, borderRadius: 25, backgroundColor: '#EFEBE9', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  uploadText:           { fontSize: 12, color: '#8D6E63', textAlign: 'center', lineHeight: 18 },
  imagePreviewContainer:{ position: 'relative', width: 120, height: 120 },
  imagePreview:         { width: '100%', height: '100%', borderRadius: 12 },
  changeImageBadge:     { position: 'absolute', bottom: -5, right: -5, backgroundColor: '#8D6E63', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },

  checkboxRow:   { flexDirection: 'row', alignItems: 'center', marginVertical: 10, marginBottom: 30 },
  checkbox:      { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: '#D4A373', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  checkboxActive:{ backgroundColor: '#8D6E63', borderColor: '#8D6E63' },
  checkboxLabel: { fontSize: 13, color: '#5D4037', flex: 1 },

  footer:        { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, paddingBottom: 10 },
  cancelBtn:     { paddingVertical: 14, paddingHorizontal: 25, borderRadius: 12, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EFEBE9' },
  cancelBtnText: { color: '#8D6E63', fontWeight: 'bold' },
  submitBtn:     { paddingVertical: 14, paddingHorizontal: 25, borderRadius: 12, backgroundColor: '#8D6E63' },
  submitBtnText: { color: '#FFF', fontWeight: 'bold' },
});

export default AddPetScreen;