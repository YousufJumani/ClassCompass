import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ToastAndroid, Platform, Alert, Modal, TextInput, ScrollView, Switch } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { computeSubjectMetrics, computeLabMetrics, simulateMissNextClass, simulateMissNextLab } from '../logic/attendanceLogic';

function showToast(message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert('', message);
  }
}

function EditModal({ visible, onClose, subject, onSave }) {
  const [name, setName] = useState(subject?.name || '');
  const [creditHours, setCreditHours] = useState(subject?.creditHours?.toString() || '3');
  const [minPercent, setMinPercent] = useState(subject?.minPercent?.toString() || '75');
  const [hasLab, setHasLab] = useState(subject?.hasLab || false);
  const [labCredits, setLabCredits] = useState(subject?.labCredits?.toString() || '1');
  const [maxLabMisses, setMaxLabMisses] = useState(subject?.maxLabMisses?.toString() || '3');

  React.useEffect(() => {
    if (subject) {
      setName(subject.name || '');
      setCreditHours(subject.creditHours?.toString() || '3');
      setMinPercent(subject.minPercent?.toString() || '75');
      setHasLab(subject.hasLab || false);
      setLabCredits(subject.labCredits?.toString() || '1');
      setMaxLabMisses(subject.maxLabMisses?.toString() || '3');
    }
  }, [subject]);

  const totalClasses = (parseInt(creditHours, 10) || 3) * 14;

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      ...subject,
      name: name.trim(),
      creditHours: parseInt(creditHours, 10) || 3,
      plannedTotalClasses: totalClasses,
      minPercent: parseInt(minPercent, 10) || 75,
      hasLab,
      labCredits: hasLab ? (parseInt(labCredits, 10) || 1) : 0,
      maxLabMisses: hasLab ? (parseInt(maxLabMisses, 10) || 3) : 0,
      labSessions: subject.labSessions || [],
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalContent}>
          <Text style={styles.modalTitle}>Edit Subject</Text>
          
          <Text style={styles.inputLabel}>Subject Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Subject name"
            placeholderTextColor="#94a3b8"
            value={name}
            onChangeText={setName}
          />
          
          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Text style={styles.inputLabel}>Credit Hours</Text>
              <TextInput
                style={styles.input}
                placeholder="3"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                value={creditHours}
                onChangeText={setCreditHours}
              />
            </View>
            <View style={styles.halfInput}>
              <Text style={styles.inputLabel}>Required %</Text>
              <TextInput
                style={styles.input}
                placeholder="75"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                value={minPercent}
                onChangeText={setMinPercent}
              />
            </View>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>📅 Total Classes: {totalClasses} ({creditHours || 3} credits × 14 weeks)</Text>
          </View>

          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>Has Lab Component?</Text>
              <Text style={styles.switchSubtext}>Labs have 13 sessions total</Text>
            </View>
            <Switch
              value={hasLab}
              onValueChange={setHasLab}
              trackColor={{ false: '#e2e8f0', true: '#c7d2fe' }}
              thumbColor={hasLab ? '#6366f1' : '#94a3b8'}
            />
          </View>

          {hasLab && (
            <View style={styles.labSection}>
              <View style={styles.row}>
                <View style={styles.halfInput}>
                  <Text style={styles.inputLabel}>Lab Credits</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="1"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    value={labCredits}
                    onChangeText={setLabCredits}
                  />
                </View>
                <View style={styles.halfInput}>
                  <Text style={styles.inputLabel}>Max Lab Misses</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="3"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    value={maxLabMisses}
                    onChangeText={setMaxLabMisses}
                  />
                </View>
              </View>
            </View>
          )}

          <View style={styles.modalButtons}>
            <Pressable style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.confirmButton} onPress={handleSave}>
              <Text style={styles.confirmButtonText}>Save</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function SubjectDetailScreen({ route, navigation }) {
  const { subjectId } = route.params;
  const { subjects, updateSubject, archiveSubject } = useSubjects();
  const subject = subjects.find(s => s.id === subjectId);

  const metrics = useMemo(() => (subject ? computeSubjectMetrics(subject) : null), [subject]);
  const labMetrics = useMemo(() => (subject ? computeLabMetrics(subject) : null), [subject]);
  const sim = useMemo(() => (subject ? simulateMissNextClass(subject) : null), [subject]);
  const labSim = useMemo(() => (subject ? simulateMissNextLab(subject) : null), [subject]);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('class');

  if (!subject || !metrics || !sim) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Subject not found.</Text>
      </View>
    );
  }

  const handleMarkClass = status => {
    const now = new Date().toISOString();
    const updated = {
      ...subject,
      sessions: [
        ...subject.sessions,
        {
          id: `${Date.now()}`,
          subjectId: subject.id,
          date: now,
          status,
          weight: 1,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };
    updateSubject(updated);
    showToast(`Class marked ${status}!`);
  };

  const handleMarkLab = status => {
    const now = new Date().toISOString();
    const updated = {
      ...subject,
      labSessions: [
        ...(subject.labSessions || []),
        {
          id: `lab-${Date.now()}`,
          subjectId: subject.id,
          date: now,
          status,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };
    updateSubject(updated);
    showToast(`Lab marked ${status}!`);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Subject',
      'Are you sure you want to delete this subject?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => {
          archiveSubject(subject.id);
          navigation.goBack();
        }},
      ]
    );
  };

  let statusColor = '#10b981';
  if (!metrics.isEligible) statusColor = '#ef4444';
  else if (metrics.canMissCount <= 1) statusColor = '#f59e0b';

  const classesRemaining = metrics.totalPlannedClasses - metrics.effectiveTotal;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>

      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>{subject.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.headerText}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{subject.name}</Text>
            {subject.hasLab && (
              <View style={styles.labBadge}>
                <Text style={styles.labBadgeText}>🔬 Lab</Text>
              </View>
            )}
          </View>
          <Text style={styles.subInfo}>{subject.creditHours || 3} credits • {metrics.totalPlannedClasses} classes</Text>
          <Pressable onPress={() => setEditModalVisible(true)}>
            <Text style={styles.editLink}>Edit details ✏️</Text>
          </Pressable>
        </View>
      </View>

      {subject.hasLab && (
        <View style={styles.tabBar}>
          <Pressable 
            style={[styles.tab, activeTab === 'class' && styles.tabActive]} 
            onPress={() => setActiveTab('class')}
          >
            <Text style={[styles.tabText, activeTab === 'class' && styles.tabTextActive]}>📚 Classes</Text>
          </Pressable>
          <Pressable 
            style={[styles.tab, activeTab === 'lab' && styles.tabActive]} 
            onPress={() => setActiveTab('lab')}
          >
            <Text style={[styles.tabText, activeTab === 'lab' && styles.tabTextActive]}>🔬 Lab</Text>
          </Pressable>
        </View>
      )}

      {activeTab === 'class' && (
        <>
          <View style={styles.ringCard}>
            <View style={[styles.percentCircle, { borderColor: statusColor + '40' }]}>
              <Text style={[styles.percentText, { color: statusColor }]}>{metrics.currentPercent.toFixed(0)}%</Text>
            </View>
            <Text style={styles.ringLabel}>Class Attendance</Text>
            <Text style={styles.statusLabel}>
              {metrics.isEligible ? '✅ Eligible for exams' : '❌ Below required attendance'}
            </Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>✓</Text>
              <Text style={styles.statValue}>{metrics.attendedWeight}</Text>
              <Text style={styles.statLabel}>Attended</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>✗</Text>
              <Text style={styles.statValue}>{metrics.effectiveTotal - metrics.attendedWeight}</Text>
              <Text style={styles.statLabel}>Missed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>🎯</Text>
              <Text style={[styles.statValue, { color: metrics.canMissCount > 0 ? '#10b981' : '#ef4444' }]}>{metrics.canMissCount}</Text>
              <Text style={styles.statLabel}>Can miss</Text>
            </View>
            {metrics.needToAttendCount > 0 && (
              <View style={styles.statCard}>
                <Text style={styles.statEmoji}>⚠️</Text>
                <Text style={[styles.statValue, { color: '#ef4444' }]}>{metrics.needToAttendCount}</Text>
                <Text style={styles.statLabel}>Must attend</Text>
              </View>
            )}
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>📅</Text>
              <Text style={styles.statValue}>{classesRemaining}</Text>
              <Text style={styles.statLabel}>Remaining</Text>
            </View>
          </View>

          <View style={styles.simCard}>
            <Text style={styles.simTitle}>🔮 What if you miss next class?</Text>
            <Text style={styles.simText}>
              Attendance would be <Text style={{ fontWeight: '700', color: sim.isSimEligible ? '#10b981' : '#ef4444' }}>{sim.simPercent.toFixed(1)}%</Text>
            </Text>
            <Text style={styles.simText}>
              {sim.isSimEligible ? '✅ Still eligible' : `❌ Would need ${sim.simNeedToAttendCount} more classes`}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Mark Class Attendance</Text>
          <View style={styles.markButtonsRow}>
            <Pressable style={[styles.markButton, styles.presentBtn]} onPress={() => handleMarkClass('present')}>
              <Text style={styles.markEmoji}>✓</Text>
              <Text style={styles.markText}>Present</Text>
            </Pressable>
            <Pressable style={[styles.markButton, styles.absentBtn]} onPress={() => handleMarkClass('absent')}>
              <Text style={styles.markEmoji}>✗</Text>
              <Text style={styles.markText}>Absent</Text>
            </Pressable>
            <Pressable style={[styles.markButton, styles.cancelledBtn]} onPress={() => handleMarkClass('cancelled')}>
              <Text style={styles.markEmoji}>−</Text>
              <Text style={styles.markText}>Cancelled</Text>
            </Pressable>
          </View>
        </>
      )}

      {activeTab === 'lab' && subject.hasLab && labMetrics && (
        <>
          <View style={styles.ringCard}>
            <View style={[styles.percentCircle, { borderColor: labMetrics.isLabEligible ? '#10b98140' : '#ef444440' }]}>
              <Text style={[styles.percentText, { color: labMetrics.isLabEligible ? '#10b981' : '#ef4444' }]}>
                {labMetrics.labAttended}/{labMetrics.labTotal}
              </Text>
            </View>
            <Text style={styles.ringLabel}>Lab Attendance</Text>
            <Text style={styles.statusLabel}>
              {labMetrics.isLabEligible ? '✅ Lab eligible' : '❌ Exceeded lab miss limit'}
            </Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>✓</Text>
              <Text style={styles.statValue}>{labMetrics.labAttended}</Text>
              <Text style={styles.statLabel}>Attended</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>✗</Text>
              <Text style={styles.statValue}>{labMetrics.labMissed}</Text>
              <Text style={styles.statLabel}>Missed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>🎯</Text>
              <Text style={[styles.statValue, { color: labMetrics.labMissesRemaining > 0 ? '#10b981' : '#ef4444' }]}>
                {labMetrics.labMissesRemaining}
              </Text>
              <Text style={styles.statLabel}>Can miss</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>📅</Text>
              <Text style={styles.statValue}>{labMetrics.labRemaining}</Text>
              <Text style={styles.statLabel}>Remaining</Text>
            </View>
          </View>

          {labSim && (
            <View style={[styles.simCard, !labSim.isLabSimEligible && { backgroundColor: '#fee2e2' }]}>
              <Text style={[styles.simTitle, !labSim.isLabSimEligible && { color: '#b91c1c' }]}>🔮 What if you miss next lab?</Text>
              <Text style={[styles.simText, !labSim.isLabSimEligible && { color: '#991b1b' }]}>
                Lab misses would be <Text style={{ fontWeight: '700' }}>{labSim.labSimMissed} of {subject.maxLabMisses} allowed</Text>
              </Text>
              <Text style={[styles.simText, !labSim.isLabSimEligible && { color: '#991b1b' }]}>
                {labSim.isLabSimEligible 
                  ? `✅ Still eligible (${labSim.labSimMissesRemaining} more misses allowed)` 
                  : '❌ Would exceed miss limit!'}
              </Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Mark Lab Attendance</Text>
          <View style={styles.markButtonsRow}>
            <Pressable style={[styles.markButton, styles.presentBtn]} onPress={() => handleMarkLab('present')}>
              <Text style={styles.markEmoji}>✓</Text>
              <Text style={styles.markText}>Present</Text>
            </Pressable>
            <Pressable style={[styles.markButton, styles.absentBtn]} onPress={() => handleMarkLab('absent')}>
              <Text style={styles.markEmoji}>✗</Text>
              <Text style={styles.markText}>Absent</Text>
            </Pressable>
            <Pressable style={[styles.markButton, styles.cancelledBtn]} onPress={() => handleMarkLab('cancelled')}>
              <Text style={styles.markEmoji}>−</Text>
              <Text style={styles.markText}>Cancelled</Text>
            </Pressable>
          </View>

          <View style={styles.labInfoBox}>
            <Text style={styles.labInfoTitle}>ℹ️ About Labs</Text>
            <Text style={styles.labInfoText}>• Labs have 13 sessions (no lab in week 1)</Text>
            <Text style={styles.labInfoText}>• You can miss up to {subject.maxLabMisses} labs</Text>
            <Text style={styles.labInfoText}>• Lab credits: {subject.labCredits}</Text>
          </View>
        </>
      )}

      <Pressable style={styles.historyButton} onPress={() => navigation.navigate('History', { subjectId })}>
        <Text style={styles.historyText}>📋 View Full History</Text>
      </Pressable>

      <Pressable style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteText}>🗑️ Delete Subject</Text>
      </Pressable>

      <EditModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        subject={subject}
        onSave={updateSubject}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 50,
    paddingBottom: 40,
  },
  backButton: {
    marginBottom: 16,
  },
  backText: {
    color: '#6366f1',
    fontSize: 16,
    fontWeight: '500',
  },
  errorText: {
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  iconText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    color: '#1e293b',
    fontSize: 22,
    fontWeight: '700',
  },
  labBadge: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  labBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7c3aed',
  },
  subInfo: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  editLink: {
    color: '#6366f1',
    fontSize: 14,
    marginTop: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#6366f1',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#fff',
  },
  ringCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  percentCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 8,
  },
  percentText: {
    fontSize: 28,
    fontWeight: '700',
  },
  ringLabel: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 12,
  },
  statusLabel: {
    color: '#1e293b',
    fontSize: 15,
    fontWeight: '500',
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    minWidth: '30%',
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statEmoji: {
    fontSize: 20,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  simCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  simTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 8,
  },
  simText: {
    color: '#78350f',
    fontSize: 14,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  markButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  markButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  markEmoji: {
    fontSize: 22,
    color: '#fff',
    marginBottom: 4,
  },
  markText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  presentBtn: {
    backgroundColor: '#10b981',
  },
  absentBtn: {
    backgroundColor: '#ef4444',
  },
  cancelledBtn: {
    backgroundColor: '#94a3b8',
  },
  labInfoBox: {
    backgroundColor: '#f0f9ff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  labInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369a1',
    marginBottom: 8,
  },
  labInfoText: {
    fontSize: 13,
    color: '#0c4a6e',
    marginBottom: 4,
  },
  historyButton: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  historyText: {
    color: '#6366f1',
    fontWeight: '600',
    fontSize: 15,
  },
  deleteButton: {
    padding: 16,
    alignItems: 'center',
  },
  deleteText: {
    color: '#ef4444',
    fontWeight: '500',
    fontSize: 14,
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
});
