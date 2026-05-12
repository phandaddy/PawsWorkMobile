// BookingListScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, ScrollView, 
  TouchableOpacity, ActivityIndicator, RefreshControl, Alert
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import BottomNav from '../components/BottomNav';
import { getAPIUrl, getHeaders } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ==========================================
// HELPERS
// ==========================================
const getStatusStyle = (status) => {
  switch (status) {
    case 'confirmed': return { label: 'Xác nhận',   bg: '#E8F5E9', color: '#4CAF50' };
    case 'pending':   return { label: 'Chờ duyệt',  bg: '#FFF3E0', color: '#FF9800' };
    case 'completed': return { label: 'Hoàn thành', bg: '#E3F2FD', color: '#2196F3' };
    case 'cancelled': return { label: 'Đã hủy',     bg: '#FFEBEE', color: '#F44336' };
    default:          return { label: status,        bg: '#F5F5F5', color: '#999'    };
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const s = dateStr.toString().split('T')[0];
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
};

const isUpcoming = (dateStr, status) => {
  if (status === 'cancelled' || status === 'completed') return false;
  const workDate = new Date(dateStr.toString().split('T')[0]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return workDate >= today;
};

const filters = ['Tất cả', 'Sắp tới', 'Hoàn thành', 'Đã hủy'];

// ==========================================
// COMPONENT CHÍNH
// ==========================================
const BookingListScreen = ({ navigation }) => {
  const [activeFilter, setActiveFilter] = useState('Tất cả');
  const [bookings,     setBookings]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);

  useEffect(() => { fetchBookings(); }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchBookings);
    return unsubscribe;
  }, [navigation]);

  // ==========================================
  // FETCH — dùng /api/calendar/bookings
  // ==========================================
  const fetchBookings = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      console.log('Fetching:', `${API_URL}/calendar/bookings`);

      const res = await fetch(`${API_URL}/calendar/bookings`, { headers });

      console.log('Status:', res.status);

      if (res.ok) {
        const data = await res.json();
        console.log('Bookings:', JSON.stringify(data, null, 2));
        setBookings(data);
      } else {
        const err = await res.text();
        console.log('Lỗi response:', err);
      }
    } catch (err) {
      console.log('Lỗi fetch bookings:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => { setRefreshing(true); fetchBookings(); };

  // ==========================================
  // HỦY LỊCH — dùng /api/calendar/bookings/{id}
  // ==========================================
  const handleCancel = (bookingId, petName) => {
    Alert.alert(
      'Hủy lịch',
      `Bạn có chắc muốn hủy lịch của ${petName}?`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Hủy lịch',
          style: 'destructive',
          onPress: async () => {
            try {
              const API_URL = await getAPIUrl();
              const headers = await getHeaders();

              const res = await fetch(`${API_URL}/calendar/bookings/${bookingId}`, {
                method: 'DELETE',
                headers,
              });

              const data = await res.json();

              if (!res.ok) {
                Alert.alert('Thất bại', data.message || 'Có lỗi xảy ra');
                return;
              }

              Alert.alert('✅ Thành công', data.message);
              fetchBookings();
            } catch (err) {
              Alert.alert('Lỗi', err.message);
            }
          }
        }
      ]
    );
  };

  // ==========================================
  // FILTER
  // ==========================================
  const filteredBookings = bookings.filter(item => {
    const upcoming = isUpcoming(item.workDate, item.status);
    if (activeFilter === 'Sắp tới')    return upcoming;
    if (activeFilter === 'Hoàn thành') return item.status === 'completed';
    if (activeFilter === 'Đã hủy')     return item.status === 'cancelled';
    return true;
  });

  // ==========================================
  // RENDER ITEM
  // ==========================================
  const renderBookingItem = (item) => {
    const statusStyle  = getStatusStyle(item.status);
    const upcoming     = isUpcoming(item.workDate, item.status);
    const avatarLetter = item.petName?.[0]?.toUpperCase() || '?';

    return (
      <View key={item.bookingId?.toString()} style={styles.bookingCard}>

        {/* Avatar */}
        <View style={styles.avatarBox}>
          <Text style={styles.avatarText}>{avatarLetter}</Text>
        </View>

        {/* Thông tin */}
        <View style={styles.bookingInfo}>
          <Text style={styles.petName}>{item.petName}</Text>
          <Text style={styles.bookingDetail}>
            {item.shiftName} · {item.startTime?.substring(0, 5)} - {item.endTime?.substring(0, 5)}
          </Text>
          <Text style={styles.bookingDetail}>{formatDate(item.workDate)}</Text>
          <Text style={styles.costText}>
            đ{Number(item.costVnd)?.toLocaleString('vi-VN')}
          </Text>
        </View>

        {/* Trạng thái + nút hủy */}
        <View style={styles.bookingRight}>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.color }]}>
              {statusStyle.label}
            </Text>
          </View>
          {upcoming && item.canCancel && (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => handleCancel(item.bookingId, item.petName)}
            >
              <Ionicons name="close-circle" size={22} color="#F44336" />
            </TouchableOpacity>
          )}
        </View>

      </View>
    );
  };

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#D4A373" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </SafeAreaView>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================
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
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Lịch Đã Đặt</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('BookingForm')}
          >
            <Ionicons name="add" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {filters.map((f, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.filterBtn, activeFilter === f && styles.filterBtnActive]}
              onPress={() => setActiveFilter(f)}
            >
              <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Đếm */}
        <Text style={styles.countText}>{filteredBookings.length} lịch</Text>

        {/* Danh sách */}
        <View style={styles.listContainer}>
          {filteredBookings.length > 0
            ? filteredBookings.map(renderBookingItem)
            : (
              <View style={styles.emptyBox}>
                <Ionicons name="calendar-outline" size={48} color="#D7CCC8" />
                <Text style={styles.emptyText}>Không có lịch nào</Text>
                <TouchableOpacity
                  style={styles.emptyBtn}
                  onPress={() => navigation.navigate('BookingForm')}
                >
                  <Text style={styles.emptyBtnText}>+ Đặt lịch ngay</Text>
                </TouchableOpacity>
              </View>
            )
          }
        </View>

      </ScrollView>

      <BottomNav activeTab="Calendar" navigation={navigation} />
    </SafeAreaView>
  );
};

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#FFF8F0' },
  centered:      { justifyContent: 'center', alignItems: 'center' },
  loadingText:   { color: '#8D6E63', marginTop: 10, fontSize: 14 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },

  headerRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#5D4037' },
  addBtn:      { backgroundColor: '#EAA871', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', shadowColor: '#EAA871', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },

  filterScroll:     { marginBottom: 12 },
  filterContainer:  { flexDirection: 'row', gap: 10, paddingRight: 20 },
  filterBtn:        { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EFEBE9' },
  filterBtnActive:  { backgroundColor: '#8D6E63', borderColor: '#8D6E63' },
  filterText:       { fontSize: 13, color: '#8D6E63', fontWeight: '500' },
  filterTextActive: { color: '#FFF', fontWeight: 'bold' },

  countText: { fontSize: 13, color: '#A1887F', marginBottom: 12 },

  listContainer: { backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFEBE9', overflow: 'hidden' },

  bookingCard:   { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  avatarBox:     { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFE0B2', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  avatarText:    { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
  bookingInfo:   { flex: 1 },
  petName:       { fontSize: 15, fontWeight: 'bold', color: '#4E342E', marginBottom: 3 },
  bookingDetail: { fontSize: 12, color: '#8D6E63', marginBottom: 2 },
  costText:      { fontSize: 12, color: '#4CAF50', fontWeight: 'bold', marginTop: 2 },
  bookingRight:  { alignItems: 'flex-end', gap: 6 },
  statusBadge:   { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText:    { fontSize: 10, fontWeight: 'bold' },
  cancelBtn:     { padding: 2 },

  emptyBox:     { alignItems: 'center', paddingVertical: 40 },
  emptyText:    { color: '#A1887F', fontSize: 14, marginTop: 12, marginBottom: 16 },
  emptyBtn:     { backgroundColor: '#8D6E63', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  emptyBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
});

export default BookingListScreen;