// BookingFormScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Alert, ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import BottomNav from '../components/BottomNav';
import { getAPIUrl, getHeaders } from '../config/api';

const BookingFormScreen = ({ navigation }) => {
  const [loading,       setLoading]       = useState(true);
  const [submitting,    setSubmitting]    = useState(false);
  const [pets,          setPets]          = useState([]);
  const [shifts,        setShifts]        = useState([]);
  const [bookedDates,   setBookedDates]   = useState([]);
  const [selectedPet,   setSelectedPet]   = useState(null);
  const [selectedShift, setSelectedShift] = useState(null);
  const [includeFood,   setIncludeFood]   = useState(false);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxDate = new Date(today);
  maxDate.setDate(today.getDate() + 20);

  const [selectedDate, setSelectedDate] = useState(today);
  const [viewDate,     setViewDate]     = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  // ── Format helpers ──
  const formatDateOnly = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const formatMonth = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    return timeStr.substring(0, 5);
  };

  // ==========================================
  // FETCH
  // ==========================================
  useEffect(() => { fetchInitial(); }, []);

  useEffect(() => {
    fetchShifts();
    fetchBookedDates();
    setSelectedShift(null);
  }, [selectedDate]);

  const fetchInitial = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const petsRes = await fetch(`${API_URL}/pets`, { headers });
      if (petsRes.ok) {
        const data = await petsRes.json();
        setPets(data);
        if (data.length > 0) setSelectedPet(data[0]);
      }

      await fetchShifts();
      await fetchBookedDates();
    } catch (err) {
      console.log('Lỗi fetch initial:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchShifts = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();
      const res = await fetch(
        `${API_URL}/shifts?date=${formatDateOnly(selectedDate)}`,
        { headers }
      );
      if (res.ok) setShifts(await res.json());
    } catch (err) {
      console.log('Lỗi fetch shifts:', err.message);
    }
  };

  const fetchBookedDates = async () => {
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();
      const res = await fetch(
        `${API_URL}/bookings/dates?month=${formatMonth(selectedDate)}`,
        { headers }
      );
      if (res.ok) {
        const data = await res.json();
        setBookedDates(data.map(d => d.workDate));
      }
    } catch (err) {
      console.log('Lỗi fetch dates:', err.message);
    }
  };

  // ==========================================
  // ĐẶT LỊCH
  // ==========================================
  const handleSubmit = async () => {
    if (!selectedPet || !selectedShift) {
      Alert.alert('Lỗi', 'Vui lòng chọn thú cưng và ca làm');
      return;
    }

    setSubmitting(true);
    try {
      const API_URL = await getAPIUrl();
      const headers = await getHeaders();

      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          petId:       selectedPet.petId,
          shiftId:     selectedShift.shiftId,
          workDate:    formatDateOnly(selectedDate),
          includeFood,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Thất bại', data.message || 'Có lỗi xảy ra');
        return;
      }

      Alert.alert(
        '✅ Thành công',
        `Đã đặt ${selectedPet.name} - ${selectedShift.shiftName} ngày ${formatDateOnly(selectedDate)}`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // CALENDAR
  // ==========================================
  const generateCalendarGrid = () => {
    const year  = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth   = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay();
    let grid = [], row = [];
    for (let i = 0; i < firstDayIndex; i++) row.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      row.push(new Date(year, month, d));
      if (row.length === 7) { grid.push(row); row = []; }
    }
    if (row.length > 0) {
      while (row.length < 7) row.push(null);
      grid.push(row);
    }
    return grid;
  };

  const isBookedDate = (dateObj) => {
    if (!dateObj) return false;
    const str = formatDateOnly(dateObj);
    return bookedDates.some(d => d === str || d?.toString().startsWith(str));
  };

  const daysOfWeek  = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const monthNames  = ['1','2','3','4','5','6','7','8','9','10','11','12'];
  const calendarGrid = generateCalendarGrid();

  const handlePrevMonth = () => {
    if (viewDate.getFullYear() === today.getFullYear() &&
        viewDate.getMonth()    === today.getMonth()) return;
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    if (viewDate.getFullYear() === maxDate.getFullYear() &&
        viewDate.getMonth()    === maxDate.getMonth()) return;
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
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
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* CALENDAR */}
        <View style={styles.calendarCard}>
          <View style={styles.calHeaderRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color="#5D4037" />
            </TouchableOpacity>
            <View style={styles.monthControls}>
              <TouchableOpacity onPress={handlePrevMonth} style={styles.monthBtn}>
                <Ionicons name="caret-back" size={16} color="#A1887F" />
              </TouchableOpacity>
              <Text style={styles.calMonthText}>
                Tháng {monthNames[viewDate.getMonth()]}, {viewDate.getFullYear()}
              </Text>
              <TouchableOpacity onPress={handleNextMonth} style={styles.monthBtn}>
                <Ionicons name="caret-forward" size={16} color="#A1887F" />
              </TouchableOpacity>
            </View>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.calDaysRow}>
            {daysOfWeek.map((day, i) => (
              <Text key={i} style={styles.calDayText}>{day}</Text>
            ))}
          </View>

          {calendarGrid.map((week, wIndex) => (
            <View key={wIndex} style={styles.calWeekRow}>
              {week.map((dateObj, dIndex) => {
                if (!dateObj) return <View key={dIndex} style={styles.calDateCell} />;
                const ts         = dateObj.getTime();
                const isSelected = ts === selectedDate.getTime();
                const isToday    = ts === today.getTime();
                const isBooked   = isBookedDate(dateObj);
                const isPast     = dateObj < today;
                const isTooFar   = dateObj > maxDate;
                const isDisabled = isPast || isTooFar;

                return (
                  <View key={dIndex} style={styles.calDateCell}>
                    <TouchableOpacity
                      disabled={isDisabled}
                      onPress={() => setSelectedDate(dateObj)}
                      style={[
                        styles.dateCircle,
                        isSelected && styles.dateCircleSelected,
                        isDisabled && styles.dateCircleDisabled,
                      ]}
                    >
                      <Text style={[
                        styles.dateText,
                        isSelected && styles.dateTextSelected,
                        isDisabled && styles.dateTextDisabled,
                      ]}>
                        {dateObj.getDate()}
                      </Text>
                    </TouchableOpacity>
                    <View style={styles.dotsContainer}>
                      {isToday  && <View style={[styles.dot, { backgroundColor: '#EAA871' }]} />}
                      {isBooked && <View style={[styles.dot, { backgroundColor: '#4CAF50' }]} />}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}

          <View style={styles.calLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EAA871' }]} />
              <Text style={styles.legendText}>Hôm nay</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
              <Text style={styles.legendText}>Có lịch</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#8D6E63' }]} />
              <Text style={styles.legendText}>Đang chọn</Text>
            </View>
          </View>
        </View>

        {/* FORM */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Chọn Ca — {formatDateOnly(selectedDate)}</Text>

          {/* Chọn thú cưng */}
          <Text style={styles.sectionLabel}>Thú cưng</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            <View style={styles.petsRow}>
              {pets.map(pet => (
                <TouchableOpacity
                  key={pet.petId}
                  style={[styles.petBtn, selectedPet?.petId === pet.petId && styles.petBtnActive]}
                  onPress={() => setSelectedPet(pet)}
                >
                  <Text style={[styles.petBtnText, selectedPet?.petId === pet.petId && styles.petBtnTextActive]}>
                    {pet.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Chọn ca */}
          <Text style={styles.sectionLabel}>Ca làm việc</Text>
          <View style={styles.shiftsRow}>
            {shifts.map(shift => {
              const isSelected = selectedShift?.shiftId === shift.shiftId;
              const isDisabled = shift.isFull;
              return (
                <TouchableOpacity
                  key={shift.shiftId}
                  disabled={isDisabled}
                  style={[
                    styles.shiftBox,
                    isDisabled && styles.shiftBoxDisabled,
                    isSelected  && styles.shiftBoxSelected,
                  ]}
                  onPress={() => setSelectedShift(shift)}
                >
                  <Text style={[styles.shiftTitle, isDisabled && styles.shiftTextDisabled]}>
                    {shift.shiftName}
                  </Text>
                  <Text style={[styles.shiftTime, isDisabled && styles.shiftTextDisabled]}>
                    {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                  </Text>
                  {isDisabled && (
                    <Text style={styles.shiftBookedText}>Đã đầy</Text>
                  )}
                  {!isDisabled && (
                    <Text style={{ fontSize: 10, color: '#8D6E63', marginTop: 4 }}>
                      {shift.usedSlots}/{shift.maxSlots} slot
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Bao gồm thức ăn */}
          <TouchableOpacity
            style={styles.foodToggle}
            onPress={() => setIncludeFood(!includeFood)}
          >
            <Ionicons
              name={includeFood ? 'checkbox' : 'square-outline'}
              size={22}
              color="#8D6E63"
            />
            <Text style={styles.foodToggleText}>Bao gồm thức ăn</Text>
          </TouchableOpacity>

          {/* Thu nhập dự kiến */}
          <View style={styles.incomeBox}>
            <Text style={styles.incomeText}>
              $ Thu nhập dự kiến: đ{selectedShift?.basePayVnd?.toLocaleString('vi-VN') ?? '—'} / ca
            </Text>
          </View>

          {/* Nút đặt lịch */}
          <TouchableOpacity
            style={[styles.submitBtn, (!selectedShift || submitting) && styles.submitBtnDisabled]}
            disabled={!selectedShift || submitting}
            onPress={handleSubmit}
          >
            {submitting
              ? <ActivityIndicator color="#FFF" />
              : <Text style={[styles.submitBtnText, !selectedShift && styles.submitBtnTextDisabled]}>
                  Xác Nhận Đặt Lịch
                </Text>
            }
          </TouchableOpacity>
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
  scrollContent: { padding: 20, paddingBottom: 100 },

  calendarCard:  { backgroundColor: '#FFF', borderRadius: 20, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: '#EFEBE9' },
  calHeaderRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  backBtn:       { padding: 5 },
  monthControls: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  monthBtn:      { padding: 5 },
  calMonthText:  { fontSize: 16, fontWeight: 'bold', color: '#5D4037', minWidth: 110, textAlign: 'center' },
  calDaysRow:    { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  calDayText:    { fontSize: 12, color: '#A1887F', width: 30, textAlign: 'center' },
  calWeekRow:    { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  calDateCell:   { width: 35, height: 45, alignItems: 'center' },
  dateCircle:         { width: 32, height: 32, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  dateCircleSelected: { backgroundColor: '#8D6E63' },
  dateCircleDisabled: { backgroundColor: 'transparent' },
  dateText:         { fontSize: 14, color: '#5D4037', fontWeight: '500' },
  dateTextSelected: { color: '#FFF', fontWeight: 'bold' },
  dateTextDisabled: { color: '#D7CCC8', textDecorationLine: 'line-through' },
  dotsContainer: { flexDirection: 'row', gap: 3, marginTop: 3, height: 4 },
  dot:           { width: 4, height: 4, borderRadius: 2 },
  calLegend:     { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: 10, gap: 15 },
  legendItem:    { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot:     { width: 8, height: 8, borderRadius: 4 },
  legendText:    { fontSize: 11, color: '#8D6E63' },

  formCard:     { backgroundColor: '#FFF', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#EFEBE9' },
  formTitle:    { fontSize: 16, fontWeight: 'bold', color: '#5D4037', marginBottom: 15 },
  sectionLabel: { fontSize: 13, color: '#8D6E63', marginBottom: 10 },

  petsRow:          { flexDirection: 'row', gap: 10 },
  petBtn:           { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF8F0', borderWidth: 1, borderColor: '#EFEBE9' },
  petBtnActive:     { backgroundColor: '#8D6E63', borderColor: '#8D6E63' },
  petBtnText:       { fontSize: 13, color: '#8D6E63', fontWeight: '500' },
  petBtnTextActive: { color: '#FFF' },

  shiftsRow:         { flexDirection: 'row', gap: 8, marginBottom: 20 },
  shiftBox:          { flex: 1, backgroundColor: '#FFF8F0', borderRadius: 12, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: '#EFEBE9' },
  shiftBoxDisabled:  { backgroundColor: '#F5F5F5', borderColor: '#F5F5F5' },
  shiftBoxSelected:  { borderColor: '#8D6E63', backgroundColor: '#FEF6ED' },
  shiftTitle:        { fontSize: 13, fontWeight: 'bold', color: '#5D4037', marginBottom: 4 },
  shiftTime:         { fontSize: 10, color: '#8D6E63', textAlign: 'center' },
  shiftTextDisabled: { color: '#BDBDBD' },
  shiftBookedText:   { fontSize: 10, color: '#F44336', marginTop: 4, fontWeight: 'bold' },

  foodToggle:     { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  foodToggleText: { fontSize: 14, color: '#5D4037', fontWeight: '500' },

  incomeBox:  { backgroundColor: '#E8F5E9', padding: 12, borderRadius: 8, marginBottom: 20, alignItems: 'center' },
  incomeText: { color: '#2E7D32', fontWeight: 'bold', fontSize: 13 },

  submitBtn:             { backgroundColor: '#8D6E63', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  submitBtnDisabled:     { backgroundColor: '#EFEBE9' },
  submitBtnText:         { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  submitBtnTextDisabled: { color: '#A1887F' },
});

export default BookingFormScreen;