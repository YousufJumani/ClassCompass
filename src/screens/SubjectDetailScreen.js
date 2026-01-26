import React, { useMemo, useState, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, ToastAndroid, Platform, Modal, TextInput, ScrollView, Switch, TouchableOpacity, Animated } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';
import { computeSubjectMetrics, computeLabMetrics, simulateMissNextClass, simulateMissNextLab } from '../logic/attendanceLogic';
import CustomDialog from '../components/CustomDialog';

function showToast(message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  }
}

// Get color based on percentage - using darker, richer variants
const getColor = (pct, isDark) => {
  if (pct >= 75) return { 
    main: isDark ? '#4ade80' : '#16a34a', // darker emerald
    bg: isDark ? '#14532d' : '#bbf7d0', 
    text: isDark ? '#86efac' : '#15803d',
    glow: '#22c55e'
  };
  if (pct >= 65) return { 
    main: isDark ? '#fbbf24' : '#d97706', // darker amber
    bg: isDark ? '#78350f' : '#fde68a', 
    text: isDark ? '#fcd34d' : '#b45309',
    glow: '#f59e0b'
  };
  return { 
    main: isDark ? '#f87171' : '#dc2626', // darker red
    bg: isDark ? '#7f1d1d' : '#fecaca', 
    text: isDark ? '#fca5a5' : '#b91c1c',
    glow: '#ef4444'
  };
};

