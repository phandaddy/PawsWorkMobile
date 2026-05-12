// WalletScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, ScrollView, 
  TouchableOpacity, Modal, TextInput, ActivityIndicator,
  Alert, RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import BottomNav from '../components/BottomNav';
import { getAPIUrl, getHeaders } from '../config/api';

// ==========================================
// HELPERS
// ==========================================
const formatVND = (amount) => {
  if (!amount) return 'đ0';
  return `đ${Number(amount).toLocaleString('vi-VN')}`;
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  return `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}/${d.getFullYear()}`;
};

const getTransactionStyle = (type) => {
  switch (type) {
    case 'earning':
    case 'deposit':  return { isIncome: true,  label: type === 'deposit' ? 'Nạp tiền' : 'Thu nhập' };
    case 'expense':
    case 'withdrawal': return { isIncome: false, label: type === 'withdrawal' ? 'Rút tiền' : 'Chi tiêu' };
    default: return { isIncome: true, label: type };
  }
};

// ==========================================
// COMPONENT CHÍNH
// ==========================================
const WalletScreen = ({ navigation }) => {
  const [viewMode,      setViewMode]      = useState('overview');
  const [filter,        setFilter]        = useState('Tất cả');
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // ── State dữ liệu ──
  const [wallet,       setWallet]       = useState(null);
  const [transactions, setTransactions] = useState([]);

  // ── State popup ──
  const [showDeposit,  setShowDeposit]  = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount,       setAmount]       = useState('');
  const [description,  setDescription]  = useState('');

  useEffect(() => { fetchAll(); }, []);

  // ==========================================
  // FETCH
  // ==========================================
  const fetchAll = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const [walletRes, transRes] = await Promise.all([
        fetch(`${API_URL}/wallets`,      { headers }),
        fetch(`${API_URL}/transactions`, { headers }),
      ]);

      if (walletRes.ok) {
        const data = await walletRes.json();
        setWallet(data);
      }

      if (transRes.ok) {
        const data = await transRes.json();
        setTransactions(data);
      }

    } catch (error) {
      console.log('Lỗi fetch wallet:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  // ==========================================
  // NẠP / RÚT TIỀN
  // ==========================================
  const handleTransaction = async (type) => {
    const parsedAmount = parseInt(amount.replace(/\D/g, ''));
    if (!parsedAmount || parsedAmount <= 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tiền hợp lệ');
      return;
    }

    setActionLoading(true);
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const res = await fetch(`${API_URL}/wallets/${type}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amount:      parsedAmount,
          description: description || (type === 'deposit' ? 'Nạp tiền vào ví' : 'Rút tiền từ ví'),
        })
      });

      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Thất bại', data.message || 'Có lỗi xảy ra');
        return;
      }

      Alert.alert('✅ Thành công', data.message);
      setAmount('');
      setDescription('');
      setShowDeposit(false);
      setShowWithdraw(false);
      fetchAll(); // Reload dữ liệu

    } catch (error) {
      Alert.alert('Lỗi', error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // ==========================================
  // RENDER TRANSACTION
  // ==========================================
  const renderTransactionItem = (item) => {
    const { isIncome } = getTransactionStyle(item.type);
    return (
      <View key={item.transactionId?.toString()} style={styles.transItem}>
        <View style={[styles.transIconBox, { backgroundColor: isIncome ? '#E8F5E9' : '#FFEBEE' }]}>
          <Ionicons
            name={isIncome ? "arrow-down-outline" : "arrow-up-outline"}
            size={18}
            color={isIncome ? '#4CAF50' : '#E53935'}
            style={{ transform: [{ rotate: '45deg' }] }}
          />
        </View>
        <View style={styles.transInfo}>
          <Text style={styles.transTitle}>{item.description}</Text>
          <Text style={styles.transDate}>{formatDate(item.transactedAt)}</Text>
        </View>
        <Text style={[styles.transAmount, { color: isIncome ? '#4CAF50' : '#E53935' }]}>
          {isIncome ? '+' : '-'}{formatVND(item.amountVnd)}
        </Text>
      </View>
    );
  };

  // ==========================================
  // POPUP NẠP / RÚT TIỀN
  // ==========================================
  const renderModal = (type) => {
    const isDeposit = type === 'deposit';
    const visible   = isDeposit ? showDeposit : showWithdraw;
    const setVisible= isDeposit ? setShowDeposit : setShowWithdraw;

    return (
      <Modal visible={visible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isDeposit ? '💳 Nạp Tiền' : '🏦 Rút Tiền'}
              </Text>
              <TouchableOpacity onPress={() => { setVisible(false); setAmount(''); setDescription(''); }}>
                <Ionicons name="close" size={24} color="#5D4037" />
              </TouchableOpacity>
            </View>

            {/* Số dư hiện tại */}
            <View style={styles.modalBalance}>
              <Text style={styles.modalBalanceLabel}>Số dư hiện tại</Text>
              <Text style={styles.modalBalanceValue}>{formatVND(wallet?.balanceVnd)}</Text>
            </View>

            {/* Nhập số tiền */}
            <Text style={styles.modalLabel}>Số tiền (VNĐ)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="VD: 100000"
              placeholderTextColor="#999"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            {/* Gợi ý nhanh */}
            <View style={styles.quickAmounts}>
              {['50000', '100000', '200000', '500000'].map(a => (
                <TouchableOpacity
                  key={a}
                  style={styles.quickBtn}
                  onPress={() => setAmount(a)}
                >
                  <Text style={styles.quickBtnText}>
                    {parseInt(a) >= 1000 ? `${parseInt(a)/1000}K` : a}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Ghi chú */}
            <Text style={styles.modalLabel}>Ghi chú (tùy chọn)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={isDeposit ? "Nạp tiền vào ví" : "Rút tiền từ ví"}
              placeholderTextColor="#999"
              value={description}
              onChangeText={setDescription}
            />

            {/* Nút xác nhận */}
            <TouchableOpacity
              style={[styles.modalConfirmBtn, { backgroundColor: isDeposit ? '#4CAF50' : '#E53935' }, actionLoading && { opacity: 0.7 }]}
              onPress={() => handleTransaction(type)}
              disabled={actionLoading}
            >
              {actionLoading
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.modalConfirmText}>
                    {isDeposit ? 'Xác Nhận Nạp Tiền' : 'Xác Nhận Rút Tiền'}
                  </Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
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
  // MÀN HÌNH LỊCH SỬ
  // ==========================================
  if (viewMode === 'history') {
    const filteredTrans = transactions.filter(t => {
      const { isIncome } = getTransactionStyle(t.type);
      if (filter === 'Thu nhập') return isIncome;
      if (filter === 'Chi tiêu') return !isIncome;
      return true;
    });

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerDetail}>
          <TouchableOpacity onPress={() => setViewMode('overview')} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color="#5D4037" />
          </TouchableOpacity>
        </View>
        <View style={styles.historyFullCard}>
          <Text style={styles.historyFullTitle}>Lịch Sử Giao Dịch</Text>
          <View style={styles.filterRowInside}>
            {['Tất cả', 'Thu nhập', 'Chi tiêu'].map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTab, filter === tab && styles.filterTabActive]}
                onPress={() => setFilter(tab)}
              >
                <Text style={[styles.filterTabText, filter === tab && styles.filterTabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
            {filteredTrans.length > 0
              ? filteredTrans.map(renderTransactionItem)
              : <Text style={{ textAlign: 'center', color: '#8D6E63', padding: 20 }}>Không có giao dịch nào</Text>
            }
          </ScrollView>
        </View>
        <BottomNav activeTab="Wallet" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ==========================================
  // MÀN HÌNH TỔNG QUAN
  // ==========================================
  return (
    <SafeAreaView style={styles.container}>
      {/* Popup nạp tiền */}
      {renderModal('deposit')}
      {/* Popup rút tiền */}
      {renderModal('withdraw')}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#D4A373']} />}
      >
        <Text style={styles.mainTitle}>Ví Tiền</Text>
        <Text style={styles.subTitle}>Theo dõi thu nhập và giao dịch</Text>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>TỔNG SỐ DƯ</Text>
          <Text style={styles.balanceAmount}>{formatVND(wallet?.balanceVnd)}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Thu nhập tháng này</Text>
              <Text style={[styles.statValue, { color: '#4CAF50' }]}>{formatVND(wallet?.thisMonthIncome)}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Chi tiêu tháng này</Text>
              <Text style={[styles.statValue, { color: '#FF5252' }]}>{formatVND(wallet?.thisMonthExpense)}</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setShowDeposit(true)}>
              <Ionicons name="arrow-up-circle" size={20} color="#FFF" />
              <Text style={styles.actionBtnText}>Nạp Tiền</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#8D6E63' }]} onPress={() => setShowWithdraw(true)}>
              <Ionicons name="arrow-down-circle" size={20} color="#FFF" />
              <Text style={styles.actionBtnText}>Rút Tiền</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Lịch sử giao dịch gần nhất */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Lịch Sử Giao Dịch</Text>
          <TouchableOpacity onPress={() => setViewMode('history')}>
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.miniHistoryCard}>
          {transactions.length > 0
            ? transactions.slice(0, 4).map(renderTransactionItem)
            : <Text style={{ textAlign: 'center', color: '#8D6E63', padding: 20 }}>Chưa có giao dịch</Text>
          }
        </View>

      </ScrollView>
      <BottomNav activeTab="Wallet" navigation={navigation} />
    </SafeAreaView>
  );
};

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#FFF8F0' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  mainTitle:     { fontSize: 24, fontWeight: 'bold', color: '#5D4037' },
  subTitle:      { fontSize: 13, color: '#8D6E63', marginBottom: 20 },

  balanceCard:   { backgroundColor: '#7A5C4D', borderRadius: 24, padding: 25, marginBottom: 25, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  balanceLabel:  { color: '#D7CCC8', fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  balanceAmount: { color: '#FFF', fontSize: 32, fontWeight: 'bold', marginVertical: 10 },
  statsRow:      { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 20 },
  statBox:       { flex: 1 },
  statLabel:     { color: '#D7CCC8', fontSize: 10, marginBottom: 4 },
  statValue:     { fontSize: 14, fontWeight: 'bold' },
  statDivider:   { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 15 },
  actionRow:     { flexDirection: 'row', gap: 12 },
  actionBtn:     { flex: 1, flexDirection: 'row', backgroundColor: '#D4A373', paddingVertical: 12, borderRadius: 15, justifyContent: 'center', alignItems: 'center', gap: 8 },
  actionBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },

  sectionHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle:     { fontSize: 16, fontWeight: 'bold', color: '#5D4037' },
  seeAllText:       { color: '#D4A373', fontWeight: 'bold', fontSize: 13 },
  miniHistoryCard:  { backgroundColor: '#FFF', borderRadius: 20, padding: 10, borderWidth: 1, borderColor: '#EFEBE9' },

  transItem:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  transIconBox: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  transInfo:    { flex: 1 },
  transTitle:   { fontSize: 14, fontWeight: 'bold', color: '#4E342E', marginBottom: 4 },
  transDate:    { fontSize: 11, color: '#A1887F' },
  transAmount:  { fontSize: 15, fontWeight: 'bold' },

  headerDetail:     { padding: 20, paddingBottom: 10 },
  backBtn:          { width: 40 },
  historyFullCard:  { flex: 1, backgroundColor: '#FFF', borderRadius: 24, marginHorizontal: 20, marginBottom: 80, padding: 20, borderWidth: 1, borderColor: '#EFEBE9' },
  historyFullTitle: { fontSize: 18, fontWeight: 'bold', color: '#5D4037', marginBottom: 20 },
  filterRowInside:  { flexDirection: 'row', marginBottom: 20, gap: 10 },
  filterTab:        { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF8F0' },
  filterTabActive:  { backgroundColor: '#8D6E63' },
  filterTabText:    { fontSize: 13, color: '#8D6E63', fontWeight: '600' },
  filterTabTextActive: { color: '#FFF' },

  // ── Modal ──
  modalOverlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:         { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 25 },
  modalHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:        { fontSize: 20, fontWeight: 'bold', color: '#5D4037' },
  modalBalance:      { backgroundColor: '#FFF8F0', borderRadius: 16, padding: 16, marginBottom: 20, alignItems: 'center' },
  modalBalanceLabel: { fontSize: 12, color: '#8D6E63', marginBottom: 4 },
  modalBalanceValue: { fontSize: 24, fontWeight: 'bold', color: '#5D4037' },
  modalLabel:        { fontSize: 13, fontWeight: 'bold', color: '#705341', marginBottom: 8 },
  modalInput:        { backgroundColor: '#FFF8F0', borderWidth: 1, borderColor: '#BCAAA4', borderRadius: 12, padding: 14, fontSize: 16, color: '#333', marginBottom: 16 },
  quickAmounts:      { flexDirection: 'row', gap: 8, marginBottom: 16 },
  quickBtn:          { flex: 1, backgroundColor: '#FFF8F0', borderWidth: 1, borderColor: '#BCAAA4', borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  quickBtnText:      { fontSize: 13, fontWeight: 'bold', color: '#5D4037' },
  modalConfirmBtn:   { paddingVertical: 16, borderRadius: 25, alignItems: 'center', marginTop: 8 },
  modalConfirmText:  { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});

export default WalletScreen;