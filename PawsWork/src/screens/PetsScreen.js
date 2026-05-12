// PetsScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, ScrollView, 
  TouchableOpacity, Dimensions, ActivityIndicator, RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import BottomNav from '../components/BottomNav';
import { getAPIUrl, getHeaders } from '../config/api'; // ← import

// ==========================================
// MOCK DATA — fallback
// ==========================================
const mockPetsData = [
  { id: '1', name: 'Mochi', breed: 'Mèo Anh Lông Ngắn', age: '2', type: 'Mèo', rating: '4.9', shifts: '48', status: 'Đang Làm', avatarLetter: 'M', avatarColor: '#FFB89E', statusBg: '#E8F5E9', statusText: '#4CAF50', dotColor: '#4CAF50' },
  { id: '2', name: 'Kiwi', breed: 'Mèo Ragdoll', age: '3', type: 'Mèo', rating: '4.7', shifts: '32', status: 'Đang Ở', avatarLetter: 'K', avatarColor: '#A8E6CF', statusBg: '#E3F2FD', statusText: '#2196F3', dotColor: '#42A5F5' },
];

const filterOptions = ['Tất Cả', 'Đang Làm', 'Đang Ở', 'Chờ Duyệt'];

// ── Helper map status ──
const getStatusStyle = (status) => {
  switch (status) {
    case 'working': return { label: 'Đang Làm', bg: '#E8F5E9', text: '#4CAF50', dot: '#4CAF50' };
    case 'staying': return { label: 'Đang Ở',   bg: '#E3F2FD', text: '#2196F3', dot: '#42A5F5' };
    case 'pending': return { label: 'Chờ Duyệt',bg: '#FFF3E0', text: '#FF9800', dot: '#FF9800' };
    default:        return { label: status,      bg: '#F5F5F5', text: '#999',    dot: '#999'    };
  }
};

const getAgeText = (ageMonths) => {
  if (!ageMonths) return 'N/A';
  if (ageMonths < 12) return `${ageMonths} tháng`;
  return `${Math.floor(ageMonths / 12)} tuổi`;
};

const getSpeciesText = (species) => {
  switch (species) {
    case 'cat':    return 'Mèo';
    case 'dog':    return 'Chó';
    case 'rabbit': return 'Thỏ';
    case 'hamster':return 'Hamster';
    default:       return species;
  }
};

