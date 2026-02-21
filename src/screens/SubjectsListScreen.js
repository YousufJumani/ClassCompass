import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, Switch, ScrollView, TouchableOpacity } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';
import { computeSubjectMetrics, computeLabMetrics } from '../logic/attendanceLogic';
import SubjectCard from '../components/SubjectCard';

export default function SubjectsListScreen({ navigation }) {
  const { subjects, addSubject } = useSubjects();
  const { theme, isDark } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [creditHours, setCreditHours] = useState('3');
  const [minPercent, setMinPercent] = useState('75');
  const [hasLab, setHasLab] = useState(false);
  const [labCredits, setLabCredits] = useState('1');
  const [maxLabMisses, setMaxLabMisses] = useState('3');

  const activeSubjects = useMemo(() => subjects.filter(s => !s.archived), [subjects]);

  // Helper to get attendance color based on percentage
  const getAttendanceColor = (pct) => {
    if (pct >= 75) return '#22c55e'; // Green - safe
    if (pct >= 65) return '#f59e0b'; // Yellow - warning
    return '#ef4444'; // Red - danger
  };

  // Calculate overall attendance stats
  const overallStats = useMemo(() => {
    if (activeSubjects.length === 0) return null;
    
    let totalAttended = 0;
    let totalClasses = 0;
    let subjectsDanger = 0;  // < 65%
    let subjectsWarning = 0; // 65-74%
    let subjectsSafe = 0;    // >= 75%
    
    activeSubjects.forEach(subject => {
      const metrics = computeSubjectMetrics(subject);
      totalAttended += Math.round(metrics.attendedWeight || 0);
      totalClasses += Math.round(metrics.effectiveTotal || 0);
      
      const pct = metrics.currentPercent || 0;
      if (pct >= 75) {
        subjectsSafe++;
      } else if (pct >= 65) {
        subjectsWarning++;
      } else {
        subjectsDanger++;
      }
    });
    
    const overallPct = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 0;
    
    return {
      overallPct,
      totalAttended,
      totalClasses,
      subjectsDanger,
      subjectsWarning,
      subjectsSafe,
      totalSubjects: activeSubjects.length,
    };
  }, [activeSubjects]);

  const totalClasses = (parseInt(creditHours, 10) || 3) * 14;

  const handleAdd = () => {
    if (!name.trim()) return;
    const subject = {
      id: `${Date.now()}`,
      name: name.trim(),
      creditHours: parseInt(creditHours, 10) || 3,
      plannedTotalClasses: totalClasses,
      minPercent: parseInt(minPercent, 10) || 75,
      hasLab,
      labCredits: hasLab ? (parseInt(labCredits, 10) || 1) : 0,
      maxLabMisses: hasLab ? (parseInt(maxLabMisses, 10) || 3) : 0,
      sessions: [],
      labSessions: [],
      createdAt: new Date().toISOString(),
      archived: false,
    };
    addSubject(subject);
    setName('');
    setCreditHours('3');
    setMinPercent('75');
    setHasLab(false);
    setLabCredits('1');
    setMaxLabMisses('3');
    setModalVisible(false);
  };

  const renderItem = ({ item }) => {
    const metrics = computeSubjectMetrics(item);
    const labMetrics = computeLabMetrics(item);
    return (
      <SubjectCard
        subject={item}
        metrics={metrics}
        labMetrics={labMetrics}
        onPress={() => navigation.navigate('SubjectDetail', { subjectId: item.id })}
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.greeting, { color: theme.primary }]}>📚 Attendance Tracker</Text>
            <Text style={[styles.title, { color: theme.text }]}>Your Subjects</Text>
          </View>
          <TouchableOpacity 
            style={[styles.scheduleBtn, { backgroundColor: theme.primary + '15', borderColor: theme.primary }]}
            onPress={() => navigation.navigate('Schedule')}
          >
            <Text style={{ fontSize: 18 }}>📅</Text>
            <Text style={[styles.scheduleBtnText, { color: theme.primary }]}>Schedule</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.scheduleBtn, { backgroundColor: '#10b981' + '15', borderColor: '#10b981' }]}
            onPress={() => navigation.navigate('Today')}
          >
            <Text style={{ fontSize: 18 }}>⚡</Text>
            <Text style={[styles.scheduleBtnText, { color: '#10b981' }]}>Today</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity 
          style={[styles.insightsBtn, { backgroundColor: theme.card }]}
          onPress={() => navigation.navigate('Insights')}
        >
          <Text style={{ fontSize: 16 }}>📊</Text>
          <Text style={[styles.insightsBtnText, { color: theme.text }]}>Smart Insights</Text>
          <Text style={[styles.insightsBtnArrow, { color: theme.textSecondary }]}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Overall Stats Card */}
      {overallStats && (
        <View style={[
          styles.statsCard, 
          { backgroundColor: theme.card },
          !isDark && styles.statsCardGlossy
        ]}>
          <Text style={[styles.bigPct, { color: getAttendanceColor(overallStats.overallPct) }]}>
            {overallStats.overallPct}%
          </Text>
          <View style={styles.statsInfo}>
            <Text style={[styles.statsTitle, { color: theme.text }]}>{overallStats.totalAttended}/{overallStats.totalClasses}</Text>
            <Text style={[styles.statsSubtitle, { color: theme.textMuted }]}>classes attended</Text>
          </View>
          <View style={styles.statsPills}>
            {overallStats.subjectsSafe > 0 && (
              <View style={[styles.pill, { backgroundColor: isDark ? '#14532d' : '#bbf7d0' }, !isDark && styles.pillGlossy]}>
                <Text style={[styles.pillText, { color: isDark ? '#4ade80' : '#15803d', fontWeight: '700' }]}>{overallStats.subjectsSafe}</Text>
              </View>
            )}
            {overallStats.subjectsWarning > 0 && (
              <View style={[styles.pill, { backgroundColor: isDark ? '#78350f' : '#fde68a' }, !isDark && styles.pillGlossy]}>
                <Text style={[styles.pillText, { color: isDark ? '#fbbf24' : '#b45309', fontWeight: '700' }]}>{overallStats.subjectsWarning}</Text>
              </View>
            )}
            {overallStats.subjectsDanger > 0 && (
              <View style={[styles.pill, { backgroundColor: isDark ? '#7f1d1d' : '#fecaca' }, !isDark && styles.pillGlossy]}>
                <Text style={[styles.pillText, { color: isDark ? '#f87171' : '#b91c1c', fontWeight: '700' }]}>{overallStats.subjectsDanger}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      <FlatList
        contentContainerStyle={styles.list}
        data={activeSubjects}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={[styles.emptyText, { color: theme.text }]}>No subjects yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>Add your first subject to get started</Text>
            <TouchableOpacity 
              style={[styles.emptyAddBtn, { backgroundColor: theme.primary }]}
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.emptyAddBtnText}>+ Add Subject</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Pressable style={[styles.fab, { backgroundColor: theme.primary }]} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.5)' }]}>
          <ScrollView style={[styles.modalScroll, { backgroundColor: theme.card }]} contentContainerStyle={styles.modalContent}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Subject</Text>
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Subject Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
              placeholder="e.g., Data Structures"
              placeholderTextColor={theme.textMuted}
              value={name}
              onChangeText={setName}
            />
            
            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Credit Hours</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
                  placeholder="3"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="number-pad"
                  value={creditHours}
                  onChangeText={setCreditHours}
                />
              </View>
              <View style={styles.halfInput}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Required %</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
                  placeholder="75"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="number-pad"
                  value={minPercent}
                  onChangeText={setMinPercent}
                />
              </View>
            </View>

            <View style={[styles.infoBox, { backgroundColor: theme.primaryBg }]}>
              <Text style={[styles.infoText, { color: theme.primary }]}>📅 Total Classes: {totalClasses} ({creditHours || 3} credits × 14 weeks)</Text>
            </View>

            <View style={[styles.switchRow, { borderTopColor: theme.border }]}>
              <View>
                <Text style={[styles.switchLabel, { color: theme.text }]}>Has Lab Component?</Text>
                <Text style={[styles.switchSubtext, { color: theme.textMuted }]}>Labs have 13 sessions total</Text>
              </View>
              <Switch
                value={hasLab}
                onValueChange={setHasLab}
                trackColor={{ false: theme.bgSecondary, true: theme.primaryLight }}
                thumbColor={hasLab ? theme.primary : theme.textMuted}
              />
            </View>

            {hasLab && (
              <View style={[styles.labSection, { backgroundColor: theme.purpleBg }]}>
                <View style={styles.row}>
                  <View style={styles.halfInput}>
                    <Text style={[styles.inputLabel, { color: theme.purple }]}>Lab Credits</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.card, color: theme.text }]}
                      placeholder="1"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="number-pad"
                      value={labCredits}
                      onChangeText={setLabCredits}
                    />
                  </View>
                  <View style={styles.halfInput}>
                    <Text style={[styles.inputLabel, { color: theme.purple }]}>Max Lab Misses</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.card, color: theme.text }]}
                      placeholder="3"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="number-pad"
                      value={maxLabMisses}
                      onChangeText={setMaxLabMisses}
                    />
                  </View>
                </View>
              </View>
            )}

            <View style={styles.modalButtons}>
              <Pressable style={[styles.cancelButton, { backgroundColor: theme.bgSecondary }]} onPress={() => setModalVisible(false)}>
                <Text style={[styles.cancelButtonText, { color: theme.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.confirmButton, { backgroundColor: theme.primary }]} onPress={handleAdd}>
                <Text style={styles.confirmButtonText}>Add Subject</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  scheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  scheduleBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  greeting: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '600',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
  },
  // Stats Card
  statsCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  statsCardGlossy: {
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  pillGlossy: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bigPct: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  statsInfo: {
    flex: 1,
    marginLeft: 12,
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  statsSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  statsPills: {
    flexDirection: 'row',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  list: {
    padding: 20,
    paddingTop: 12,
    paddingBottom: 100,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  emptyAddBtn: {
    marginTop: 24,
    backgroundColor: '#6366f1',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyAddBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 30,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '400',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalScroll: {
    maxHeight: '90%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalContent: {
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1e293b',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  infoBox: {
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  infoText: {
    color: '#0369a1',
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  switchSubtext: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  labSection: {
    backgroundColor: '#faf5ff',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#64748b',
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  insightsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 12,
    gap: 8,
  },
  insightsBtnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  insightsBtnArrow: {
    fontSize: 16,
  },
});
