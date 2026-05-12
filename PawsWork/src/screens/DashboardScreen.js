// DashboardScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, ScrollView, 
  TouchableOpacity, ActivityIndicator, RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from '../components/BottomNav';
import { getAPIUrl, getHeaders } from '../config/api';

// ==========================================
// MOCK DATA — fallback khi API lỗi
// ==========================================
const mockData = {
  user: { name: 'Bạn' },
  stats: [
    { id: '1', title: 'Lịch Hoạt Động', value: '-', icon: 'calendar-outline', bgColor: '#FFF2E0', iconColor: '#D4A373', textColor: '#8D6E63' },
    { id: '2', title: 'Số Dư Ví',       value: '-', icon: 'card-outline',     bgColor: '#E8F5E9', iconColor: '#4CAF50', textColor: '#2E7D32' },
    { id: '3', title: 'Thú Cưng',       value: '-', icon: 'heart-outline',    bgColor: '#FCE4EC', iconColor: '#E91E63', textColor: '#C2185B' },
    { id: '4', title: 'Đánh Giá TB',    value: '-', icon: 'star-outline',     bgColor: '#E3F2FD', iconColor: '#2196F3', textColor: '#1565C0' },
  ],
  schedules:     [],
  myPets:        [],
  notifications: [],
};

// ==========================================
// HELPERS
// ==========================================
const formatTime = (dateString) => {
  if (!dateString) return '';
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1)  return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)   return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
};

