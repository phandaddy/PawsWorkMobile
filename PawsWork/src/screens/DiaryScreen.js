// DiaryScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, ScrollView, 
  TouchableOpacity, ActivityIndicator, RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import BottomNav from '../components/BottomNav';
import { getAPIUrl, getHeaders } from '../config/api';

// ==========================================
// HELPERS
// ==========================================
const getActivityStyle = (type) => {
  switch (type) {
    case 'eat':    return { bgColor: '#FFF3E0', mainColor: '#FFB74D', icon: 'restaurant',  label: 'ĂN UỐNG'   };
    case 'play':   return { bgColor: '#E8F5E9', mainColor: '#81C784', icon: 'tennisball',  label: 'VUI CHƠI'  };
    case 'sleep':  return { bgColor: '#E1F5FE', mainColor: '#4FC3F7', icon: 'moon',        label: 'NGHỈ NGƠI' };
    case 'health': return { bgColor: '#FCE4EC', mainColor: '#F06292', icon: 'medical',     label: 'SỨC KHỎE'  };
    default:       return { bgColor: '#F3E5F5', mainColor: '#BA68C8', icon: 'ellipsis-horizontal', label: 'KHÁC' };
  }
};

const formatTime = (timeString) => {
  if (!timeString) return '';
  const parts = timeString.split(':');
  if (parts.length < 2) return '';
  return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
};

const formatDate = () => {
  const d = new Date();
  return `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}/${d.getFullYear()}`;
};