// ==========================================
// COMPONENT CHÍNH
// ==========================================
const PetsScreen = ({ navigation }) => {
  const [activeFilter, setActiveFilter] = useState('Tất Cả');
  const [pets,         setPets]         = useState(mockPetsData);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);

  useEffect(() => { fetchPets(); }, []);

  const fetchPets = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const res = await fetch(`${API_URL}/pets`, { headers });
      if (!res.ok) return;

      const data = await res.json();

      setPets(data.map(p => {
        const statusStyle = getStatusStyle(p.status);
        return {
          id:           p.petId?.toString(),
          name:         p.name,
          breed:        p.breed,
          age:          getAgeText(p.ageMonths),
          ageMonths:    p.ageMonths,
          type:         getSpeciesText(p.species),
          gender:       p.gender || '',
          weight:       p.weightKg?.toString() || '',
          color:        p.color || '',
          vaccinated:   p.vaccinated,
          photoUrl:     p.photoUrl || null,
          rating:       p.rating > 0 ? p.rating.toFixed(1) : '—',
          shifts:       p.totalShifts?.toString() || '0',
          status:       statusStyle.label,
          avatarLetter: p.name?.[0]?.toUpperCase() || '?',
          avatarColor:  '#FFB89E',
          statusBg:     statusStyle.bg,
          statusText:   statusStyle.text,
          dotColor:     statusStyle.dot,
        };
      }));

    } catch (error) {
      console.log('Lỗi fetch pets:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => { setRefreshing(true); fetchPets(); };

  // Lọc theo filter
  const filteredPets = activeFilter === 'Tất Cả'
    ? pets
    : pets.filter(pet => pet.status === activeFilter);

  const renderPetCard = (pet) => (
<TouchableOpacity
    key={pet.id}
    style={styles.card}
    onPress={() => navigation.navigate('PetDetail', {
      pet: {
        petId:       pet.id,
        name:        pet.name,
        breed:       pet.breed,
        type:        pet.type,
        species:     pet.type,
        gender:      pet.gender || '',
        age:         pet.age,         
        ageMonths:   pet.ageMonths,
        weight:      pet.weight || '',
        color:       pet.color || '',
        rating:      pet.rating,
        shifts:      pet.shifts,
        status:      pet.status,
        vaccinated:  pet.vaccinated,
        photoUrl:    pet.photoUrl,
        avatarLetter:pet.avatarLetter,
        avatarColor: pet.avatarColor,
        statusBg:    pet.statusBg,
        statusText:  pet.statusText,
        dotColor:    pet.dotColor,
      }
    })}
  >

      <View style={styles.avatarContainer}>
        <View style={[styles.avatarBox, { backgroundColor: pet.avatarColor }]}>
          <Text style={styles.avatarLetter}>{pet.avatarLetter}</Text>
        </View>
        <View style={[styles.statusDot, { backgroundColor: pet.dotColor }]} />
      </View>

      <View style={[styles.badge, { backgroundColor: pet.statusBg }]}>
        <Text style={[styles.badgeText, { color: pet.statusText }]}>{pet.status}</Text>
      </View>

      <Text style={styles.petName} numberOfLines={1}>{pet.name}</Text>
      <Text style={styles.petBreed} numberOfLines={1}>{pet.breed}</Text>
      <Text style={styles.petAge}>{pet.age} · {pet.type}</Text>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Ionicons name="star-outline" size={12} color="#FF9800" />
          <Text style={styles.footerText}>{pet.rating}</Text>
        </View>
        <View style={styles.footerItem}>
          <Ionicons name="time-outline" size={12} color="#8D6E63" />
          <Text style={styles.footerText}>{pet.shifts} ca</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#D4A373" />
        <Text style={{ color: '#8D6E63', marginTop: 10 }}>Đang tải...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#D4A373']} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Thú Cưng Của Tôi</Text>
            <Text style={styles.headerSubtitle}>{pets.length} thú cưng đã đăng ký</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('AddPet')}>
            <Ionicons name="add" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer} contentContainerStyle={{ paddingRight: 20 }}>
          {filterOptions.map((option, index) => {
            const isActive = activeFilter === option;
            return (
              <TouchableOpacity key={index} style={[styles.filterBtn, isActive && styles.filterBtnActive]} onPress={() => setActiveFilter(option)}>
                <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{option}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Grid */}
        <View style={styles.gridContainer}>
          {filteredPets.length > 0
            ? filteredPets.map(renderPetCard)
            : <Text style={{ textAlign: 'center', color: '#8D6E63', padding: 20 }}>Không có thú cưng nào</Text>
          }
        </View>

      </ScrollView>

      <BottomNav activeTab="Pets" navigation={navigation} />
    </SafeAreaView>
  );
};

// ==========================================
// STYLES — giữ nguyên
// ==========================================
const { width } = Dimensions.get('window');
const cardWidth = (width - 40 - 15) / 2;

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#FFF8F0' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100, paddingTop: 20 },
  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle:   { fontSize: 24, fontWeight: 'bold', color: '#5D4037', marginBottom: 4 },
  headerSubtitle:{ fontSize: 13, color: '#8D6E63' },
  addButton:     { backgroundColor: '#EAA871', width: 45, height: 45, borderRadius: 22.5, justifyContent: 'center', alignItems: 'center', shadowColor: "#EAA871", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 4 },
  filterContainer:    { flexDirection: 'row', marginBottom: 20 },
  filterBtn:          { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EFEBE9', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  filterBtnActive:    { backgroundColor: '#8D6E63', borderColor: '#8D6E63' },
  filterText:         { fontSize: 13, color: '#8D6E63', fontWeight: '500' },
  filterTextActive:   { color: '#FFF', fontWeight: 'bold' },
  gridContainer:      { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card:               { width: cardWidth, backgroundColor: '#FFF', borderRadius: 20, padding: 15, marginBottom: 15, alignItems: 'center', borderWidth: 1, borderColor: '#F5F5F5', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  avatarContainer:    { position: 'relative', marginBottom: 10 },
  avatarBox:          { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center' },
  avatarLetter:       { fontSize: 28, fontWeight: 'bold', color: '#FFF' },
  statusDot:          { position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#FFF' },
  badge:              { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 10 },
  badgeText:          { fontSize: 10, fontWeight: 'bold' },
  petName:            { fontSize: 16, fontWeight: 'bold', color: '#4E342E', marginBottom: 4 },
  petBreed:           { fontSize: 11, color: '#8D6E63', marginBottom: 2 },
  petAge:             { fontSize: 11, color: '#A1887F', marginBottom: 12 },
  cardFooter:         { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', width: '100%', gap: 10 },
  footerItem:         { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footerText:         { fontSize: 11, color: '#8D6E63', fontWeight: '500' },
});

export default PetsScreen;