const formatBalance = (amount) => {
  if (!amount) return 'đ0';
  if (amount >= 1000000) return `đ${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000)    return `đ${(amount / 1000).toFixed(0)}K`;
  return `đ${amount}`;
};

// ==========================================
// COMPONENT CHÍNH
// ==========================================
const DashboardScreen = ({ navigation }) => {
  const [showNotification, setShowNotification] = useState(false);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [userName,      setUserName]      = useState(mockData.user.name);
  const [stats,         setStats]         = useState(mockData.stats);
  const [schedules,     setSchedules]     = useState(mockData.schedules);
  const [pets,          setPets]          = useState(mockData.myPets);
  const [notifications, setNotifications] = useState(mockData.notifications);

  // ==========================================
  // HELPERS LẤY URL + HEADERS
  // ==========================================
  // const getAPIUrl = async () => {
  //   const ip = await AsyncStorage.getItem('serverIP') || '192.168.31.77';
  //   return `http://${ip}:5003/api`;
  // };

  // const getHeaders = async () => {
  //   const token = await AsyncStorage.getItem('token');
  //   return {
  //     'Content-Type': 'application/json',
  //     'Authorization': `Bearer ${token}`
  //   };
  // };

  // ==========================================
  // FETCH
  // ==========================================
  useEffect(() => { fetchDashboard(); }, []);

  const fetchDashboard = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const res = await fetch(`${API_URL}/dashboard`, { headers });

      console.log('Dashboard status:', res.status);

      if (!res.ok) {
        const errText = await res.text(); // ← phải khai báo trước
        console.log('Dashboard lỗi chi tiết:', errText);
        return;
      }

      const data = await res.json();
      console.log('Dashboard data:', JSON.stringify(data, null, 2));

      // ── Tên user ──
      if (data.fullName) setUserName(data.fullName.split(' ').pop());

      // ── Stats ──
      setStats(prev => prev.map(s => {
        if (s.id === '1') return { ...s, value: data.stats?.todayBookings?.toString() ?? '-' };
        if (s.id === '2') return { ...s, value: formatBalance(data.stats?.walletBalance) };
        if (s.id === '3') return { ...s, value: data.stats?.totalPets?.toString() ?? '-' };
        if (s.id === '4') return { ...s, value: data.stats?.averageRating?.toString() ?? '-' };
        return s;
      }));

      // ── Pets ──
      if (data.pets?.length > 0) {
        setPets(data.pets.map(p => ({
          id:              p.petId?.toString(),
          petName:         p.name,
          breed:           p.breed || 'Chưa cập nhật',
          rating:          data.stats?.averageRating?.toString() || 'N/A',
          status:          p.status || 'pending',
          statusColor:     '#E3F2FD',
          statusTextColor: '#2196F3',
          avatarLetter:    p.name?.[0]?.toUpperCase() || '?',
          avatarColor:     '#FFE0B2',
        })));
      }

      // ── Schedules ──
      if (data.todaySchedules?.length > 0) {
        setSchedules(data.todaySchedules.map(b => ({
          id:              b.bookingId?.toString(),
          petName:         b.petName || 'Thú cưng',
          time:            b.shiftName || 'Ca làm',
          status:          b.status || 'pending',
          statusColor:     '#E8F5E9',
          statusTextColor: '#4CAF50',
          avatarLetter:    b.petName?.[0]?.toUpperCase() || '?',
          avatarColor:     '#FFE0B2',
        })));
      }

      // ── Notifications ──
      if (data.notifications?.length > 0) {
        setNotifications(data.notifications.map(n => ({
          id:     n.notificationId?.toString(),
          icon:   n.icon,
          title:  n.title,
          time:   formatTime(n.createdAt),
          isRead: n.isRead ?? true,
        })));
      }

    } catch (error) {
      console.log('Lỗi fetch dashboard:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => { setRefreshing(true); fetchDashboard(); };

  const handleLogout = async () => {
    await AsyncStorage.multiRemove(['token', 'userId', 'fullName', 'role']);
    navigation.replace('Login');
  };

  // ==========================================
  // RENDER HELPERS
  // ==========================================
  const renderStatCard = (item) => (
    <View key={item.id} style={[styles.statCard, { backgroundColor: item.bgColor }]}>
      <Ionicons name={item.icon} size={24} color={item.iconColor} style={styles.statIcon} />
      <Text style={[styles.statValue, { color: item.textColor }]}>{item.value}</Text>
      <Text style={[styles.statTitle, { color: item.textColor }]}>{item.title}</Text>
    </View>
  );

  const renderListItem = (item, type) => (
    <View key={item.id} style={styles.listItem}>
      <View style={[styles.avatarBox, { backgroundColor: item.avatarColor }]}>
        <Text style={styles.avatarText}>{item.avatarLetter}</Text>
      </View>
      <View style={styles.listInfo}>
        <Text style={styles.listTitle}>{item.petName}</Text>
        <Text style={styles.listSubtitle}>{type === 'schedule' ? item.time : item.breed}</Text>
      </View>
      <View style={styles.listRightContent}>
        {type === 'pet' && <Text style={styles.ratingText}>⭐ {item.rating}</Text>}
        <View style={[styles.statusBadge, { backgroundColor: item.statusColor }]}>
          <Text style={[styles.statusText, { color: item.statusTextColor }]}>{item.status}</Text>
        </View>
      </View>
    </View>
  );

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
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Xin chào, {userName} 👋</Text>
            <Text style={styles.subGreeting}>Hôm nay thú cưng của bạn thế nào?</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.notificationBtn}
              onPress={() => setShowNotification(!showNotification)}
            >
              <Ionicons name="notifications-outline" size={24} color="#5D4037" />
              {notifications.some(n => !n.isRead) && (
                <View style={styles.notificationDot} />
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.notificationBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={24} color="#5D4037" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          {stats.map(renderStatCard)}
        </View>

        {/* Lịch hôm nay */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Lịch Hôm Nay</Text>
            <TouchableOpacity><Text style={styles.seeAllText}>Xem tất cả</Text></TouchableOpacity>
          </View>
          <View style={styles.listContainer}>
            {schedules.length > 0
              ? schedules.map(item => renderListItem(item, 'schedule'))
              : <Text style={styles.emptyText}>Không có lịch hôm nay</Text>
            }
          </View>
        </View>

        {/* Thú cưng */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Thú Cưng Của Tôi</Text>
            <TouchableOpacity><Text style={styles.seeAllText}>Xem tất cả</Text></TouchableOpacity>
          </View>
          <View style={styles.listContainer}>
            {pets.length > 0
              ? pets.map(item => renderListItem(item, 'pet'))
              : <Text style={styles.emptyText}>Chưa có thú cưng</Text>
            }
          </View>
        </View>

      </ScrollView>

      {/* Popup Thông Báo */}
      {showNotification && (
        <View style={styles.notificationPopup}>
          <View style={styles.notifHeaderRow}>
            <Text style={styles.notifHeaderTitle}>
              Thông Báo
              {notifications.some(n => !n.isRead) && (
                <Text style={{ color: '#FF5252' }}>
                  {' '}({notifications.filter(n => !n.isRead).length})
                </Text>
              )}
            </Text>
            <TouchableOpacity onPress={() => setShowNotification(false)}>
              <Ionicons name="close" size={20} color="#5D4037" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.notifListScroll} showsVerticalScrollIndicator={false}>
            {notifications.length > 0
              ? notifications.map((notif) => (
                  <View key={notif.id} style={[styles.notifItem, !notif.isRead && styles.notifItemUnread]}>
                    <View style={styles.notifIconBox}>
                      <Text style={styles.notifEmoji}>{notif.icon}</Text>
                    </View>
                    <View style={styles.notifTextContainer}>
                      <Text style={styles.notifTitle} numberOfLines={2}>{notif.title}</Text>
                      <Text style={styles.notifTime}>{notif.time}</Text>
                    </View>
                  </View>
                ))
              : <Text style={styles.emptyText}>Không có thông báo</Text>
            }
          </ScrollView>
        </View>
      )}

      <BottomNav activeTab="Dashboard" navigation={navigation} />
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
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100, paddingTop: 20 },

  header:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  greeting:        { fontSize: 24, fontWeight: 'bold', color: '#5D4037', marginBottom: 5 },
  subGreeting:     { fontSize: 14, color: '#8D6E63' },
  headerRight:     { flexDirection: 'row', gap: 10 },
  notificationBtn: { backgroundColor: '#FFF', padding: 10, borderRadius: 50, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 3 },
  notificationDot: { position: 'absolute', top: 10, right: 12, width: 8, height: 8, backgroundColor: '#FF5252', borderRadius: 4, borderWidth: 1, borderColor: '#FFF' },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 25 },
  statCard:  { width: '48%', borderRadius: 20, padding: 18, marginBottom: 15 },
  statIcon:  { marginBottom: 10 },
  statValue: { fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  statTitle: { fontSize: 13, fontWeight: '600' },

  section:       { marginBottom: 25 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle:  { fontSize: 18, fontWeight: 'bold', color: '#5D4037' },
  seeAllText:    { fontSize: 14, color: '#D4A373', fontWeight: '600' },

  listContainer: { backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFEBE9', overflow: 'hidden' },
  listItem:      { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  avatarBox:     { width: 45, height: 45, borderRadius: 22.5, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarText:    { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
  listInfo:      { flex: 1 },
  listTitle:     { fontSize: 16, fontWeight: 'bold', color: '#4E342E', marginBottom: 4 },
  listSubtitle:  { fontSize: 13, color: '#8D6E63' },
  listRightContent: { alignItems: 'flex-end' },
  ratingText:    { fontSize: 12, color: '#FFB300', fontWeight: 'bold', marginBottom: 5 },
  statusBadge:   { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  statusText:    { fontSize: 11, fontWeight: 'bold' },
  emptyText:     { textAlign: 'center', color: '#8D6E63', padding: 20, fontSize: 14 },

  notificationPopup:  { position: 'absolute', top: 80, right: 20, left: 20, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#EFEBE9', maxHeight: 400, zIndex: 1000, elevation: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.15, shadowRadius: 10, overflow: 'hidden' },
  notifHeaderRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  notifHeaderTitle:   { fontSize: 16, fontWeight: 'bold', color: '#5D4037' },
  notifListScroll:    { flexGrow: 0 },
  notifItem:          { flexDirection: 'row', padding: 15, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F5F5F5', backgroundColor: '#FFFFFF' },
  notifItemUnread:    { backgroundColor: '#FEF6ED' },
  notifIconBox:       { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 12, marginTop: 2 },
  notifEmoji:         { fontSize: 20 },
  notifTextContainer: { flex: 1 },
  notifTitle:         { fontSize: 13, fontWeight: '600', color: '#3E2723', lineHeight: 18, marginBottom: 4 },
  notifTime:          { fontSize: 11, color: '#8D6E63' },
});

export default DashboardScreen;