// ==========================================
// COMPONENT CHÍNH
// ==========================================
const DiaryScreen = ({ navigation }) => {
  const [activeTab,  setActiveTab]  = useState('Tất cả');
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [logs,      setLogs]      = useState([]);
  const [petNames,  setPetNames]  = useState(['Tất cả']);
  const [stats,     setStats]     = useState({
    hoursToday:    '-',
    totalLogs:     '-',
    averageRating: '-',
  });

  useEffect(() => { fetchAll(); }, []);

  // ==========================================
  // FETCH
  // ==========================================
  const fetchAll = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const [logsRes, ratingsRes] = await Promise.all([
        fetch(`${API_URL}/activitylogs`, { headers }),
        fetch(`${API_URL}/petratings`,   { headers }),
      ]);

      // ── Activity Logs ──
      if (logsRes.ok) {
        const data = await logsRes.json();

        setStats(prev => ({
          ...prev,
          hoursToday: `${data.stats?.hoursToday ?? 0}h`,
          totalLogs:  data.stats?.totalLogs?.toString() ?? '0',
        }));

        setLogs(data.logs || []);

        // Lấy danh sách tên pet để làm filter tab
        const names = [...new Set((data.logs || []).map(l => l.petName))];
        setPetNames(['Tất cả', ...names]);
      }

      // ── Ratings ──
      if (ratingsRes.ok) {
        const data = await ratingsRes.json();
        setStats(prev => ({
          ...prev,
          averageRating: data.averageRating?.toString() ?? '-',
        }));
      }

    } catch (error) {
      console.log('Lỗi fetch diary:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  // Lọc log theo tab
  const filteredLogs = activeTab === 'Tất cả'
    ? logs
    : logs.filter(l => l.petName === activeTab);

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
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#D4A373']} />
        }
      >
        {/* HEADER */}
        <View style={styles.headerBox}>
          <Text style={styles.mainTitle}>Nhật Ký</Text>
          <Text style={styles.subTitle}>Hôm nay — {formatDate()}</Text>
        </View>

        {/* STATS — bỏ ô Khách hàng */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: '#FEF6ED' }]}>
            <Ionicons name="time-outline" size={20} color="#D4A373" style={{ marginBottom: 4 }} />
            <Text style={[styles.statValue, { color: '#D4A373' }]}>{stats.hoursToday}</Text>
            <Text style={[styles.statLabel, { color: '#D4A373' }]}>Giờ Làm</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="star-outline" size={20} color="#64B5F6" style={{ marginBottom: 4 }} />
            <Text style={[styles.statValue, { color: '#64B5F6' }]}>{stats.averageRating}</Text>
            <Text style={[styles.statLabel, { color: '#64B5F6' }]}>Rating</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#FCE4EC' }]}>
            <Ionicons name="camera-outline" size={20} color="#F06292" style={{ marginBottom: 4 }} />
            <Text style={[styles.statValue, { color: '#F06292' }]}>{stats.totalLogs}</Text>
            <Text style={[styles.statLabel, { color: '#F06292' }]}>Hoạt Động</Text>
          </View>
        </View>

        {/* FILTER TABS — tự động từ tên pet */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {petNames.map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.filterBtn, activeTab === tab && styles.filterBtnActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.filterText, activeTab === tab && styles.filterTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* TIMELINE */}
        <View style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>Timeline Hôm Nay</Text>
          <View style={styles.timelineList}>
            {filteredLogs.length === 0
              ? <Text style={styles.emptyText}>Không có hoạt động nào hôm nay.</Text>
              : filteredLogs.map((item, index) => {
                  console.log('logTime raw:', item.logTime, '| activityType:', item.activityType);
                  const style = getActivityStyle(item.activityType);
                  return (
                    <View key={item.logId?.toString()} style={styles.timelineItem}>
                      <View style={styles.timeCol}>
                        <Text style={styles.timeText}>{formatTime(item.logTime)}</Text>
                      </View>
                      <View style={styles.dividerCol}>
                        <View style={[styles.iconWrapper, { backgroundColor: style.mainColor }]}>
                          <Ionicons name={style.icon} size={12} color="#FFF" />
                        </View>
                        {index !== filteredLogs.length - 1 && (
                          <View style={styles.verticalLine} />
                        )}
                      </View>
                      <View style={[styles.contentCol, { backgroundColor: style.bgColor }]}>
                        <Text style={[styles.typeText, { color: style.mainColor }]}>{style.label}</Text>
                        <Text style={styles.descText}>{item.description || item.title}</Text>
                        <Text style={[styles.petTag, { color: style.mainColor }]}>{item.petName}</Text>
                      </View>
                    </View>
                  );
                })
            }
          </View>
        </View>

      </ScrollView>

      <BottomNav activeTab="Nhật Ký" navigation={navigation} />
    </SafeAreaView>
  );
};

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#FFF8F0' },
  scrollContent: { padding: 20, paddingBottom: 100 },

  headerBox:  { marginBottom: 20 },
  mainTitle:  { fontSize: 24, fontWeight: 'bold', color: '#5D4037' },
  subTitle:   { fontSize: 13, color: '#8D6E63', marginTop: 4 },

  // Stats — 3 ô thay vì 4
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statCard:       { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, marginHorizontal: 4 },
  statValue:      { fontSize: 16, fontWeight: 'bold', marginBottom: 2 },
  statLabel:      { fontSize: 10, fontWeight: '500' },

  // Filters
  filterScroll:    { marginBottom: 20 },
  filterContainer: { flexDirection: 'row', gap: 10, paddingRight: 20 },
  filterBtn:       { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EFEBE9' },
  filterBtnActive: { backgroundColor: '#8D6E63', borderColor: '#8D6E63' },
  filterText:      { fontSize: 13, color: '#8D6E63', fontWeight: '500' },
  filterTextActive:{ color: '#FFF', fontWeight: 'bold' },

  // Timeline
  timelineCard:  { backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#EFEBE9', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  timelineTitle: { fontSize: 16, fontWeight: 'bold', color: '#5D4037', marginBottom: 20 },
  emptyText:     { color: '#A1887F', textAlign: 'center', fontStyle: 'italic', marginTop: 10 },
  timelineList:  { paddingBottom: 10 },
  timelineItem:  { flexDirection: 'row', marginBottom: 15 },
  timeCol:       { width: 45, paddingTop: 6 },
  timeText:      { fontSize: 12, color: '#5D4037', fontWeight: '600' },
  dividerCol:    { width: 30, alignItems: 'center' },
  iconWrapper:   { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  verticalLine:  { flex: 1, width: 2, backgroundColor: '#EFEBE9', marginTop: 4, marginBottom: -15, zIndex: 1 },
  contentCol:    { flex: 1, borderRadius: 16, padding: 12, marginLeft: 5 },
  typeText:      { fontSize: 10, fontWeight: 'bold', marginBottom: 4, textTransform: 'uppercase' },
  descText:      { fontSize: 13, color: '#5D4037', lineHeight: 18, marginBottom: 6 },
  petTag:        { fontSize: 11, fontWeight: 'bold' },
});

export default DiaryScreen;