function EditModal({ visible, onClose, subject, onSave, theme, isDark }) {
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
      <View style={[styles.modalOverlay, { backgroundColor: theme.mode === 'dark' ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.5)' }]}>
        <ScrollView style={[styles.modalScroll, { backgroundColor: theme.card }]} contentContainerStyle={styles.modalContent}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Subject</Text>
          
          <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Subject Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
            placeholder="Subject name"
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
            <Text style={[styles.infoText, { color: theme.primary }]}>📅 Total: {totalClasses} classes ({creditHours || 3} × 14 weeks)</Text>
          </View>

          <View style={[styles.switchRow, { borderTopColor: theme.border }]}>
            <View>
              <Text style={[styles.switchLabel, { color: theme.text }]}>Has Lab?</Text>
              <Text style={[styles.switchSubtext, { color: theme.textMuted }]}>13 sessions total</Text>
            </View>
            <Switch
              value={hasLab}
              onValueChange={setHasLab}
              trackColor={{ false: theme.bgSecondary, true: theme.primaryLight }}
              thumbColor={hasLab ? theme.primary : theme.textMuted}
            />
          </View>

          {hasLab && (
            <View style={[styles.labEditSection, { backgroundColor: isDark ? '#134e4a' : '#ccfbf1' }]}>
              <View style={styles.row}>
                <View style={styles.halfInput}>
                  <Text style={[styles.inputLabel, { color: isDark ? '#5eead4' : '#0f766e' }]}>Lab Credits</Text>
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
                  <Text style={[styles.inputLabel, { color: isDark ? '#5eead4' : '#0f766e' }]}>Max Misses</Text>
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
            <Pressable style={[styles.cancelButton, { backgroundColor: theme.bgSecondary }]} onPress={onClose}>
              <Text style={[styles.cancelButtonText, { color: theme.textSecondary }]}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.confirmButton, { backgroundColor: theme.primary }]} onPress={handleSave}>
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
  const { theme, isDark, toggleTheme } = useTheme();
  const subject = subjects.find(s => s.id === subjectId);

  const metrics = useMemo(() => (subject ? computeSubjectMetrics(subject) : null), [subject]);
  const labMetrics = useMemo(() => (subject ? computeLabMetrics(subject) : null), [subject]);
  
  // Track last action for undo
  const [lastAction, setLastAction] = useState(null);
  const undoTimeout = useRef(null);
  const sim = useMemo(() => (subject ? simulateMissNextClass(subject) : null), [subject]);
  const labSim = useMemo(() => (subject ? simulateMissNextLab(subject) : null), [subject]);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('class');
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [showLowerLimit, setShowLowerLimit] = useState(false);
  
  // Secret dark mode - triple tap counter
  const tapCount = useRef(0);
  const tapTimeout = useRef(null);

  const handleSecretTap = () => {
    tapCount.current += 1;
    if (tapTimeout.current) clearTimeout(tapTimeout.current);
    
    if (tapCount.current >= 3) {
      toggleTheme();
      showToast(isDark ? '☀️ Light mode' : '🌙 Dark mode');
      tapCount.current = 0;
    } else {
      tapTimeout.current = setTimeout(() => {
        tapCount.current = 0;
      }, 500);
    }
  };

  if (!subject || !metrics || !sim) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>Subject not found.</Text>
      </View>
    );
  }

  const { currentPercent, attendedWeight, effectiveTotal, totalPlannedClasses, classesRemaining } = metrics;
  const colors = getColor(currentPercent, isDark);

  // Calculate can miss for both limits
  const calcCanMiss = (threshold) => {
    if (totalPlannedClasses <= 0) return 0;
    const maxMisses = attendedWeight + classesRemaining - (threshold * totalPlannedClasses);
    return Math.max(0, Math.floor(maxMisses));
  };
  
  const calcNeedToAttend = (threshold) => {
    if (currentPercent >= threshold * 100) return 0;
    const needed = Math.ceil(threshold * totalPlannedClasses - attendedWeight);
    return Math.max(0, needed);
  };

  const canMiss75 = calcCanMiss(0.75);
  const canMiss65 = calcCanMiss(0.65);
  const needToAttend75 = calcNeedToAttend(0.75);
  const needToAttend65 = calcNeedToAttend(0.65);
  const activeLimit = showLowerLimit ? 65 : 75;
  const activeCanMiss = showLowerLimit ? canMiss65 : canMiss75;
  const activeNeedToAttend = showLowerLimit ? needToAttend65 : needToAttend75;

  // Clear undo after timeout
  const startUndoTimer = () => {
    if (undoTimeout.current) clearTimeout(undoTimeout.current);
    undoTimeout.current = setTimeout(() => setLastAction(null), 8000); // 8 second undo window
  };

  const handleMarkClass = status => {
    const now = new Date().toISOString();
    const newSessionId = `${Date.now()}`;
    const newSession = { id: newSessionId, subjectId: subject.id, date: now, status, weight: 1, createdAt: now, updatedAt: now };
    
    updateSubject({
      ...subject,
      sessions: [...subject.sessions, newSession],
    });
    
    setLastAction({ type: 'class', sessionId: newSessionId, status });
    startUndoTimer();
    showToast(status === 'present' ? '✓ Marked Present' : status === 'absent' ? '✗ Marked Absent' : '− Cancelled');
  };

  const handleMarkLab = status => {
    const now = new Date().toISOString();
    const newSessionId = `lab-${Date.now()}`;
    const newSession = { id: newSessionId, subjectId: subject.id, date: now, status, createdAt: now, updatedAt: now };
    
    updateSubject({
      ...subject,
      labSessions: [...(subject.labSessions || []), newSession],
    });
    
    setLastAction({ type: 'lab', sessionId: newSessionId, status });
    startUndoTimer();
    showToast(status === 'present' ? '✓ Lab Present' : status === 'absent' ? '✗ Lab Absent' : '− Lab Cancelled');
  };

  const handleUndo = () => {
    if (!lastAction) return;
    
    if (lastAction.type === 'class') {
      updateSubject({
        ...subject,
        sessions: subject.sessions.filter(s => s.id !== lastAction.sessionId),
      });
    } else if (lastAction.type === 'lab') {
      updateSubject({
        ...subject,
        labSessions: (subject.labSessions || []).filter(s => s.id !== lastAction.sessionId),
      });
    }
    
    if (undoTimeout.current) clearTimeout(undoTimeout.current);
    setLastAction(null);
    showToast('↩️ Undone');
  };

  const confirmDelete = () => {
    archiveSubject(subject.id);
    navigation.goBack();
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.bg }]} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={[styles.backText, { color: theme.primary }]}>←</Text>
        </Pressable>
        <Pressable onPress={() => setEditModalVisible(true)}>
          <Text style={[styles.editBtn, { color: theme.primary }]}>Edit</Text>
        </Pressable>
      </View>

      {/* Subject Info - Triple tap for dark mode */}
      <Pressable style={styles.subjectHeader} onPress={handleSecretTap}>
        <View style={[styles.avatar, { backgroundColor: colors.main }]}>
          <Text style={styles.avatarText}>{subject.name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={[styles.subjectName, { color: theme.text }]}>{subject.name}</Text>
        <Text style={[styles.subjectMeta, { color: theme.textMuted }]}>
          {subject.creditHours || 3} Credits {subject.hasLab ? '• Has Lab' : ''}
        </Text>
      </Pressable>

      {/* Tab Bar for Lab */}
      {subject.hasLab && (
        <View style={[styles.tabBar, { backgroundColor: theme.card }]}>
          <Pressable 
            style={[styles.tab, activeTab === 'class' && { backgroundColor: theme.primary }]} 
            onPress={() => setActiveTab('class')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'class' ? '#fff' : theme.textSecondary }]}>Classes</Text>
          </Pressable>
          <Pressable 
            style={[styles.tab, activeTab === 'lab' && { backgroundColor: isDark ? '#0d9488' : '#0f766e' }]} 
            onPress={() => setActiveTab('lab')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'lab' ? '#fff' : theme.textSecondary }]}>Lab</Text>
          </Pressable>
        </View>
      )}

      {/* CLASS TAB */}
      {activeTab === 'class' && (
        <>
          {/* Main Stats Card */}
          <View style={[
            styles.mainCard, 
            { backgroundColor: theme.card },
            !isDark && {
              shadowColor: colors.glow,
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.35,
              shadowRadius: 20,
              elevation: 12,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.9)',
            }
          ]}>
            {/* Big Percentage */}
            <View style={styles.pctRow}>
              <Text style={[styles.bigPct, { color: colors.main }]}>{currentPercent.toFixed(0)}</Text>
              <Text style={[styles.bigPctSymbol, { color: colors.main }]}>%</Text>
              <View style={[styles.statusPill, { backgroundColor: colors.bg }]}>
                <Text style={[styles.statusPillText, { color: colors.text }]}>
                  {currentPercent >= 75 ? 'Safe' : currentPercent >= 65 ? 'Warning' : 'Critical'}
                </Text>
              </View>
            </View>

            {/* Progress Bar with markers */}
            <View style={styles.progressContainer}>
              <View style={[styles.progressTrack, { backgroundColor: theme.bgSecondary }]}>
                <View style={[styles.progressFill, { width: `${Math.min(currentPercent, 100)}%`, backgroundColor: colors.main }]} />
                <View style={[styles.marker, { left: '65%', backgroundColor: theme.textMuted }]} />
                <View style={[styles.marker, styles.markerStrong, { left: '75%', backgroundColor: theme.textSecondary }]} />
              </View>
              <View style={styles.progressLabels}>
                <Text style={[styles.progressLabel, { color: theme.textMuted }]}>0%</Text>
                <Text style={[styles.progressLabel, { color: theme.textMuted }]}>65%</Text>
                <Text style={[styles.progressLabel, { color: theme.textMuted }]}>75%</Text>
                <Text style={[styles.progressLabel, { color: theme.textMuted }]}>100%</Text>
              </View>
            </View>

            {/* Attendance counts */}
            <View style={styles.countsRow}>
              <View style={styles.countItem}>
                <Text style={[styles.countValue, { color: theme.success }]}>{Math.round(attendedWeight)}</Text>
                <Text style={[styles.countLabel, { color: theme.textMuted }]}>Attended</Text>
              </View>
              <View style={[styles.countDivider, { backgroundColor: theme.border }]} />
              <View style={styles.countItem}>
                <Text style={[styles.countValue, { color: theme.danger }]}>{Math.round(effectiveTotal - attendedWeight)}</Text>
                <Text style={[styles.countLabel, { color: theme.textMuted }]}>Missed</Text>
              </View>
              <View style={[styles.countDivider, { backgroundColor: theme.border }]} />
              <View style={styles.countItem}>
                <Text style={[styles.countValue, { color: theme.textSecondary }]}>{classesRemaining}</Text>
                <Text style={[styles.countLabel, { color: theme.textMuted }]}>Left</Text>
              </View>
            </View>
          </View>

          {/* Limit Toggle Card */}
          <View style={[
            styles.limitCard, 
            { backgroundColor: theme.card },
            !isDark && {
              shadowColor: '#6366f1',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2,
              shadowRadius: 16,
              elevation: 8,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.9)',
            }
          ]}>
            <Text style={[styles.limitTitle, { color: theme.text }]}>Target Limit</Text>
            
            <View style={[styles.toggleRow, { backgroundColor: theme.bgSecondary }]}>
              <Pressable 
                style={[styles.toggleBtn, !showLowerLimit && styles.toggleBtnActive, { backgroundColor: !showLowerLimit ? '#22c55e' : 'transparent' }]}
                onPress={() => setShowLowerLimit(false)}
              >
                <Text style={[styles.toggleBtnText, { color: !showLowerLimit ? '#fff' : theme.textMuted }]}>75%</Text>
                <Text style={[styles.toggleBtnSub, { color: !showLowerLimit ? 'rgba(255,255,255,0.8)' : theme.textMuted }]}>Standard</Text>
              </Pressable>
              <Pressable 
                style={[styles.toggleBtn, showLowerLimit && styles.toggleBtnActive, { backgroundColor: showLowerLimit ? '#f59e0b' : 'transparent' }]}
                onPress={() => setShowLowerLimit(true)}
              >
                <Text style={[styles.toggleBtnText, { color: showLowerLimit ? '#fff' : theme.textMuted }]}>65%</Text>
                <Text style={[styles.toggleBtnSub, { color: showLowerLimit ? 'rgba(255,255,255,0.8)' : theme.textMuted }]}>Minimum</Text>
              </Pressable>
            </View>

            <View style={styles.limitStats}>
              {activeCanMiss > 0 ? (
                <View style={[
                  styles.limitStatBox, 
                  { backgroundColor: showLowerLimit ? '#fde68a' : '#bbf7d0' },
                  !isDark && styles.limitStatBoxGlossy
                ]}>
                  <Text style={[styles.limitStatValue, { color: showLowerLimit ? '#b45309' : '#15803d' }]}>{activeCanMiss}</Text>
                  <Text style={[styles.limitStatLabel, { color: showLowerLimit ? '#92400e' : '#166534' }]}>Classes you can skip</Text>
                </View>
              ) : activeNeedToAttend > 0 ? (
                <View style={[
                  styles.limitStatBox, 
                  { backgroundColor: '#fecaca' },
                  !isDark && styles.limitStatBoxGlossy
                ]}>
                  <Text style={[styles.limitStatValue, { color: '#b91c1c' }]}>{activeNeedToAttend}</Text>
                  <Text style={[styles.limitStatLabel, { color: '#991b1b' }]}>Classes you MUST attend</Text>
                </View>
              ) : (
                <View style={[styles.limitStatBox, { backgroundColor: theme.bgSecondary }]}>
                  <Text style={[styles.limitStatValue, { color: theme.textSecondary }]}>0</Text>
                  <Text style={[styles.limitStatLabel, { color: theme.textMuted }]}>No buffer remaining</Text>
                </View>
              )}
            </View>

            {/* Comparison */}
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonItem}>
                <Text style={[styles.comparisonLabel, { color: theme.textMuted }]}>For 75%</Text>
                <Text style={[styles.comparisonValue, { color: canMiss75 > 0 ? '#15803d' : '#b91c1c', fontWeight: '700' }]}>
                  {canMiss75 > 0 ? `${canMiss75} to skip` : `${needToAttend75} needed`}
                </Text>
              </View>
              <View style={styles.comparisonItem}>
                <Text style={[styles.comparisonLabel, { color: theme.textMuted }]}>For 65%</Text>
                <Text style={[styles.comparisonValue, { color: canMiss65 > 0 ? '#b45309' : '#b91c1c', fontWeight: '700' }]}>
                  {canMiss65 > 0 ? `${canMiss65} to skip` : `${needToAttend65} needed`}
                </Text>
              </View>
            </View>
          </View>

          {/* What-If Card */}
          <View style={[
            styles.simCard, 
            { backgroundColor: sim.isSimEligible ? (isDark ? '#14532d' : '#bbf7d0') : (isDark ? '#7f1d1d' : '#fecaca') },
            !isDark && {
              shadowColor: sim.isSimEligible ? '#22c55e' : '#ef4444',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 16,
              elevation: 10,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.5)',
            }
          ]}>
            <Text style={[styles.simTitle, { color: sim.isSimEligible ? (isDark ? '#86efac' : '#166534') : (isDark ? '#fca5a5' : '#991b1b') }]}>
              🔮 If you miss next class
            </Text>
            <Text style={[styles.simPct, { color: sim.isSimEligible ? (isDark ? '#4ade80' : '#15803d') : (isDark ? '#f87171' : '#b91c1c') }]}>
              {sim.simPercent.toFixed(1)}%
            </Text>
            <Text style={[styles.simStatus, { color: sim.isSimEligible ? (isDark ? '#86efac' : '#166534') : (isDark ? '#fca5a5' : '#991b1b') }]}>
              {sim.isSimEligible ? '✓ Still above 75%' : `✗ Need ${sim.simNeedToAttendCount} more`}
            </Text>
          </View>

          {/* Mark Attendance */}
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Mark Attendance</Text>
          <View style={styles.markRow}>
            <Pressable style={[styles.markBtn, { backgroundColor: isDark ? theme.success : '#16a34a' }, !isDark && styles.markBtnGlossy]} onPress={() => handleMarkClass('present')}>
              <Text style={styles.markBtnIcon}>✓</Text>
              <Text style={styles.markBtnText}>Present</Text>
            </Pressable>
            <Pressable style={[styles.markBtn, { backgroundColor: isDark ? theme.danger : '#dc2626' }, !isDark && styles.markBtnGlossy]} onPress={() => handleMarkClass('absent')}>
              <Text style={styles.markBtnIcon}>✗</Text>
              <Text style={styles.markBtnText}>Absent</Text>
            </Pressable>
            <Pressable style={[styles.markBtn, { backgroundColor: theme.textMuted }]} onPress={() => handleMarkClass('cancelled')}>
              <Text style={styles.markBtnIcon}>−</Text>
              <Text style={styles.markBtnText}>Cancel</Text>
            </Pressable>
          </View>
          
          {/* Undo Button - subtle, only shows after marking */}
          {lastAction && lastAction.type === 'class' && (
            <Pressable style={[styles.undoBtn, { borderColor: theme.border }]} onPress={handleUndo}>
              <Text style={[styles.undoBtnText, { color: theme.textMuted }]}>↩ Undo {lastAction.status}</Text>
            </Pressable>
          )}
        </>
      )}

      {/* LAB TAB */}
      {activeTab === 'lab' && subject.hasLab && labMetrics && (
        <>
          <View style={[
            styles.mainCard, 
            { backgroundColor: theme.card },
            !isDark && {
              shadowColor: labMetrics.isLabEligible ? '#22c55e' : '#ef4444',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.3,
              shadowRadius: 20,
              elevation: 12,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.9)',
            }
          ]}>
            <View style={styles.labHeader}>
              <Text style={[styles.labPct, { color: labMetrics.isLabEligible ? (isDark ? theme.success : '#15803d') : (isDark ? theme.danger : '#b91c1c') }]}>
                {labMetrics.labAttended}/{labMetrics.labTotal}
              </Text>
              <View style={[styles.statusPill, { backgroundColor: labMetrics.isLabEligible ? theme.successBg : theme.dangerBg }]}>
                <Text style={[styles.statusPillText, { color: labMetrics.isLabEligible ? theme.success : theme.danger }]}>
                  {labMetrics.isLabEligible ? 'Eligible' : 'At Risk'}
                </Text>
              </View>
            </View>

            <View style={styles.countsRow}>
              <View style={styles.countItem}>
                <Text style={[styles.countValue, { color: theme.success }]}>{labMetrics.labAttended}</Text>
                <Text style={[styles.countLabel, { color: theme.textMuted }]}>Attended</Text>
              </View>
              <View style={[styles.countDivider, { backgroundColor: theme.border }]} />
              <View style={styles.countItem}>
                <Text style={[styles.countValue, { color: theme.danger }]}>{labMetrics.labMissed}</Text>
                <Text style={[styles.countLabel, { color: theme.textMuted }]}>Missed</Text>
              </View>
              <View style={[styles.countDivider, { backgroundColor: theme.border }]} />
              <View style={styles.countItem}>
                <Text style={[styles.countValue, { color: labMetrics.labMissesRemaining > 0 ? (isDark ? '#5eead4' : '#0f766e') : theme.danger }]}>
                  {labMetrics.labMissesRemaining}
                </Text>
                <Text style={[styles.countLabel, { color: theme.textMuted }]}>You Can Skip</Text>
              </View>
            </View>
          </View>

          {labSim && (
            <View style={[
              styles.simCard, 
              { backgroundColor: labSim.isLabSimEligible ? (isDark ? '#14532d' : '#bbf7d0') : (isDark ? '#7f1d1d' : '#fecaca') },
              !isDark && {
                shadowColor: labSim.isLabSimEligible ? '#22c55e' : '#ef4444',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 10,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.5)',
              }
            ]}>
              <Text style={[styles.simTitle, { color: labSim.isLabSimEligible ? (isDark ? '#86efac' : '#166534') : (isDark ? '#fca5a5' : '#991b1b') }]}>
                🧪 What if you skip next lab?
              </Text>
              <Text style={[styles.simPct, { color: labSim.isLabSimEligible ? (isDark ? '#4ade80' : '#15803d') : (isDark ? '#f87171' : '#b91c1c') }]}>
                {labSim.labSimMissed} / {subject.maxLabMisses} missed
              </Text>
              <Text style={[styles.simStatus, { color: labSim.isLabSimEligible ? (isDark ? '#86efac' : '#166534') : (isDark ? '#fca5a5' : '#991b1b') }]}>
                {labSim.isLabSimEligible ? `✓ You still have ${labSim.labSimMissesRemaining} left to spare` : `✗ You would be over the limit!`}
              </Text>
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: theme.text }]}>Mark Lab</Text>
          <View style={styles.markRow}>
            <Pressable style={[styles.markBtn, { backgroundColor: isDark ? theme.success : '#16a34a' }, !isDark && styles.markBtnGlossy]} onPress={() => handleMarkLab('present')}>
              <Text style={styles.markBtnIcon}>✓</Text>
              <Text style={styles.markBtnText}>Present</Text>
            </Pressable>
            <Pressable style={[styles.markBtn, { backgroundColor: isDark ? theme.danger : '#dc2626' }, !isDark && styles.markBtnGlossy]} onPress={() => handleMarkLab('absent')}>
              <Text style={styles.markBtnIcon}>✗</Text>
              <Text style={styles.markBtnText}>Absent</Text>
            </Pressable>
            <Pressable style={[styles.markBtn, { backgroundColor: theme.textMuted }]} onPress={() => handleMarkLab('cancelled')}>
              <Text style={styles.markBtnIcon}>−</Text>
              <Text style={styles.markBtnText}>Cancel</Text>
            </Pressable>
          </View>
          
          {/* Undo Button - subtle, only shows after marking lab */}
          {lastAction && lastAction.type === 'lab' && (
            <Pressable style={[styles.undoBtn, { borderColor: theme.border }]} onPress={handleUndo}>
              <Text style={[styles.undoBtnText, { color: theme.textMuted }]}>↩ Undo {lastAction.status}</Text>
            </Pressable>
          )}

          <View style={[styles.labInfoCard, { backgroundColor: isDark ? '#134e4a' : '#ccfbf1' }]}>
            <Text style={[styles.labInfoTitle, { color: isDark ? '#5eead4' : '#0f766e' }]}>📋 Lab Details</Text>
            <Text style={[styles.labInfoText, { color: isDark ? '#99f6e4' : '#115e59' }]}>• You'll have 13 lab sessions this semester</Text>
            <Text style={[styles.labInfoText, { color: isDark ? '#99f6e4' : '#115e59' }]}>• You can miss up to {subject.maxLabMisses} labs without issues</Text>
            <Text style={[styles.labInfoText, { color: isDark ? '#99f6e4' : '#115e59' }]}>• Worth {subject.labCredits} credit hour{subject.labCredits > 1 ? 's' : ''}</Text>
          </View>
        </>
      )}

      {/* Footer Actions */}
      <Pressable style={[styles.historyBtn, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => navigation.navigate('History', { subjectId })}>
        <Text style={[styles.historyBtnText, { color: theme.primary }]}>📋 View & Edit History</Text>
        <Text style={[styles.historyBtnHint, { color: theme.textMuted }]}>Tap to change past entries</Text>
      </Pressable>

      <Pressable style={styles.deleteBtn} onPress={() => setDeleteDialogVisible(true)}>
        <Text style={[styles.deleteBtnText, { color: theme.danger }]}>Delete Subject</Text>
      </Pressable>

      <EditModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        subject={subject}
        onSave={updateSubject}
        theme={theme}
        isDark={isDark}
      />

      <CustomDialog
        visible={deleteDialogVisible}
        title="Delete Subject"
        message={`Delete "${subject?.name}" and all its records?`}
        onCancel={() => setDeleteDialogVisible(false)}
        onConfirm={confirmDelete}
        cancelText="Cancel"
        confirmText="Delete"
        confirmColor="#ef4444"
        icon="🗑️"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 50,
    paddingBottom: 40,
  },
  errorText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 16,
  },
  
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backBtn: {
    padding: 4,
  },
  backText: {
    fontSize: 28,
    fontWeight: '300',
  },
  editBtn: {
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Subject Header
  subjectHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '700',
  },
  subjectName: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  subjectMeta: {
    fontSize: 14,
    marginTop: 4,
  },
  
  // Tab Bar
  tabBar: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Main Card
  mainCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  pctRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginBottom: 20,
  },
  bigPct: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -2,
    lineHeight: 52,
  },
  bigPctSymbol: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
    marginLeft: 1,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginLeft: 12,
    marginTop: 8,
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  
  // Progress
  progressContainer: {
    marginBottom: 24,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  marker: {
    position: 'absolute',
    top: -4,
    width: 2,
    height: 16,
    borderRadius: 1,
    marginLeft: -1,
  },
  markerStrong: {
    width: 3,
    height: 18,
    top: -5,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabel: {
    fontSize: 10,
  },
  
  // Counts Row
  countsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  countItem: {
    alignItems: 'center',
    flex: 1,
  },
  countValue: {
    fontSize: 22,
    fontWeight: '600',
  },
  countLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  countDivider: {
    width: 1,
    height: 40,
  },
  
  // Limit Card
  limitCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  limitTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  toggleBtnActive: {},
  toggleBtnText: {
    fontSize: 18,
    fontWeight: '700',
  },
  toggleBtnSub: {
    fontSize: 11,
    marginTop: 2,
  },
  limitStats: {
    marginBottom: 16,
  },
  limitStatBox: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  limitStatBoxGlossy: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  limitStatValue: {
    fontSize: 32,
    fontWeight: '700',
  },
  limitStatLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  comparisonItem: {
    alignItems: 'center',
  },
  comparisonLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  comparisonValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  
  // Sim Card
  simCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  simTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  simPct: {
    fontSize: 24,
    fontWeight: '700',
  },
  simStatus: {
    fontSize: 13,
    marginTop: 4,
  },
  
  // Section
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  
  // Mark Row
  markRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  markBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  markBtnIcon: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  markBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  markBtnGlossy: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  
  // Undo Button - subtle styling
  undoBtn: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: -12,
    marginBottom: 20,
    opacity: 0.7,
  },
  undoBtnText: {
    fontSize: 12,
    fontWeight: '500',
  },
  
  // Lab Header
  labHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 12,
  },
  labPct: {
    fontSize: 36,
    fontWeight: '700',
  },
  
  // Lab Info Card
  labInfoCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  labInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  labInfoText: {
    fontSize: 13,
    marginBottom: 4,
  },
  
  // Footer
  historyBtn: {
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 12,
  },
  historyBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  historyBtnHint: {
    fontSize: 11,
    marginTop: 2,
    opacity: 0.7,
  },
  deleteBtn: {
    padding: 16,
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalScroll: {
    maxHeight: '90%',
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
    marginBottom: 16,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  infoBox: {
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  infoText: {
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  switchSubtext: {
    fontSize: 11,
    marginTop: 2,
  },
  labEditSection: {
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
    alignItems: 'center',
  },
  cancelButtonText: {
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
