/**
 * Course Detail Screen
 * Enter marks and view grade survival analysis
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { 
  calculateCourseScore, 
  calculateGradeSurvival,
  classifyCourseRisk,
  formatGPA,
  getGradeColor,
  GRADE_SCALE,
} from '../logic/gradeLogic';
import CustomDialog from '../components/CustomDialog';

export default function CourseDetailScreen({ route, navigation }) {
  const { semesterId, courseId } = route.params;
  const { getCourse, updateCourseMarks, updateCourse } = useGrades();
  const { theme, isDark } = useTheme();
  
  const course = getCourse(semesterId, courseId);
  const [activeTab, setActiveTab] = useState('marks');
  
  // Dialog states
  const [savedDialog, setSavedDialog] = useState(false);
  const [editDialog, setEditDialog] = useState({ visible: false, name: '', courseCode: '' });
  
  // Local state for marks input
  const [marks, setMarks] = useState({
    midMarks: course?.midMarks?.toString() || '',
    quizMarks: course?.quizMarks?.toString() || '',
    assignmentMarks: course?.assignmentMarks?.toString() || '',
    finalMarks: course?.finalMarks?.toString() || '',
    presentationMarks: course?.presentationMarks?.toString() || '',
    projectMarks: course?.projectMarks?.toString() || '',
    labFinalMarks: course?.labFinalMarks?.toString() || '',
    labSubmissionMarks: course?.labSubmissionMarks?.toString() || '',
    labAssignmentMarks: course?.labAssignmentMarks?.toString() || '',
    labAttendanceMarks: course?.labAttendanceMarks?.toString() || '',
  });
  
  // Calculate score with current marks
  const currentScore = useMemo(() => {
    if (!course) return null;
    
    // Create course object with entered marks AND entered flags
    // The calculation function uses *Entered flags to determine what counts
    const courseWithMarks = {
      ...course,
      // Theory marks
      midMarks: marks.midMarks ? parseFloat(marks.midMarks) : 0,
      midEntered: marks.midMarks !== '' && marks.midMarks !== null,
      quizMarks: marks.quizMarks ? parseFloat(marks.quizMarks) : 0,
      quizEntered: marks.quizMarks !== '' && marks.quizMarks !== null,
      assignmentMarks: marks.assignmentMarks ? parseFloat(marks.assignmentMarks) : 0,
      assignmentEntered: marks.assignmentMarks !== '' && marks.assignmentMarks !== null,
      finalMarks: marks.finalMarks ? parseFloat(marks.finalMarks) : 0,
      finalEntered: marks.finalMarks !== '' && marks.finalMarks !== null,
      presentationMarks: marks.presentationMarks ? parseFloat(marks.presentationMarks) : 0,
      presentationEntered: marks.presentationMarks !== '' && marks.presentationMarks !== null,
      projectMarks: marks.projectMarks ? parseFloat(marks.projectMarks) : 0,
      projectEntered: marks.projectMarks !== '' && marks.projectMarks !== null,
      // Lab marks
      labFinalMarks: marks.labFinalMarks ? parseFloat(marks.labFinalMarks) : 0,
      labFinalEntered: marks.labFinalMarks !== '' && marks.labFinalMarks !== null,
      labSubmissionMarks: marks.labSubmissionMarks ? parseFloat(marks.labSubmissionMarks) : 0,
      labSubmissionEntered: marks.labSubmissionMarks !== '' && marks.labSubmissionMarks !== null,
      labAssignmentMarks: marks.labAssignmentMarks ? parseFloat(marks.labAssignmentMarks) : 0,
      labAssignmentEntered: marks.labAssignmentMarks !== '' && marks.labAssignmentMarks !== null,
      labAttendanceMarks: marks.labAttendanceMarks ? parseFloat(marks.labAttendanceMarks) : 0,
      labAttendanceEntered: marks.labAttendanceMarks !== '' && marks.labAttendanceMarks !== null,
    };
    
    return calculateCourseScore(courseWithMarks);
  }, [course, marks]);
  
  // Calculate survival info
  const survival = useMemo(() => {
    if (!course) return null;
    
    const courseWithMarks = {
      ...course,
      // Theory
      midMarks: marks.midMarks ? parseFloat(marks.midMarks) : 0,
      midEntered: marks.midMarks !== '' && marks.midMarks !== null,
      quizMarks: marks.quizMarks ? parseFloat(marks.quizMarks) : 0,
      quizEntered: marks.quizMarks !== '' && marks.quizMarks !== null,
      assignmentMarks: marks.assignmentMarks ? parseFloat(marks.assignmentMarks) : 0,
      assignmentEntered: marks.assignmentMarks !== '' && marks.assignmentMarks !== null,
      finalMarks: marks.finalMarks ? parseFloat(marks.finalMarks) : null,
      finalEntered: marks.finalMarks !== '' && marks.finalMarks !== null,
      presentationMarks: marks.presentationMarks ? parseFloat(marks.presentationMarks) : 0,
      presentationEntered: marks.presentationMarks !== '' && marks.presentationMarks !== null,
      projectMarks: marks.projectMarks ? parseFloat(marks.projectMarks) : 0,
      projectEntered: marks.projectMarks !== '' && marks.projectMarks !== null,
      // Lab
      labFinalMarks: marks.labFinalMarks ? parseFloat(marks.labFinalMarks) : null,
      labFinalEntered: marks.labFinalMarks !== '' && marks.labFinalMarks !== null,
      labSubmissionMarks: marks.labSubmissionMarks ? parseFloat(marks.labSubmissionMarks) : 0,
      labSubmissionEntered: marks.labSubmissionMarks !== '' && marks.labSubmissionMarks !== null,
      labAssignmentMarks: marks.labAssignmentMarks ? parseFloat(marks.labAssignmentMarks) : 0,
      labAssignmentEntered: marks.labAssignmentMarks !== '' && marks.labAssignmentMarks !== null,
      labAttendanceMarks: marks.labAttendanceMarks ? parseFloat(marks.labAttendanceMarks) : 0,
      labAttendanceEntered: marks.labAttendanceMarks !== '' && marks.labAttendanceMarks !== null,
    };
    
    return calculateGradeSurvival(courseWithMarks);
  }, [course, marks]);
  
  // Risk classification
  const risk = useMemo(() => {
    if (!course) return null;
    return classifyCourseRisk({
      ...course,
      midMarks: marks.midMarks ? parseFloat(marks.midMarks) : 0,
      midEntered: marks.midMarks !== '' && marks.midMarks !== null,
      quizMarks: marks.quizMarks ? parseFloat(marks.quizMarks) : 0,
      quizEntered: marks.quizMarks !== '' && marks.quizMarks !== null,
      assignmentMarks: marks.assignmentMarks ? parseFloat(marks.assignmentMarks) : 0,
      assignmentEntered: marks.assignmentMarks !== '' && marks.assignmentMarks !== null,
      finalMarks: marks.finalMarks ? parseFloat(marks.finalMarks) : null,
      finalEntered: marks.finalMarks !== '' && marks.finalMarks !== null,
      presentationMarks: marks.presentationMarks ? parseFloat(marks.presentationMarks) : 0,
      presentationEntered: marks.presentationMarks !== '' && marks.presentationMarks !== null,
      projectMarks: marks.projectMarks ? parseFloat(marks.projectMarks) : 0,
      projectEntered: marks.projectMarks !== '' && marks.projectMarks !== null,
    });
  }, [course, marks]);

  const handleSaveMarks = () => {
    const marksToSave = {};
    
    Object.keys(marks).forEach(key => {
      if (marks[key] !== '') {
        marksToSave[key] = parseFloat(marks[key]) || 0;
      }
    });
    
    updateCourseMarks(semesterId, courseId, marksToSave);
    setSavedDialog(true);
  };

  const handleMarkChange = (key, value) => {
    // Allow empty string or valid numbers
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setMarks(prev => ({ ...prev, [key]: value }));
    }
  };

  const openEditDialog = () => {
    setEditDialog({
      visible: true,
      name: course?.name || '',
      courseCode: course?.courseCode || '',
    });
  };

  const handleSaveEdit = () => {
    const trimmedName = editDialog.name.trim();
    if (!trimmedName) return;
    
    updateCourse(semesterId, courseId, {
      name: trimmedName,
      courseCode: editDialog.courseCode.trim(),
    });
    setEditDialog({ visible: false, name: '', courseCode: '' });
  };

  if (!course) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>Course not found</Text>
      </View>
    );
  }

  const theoryMarksComponents = [
    { key: 'midMarks', label: 'Mid Exam', total: course.midTotal },
    { key: 'quizMarks', label: 'Quizzes', total: course.quizTotal },
    { key: 'assignmentMarks', label: 'Assignments', total: course.assignmentTotal },
    { key: 'finalMarks', label: 'Final Exam', total: course.finalTotal },
  ];
  
  if (course.presentationTotal > 0) {
    theoryMarksComponents.push({ key: 'presentationMarks', label: 'Presentation', total: course.presentationTotal });
  }
  if (course.projectTotal > 0) {
    theoryMarksComponents.push({ key: 'projectMarks', label: 'Project', total: course.projectTotal });
  }
  
  const labMarksComponents = course.hasLab ? [
    { key: 'labFinalMarks', label: 'Lab Final', total: course.labFinalTotal },
    { key: 'labSubmissionMarks', label: 'Lab Submissions', total: course.labSubmissionTotal },
    { key: 'labAssignmentMarks', label: 'Lab Assignments', total: course.labAssignmentTotal },
    { key: 'labAttendanceMarks', label: 'Lab Attendance', total: course.labAttendanceTotal },
  ] : [];

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Course Header */}
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <View style={styles.headerTop}>
            <View style={{ flex: 1 }}>
              {course.courseCode && (
                <Text style={[styles.courseCode, { color: theme.textMuted }]}>{course.courseCode}</Text>
              )}
              <Text style={[styles.courseName, { color: theme.text }]}>{course.name}</Text>
              <Text style={[styles.courseMeta, { color: theme.textSecondary }]}>
                {course.creditHours} Credit Hours {course.hasLab && '• With Lab'}
              </Text>
            </View>
            <TouchableOpacity 
              style={[styles.editCourseBtn, { backgroundColor: theme.bgSecondary }]}
              onPress={openEditDialog}
            >
              <Text style={styles.editCourseBtnIcon}>✏️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Grade Overview */}
        <View style={[
          styles.gradeCard, 
          isDark 
            ? { backgroundColor: getGradeColor(currentScore?.grade || 'F') + '15' }
            : {
                backgroundColor: getGradeColor(currentScore?.grade || 'F'),
                shadowColor: getGradeColor(currentScore?.grade || 'F'),
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.4,
                shadowRadius: 16,
                elevation: 12,
              }
        ]}>
          <View style={styles.gradeMain}>
            <Text style={[styles.gradeText, { color: isDark ? getGradeColor(currentScore?.grade || 'F') : '#fff' }]}>
              {currentScore?.grade || 'F'}
            </Text>
            <View style={styles.gradeDetails}>
              <Text style={[styles.percentText, { color: isDark ? theme.text : '#fff', fontWeight: '800' }]}>{currentScore?.percentage?.toFixed(1) || 0}%</Text>
              <Text style={[styles.marksText, { color: isDark ? theme.textSecondary : 'rgba(255,255,255,0.9)' }]}>
                {currentScore?.totalObtained?.toFixed(1) || 0} / {currentScore?.totalMax || 0} marks
              </Text>
              {currentScore?.remainingMarks > 0 && (
                <Text style={[styles.remainingText, { color: isDark ? theme.textMuted : 'rgba(255,255,255,0.7)' }]}>
                  ({currentScore.enteredPercentage?.toFixed(0)}% on entered • {currentScore.remainingMarks} marks left)
                </Text>
              )}
            </View>
          </View>
          
          {/* Max Possible Grade - only show if not complete */}
          {currentScore?.remainingMarks > 0 && currentScore?.maxPossibleGrade && (
            <View style={[styles.maxPossibleRow, { backgroundColor: isDark ? '#1a1a1a' : 'rgba(255,255,255,0.2)' }]}>
              <Text style={[styles.maxPossibleLabel, { color: isDark ? theme.textSecondary : 'rgba(255,255,255,0.8)' }]}>Max possible:</Text>
              <Text style={[styles.maxPossibleGrade, { color: isDark ? getGradeColor(currentScore.maxPossibleGrade) : '#fff', fontWeight: '700' }]}>
                {currentScore.maxPossibleGrade} ({currentScore.maxPossiblePercentage?.toFixed(0)}%)
              </Text>
            </View>
          )}
          
          <View style={[styles.riskBanner, { backgroundColor: isDark ? (risk?.color + '20') : 'rgba(255,255,255,0.25)' }]}>
            <Text style={styles.riskEmoji}>{risk?.emoji}</Text>
            <Text style={[styles.riskText, { color: isDark ? risk?.color : '#fff', fontWeight: '600' }]}>{risk?.reason}</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={[styles.tabs, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.tab, { borderBottomColor: 'transparent' }, activeTab === 'marks' && { borderBottomColor: theme.purple }]}
            onPress={() => setActiveTab('marks')}
          >
            <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'marks' && { color: theme.purple }]}>
              Enter Marks
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, { borderBottomColor: 'transparent' }, activeTab === 'survival' && { borderBottomColor: theme.purple }]}
            onPress={() => setActiveTab('survival')}
          >
            <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'survival' && { color: theme.purple }]}>
              Grade Survival
            </Text>
          </TouchableOpacity>
        </View>

        {/* Marks Entry Tab */}
        {activeTab === 'marks' && (
          <View style={[styles.marksSection, { backgroundColor: theme.card }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Theory (100 marks)</Text>
            {theoryMarksComponents.map((component) => (
              <View key={component.key} style={[styles.markRow, { borderBottomColor: theme.border }]}>
                <View style={styles.markInfo}>
                  <Text style={[styles.markLabel, { color: theme.text }]}>{component.label}</Text>
                  <Text style={[styles.markTotal, { color: theme.textMuted }]}>out of {component.total}</Text>
                </View>
                <TextInput
                  style={[styles.markInput, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
                  value={marks[component.key]}
                  onChangeText={(value) => handleMarkChange(component.key, value)}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={theme.textMuted}
                />
              </View>
            ))}
            
            {course.hasLab && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 24, color: theme.text }]}>Lab (50 marks)</Text>
                {labMarksComponents.map((component) => (
                  <View key={component.key} style={[styles.markRow, { borderBottomColor: theme.border }]}>
                    <View style={styles.markInfo}>
                      <Text style={[styles.markLabel, { color: theme.text }]}>{component.label}</Text>
                      <Text style={[styles.markTotal, { color: theme.textMuted }]}>out of {component.total}</Text>
                    </View>
                    <TextInput
                      style={[styles.markInput, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
                      value={marks[component.key]}
                      onChangeText={(value) => handleMarkChange(component.key, value)}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                    />
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {/* Grade Survival Tab */}
        {activeTab === 'survival' && survival && (
          <View style={styles.survivalSection}>
            <View style={styles.survivalHeader}>
              <Text style={[styles.survivalTitle, { color: theme.text }]}>What you need to achieve each grade</Text>
              <Text style={[styles.survivalSubtitle, { color: theme.textSecondary }]}>
                {survival.marksAvailable} marks remaining ({survival.remainingComponents?.length || 0} components)
              </Text>
            </View>
            
            {/* Show remaining components */}
            {survival.remainingComponents?.length > 0 && (
              <View style={[styles.remainingCard, { backgroundColor: theme.bgSecondary }]}>
                <Text style={[styles.remainingTitle, { color: theme.text }]}>📝 Not yet entered:</Text>
                {survival.remainingComponents.map((comp, idx) => (
                  <Text key={idx} style={[styles.remainingItem, { color: theme.textSecondary }]}>
                    • {comp.name}: {comp.total} marks
                  </Text>
                ))}
              </View>
            )}
            
            {['A', 'A-', 'B+', 'B', 'C', 'Pass'].map((targetGrade) => {
              const target = survival.targets[targetGrade];
              if (!target) return null;
              
              const statusColors = {
                guaranteed: theme.success,
                possible: '#22c55e',
                difficult: theme.warning,
                critical: theme.danger,
                impossible: '#7f1d1d',
              };
              
              const statusLabels = {
                guaranteed: '✓ Guaranteed',
                possible: 'Achievable',
                difficult: 'Difficult',
                critical: 'Critical',
                impossible: '✗ Impossible',
              };
              
              return (
                <View key={targetGrade} style={[styles.survivalRow, { borderBottomColor: theme.border }]}>
                  <View style={styles.survivalGrade}>
                    <Text style={[styles.survivalGradeText, { color: getGradeColor(targetGrade === 'Pass' ? 'D' : targetGrade) }]}>
                      {targetGrade}
                    </Text>
                    <Text style={[styles.survivalMinPercent, { color: theme.textMuted }]}>
                      ≥{target.minPercent}%
                    </Text>
                  </View>
                  
                  <View style={styles.survivalInfo}>
                    {target.status === 'guaranteed' ? (
                      <Text style={[styles.survivalNeeded, { color: statusColors.guaranteed }]}>
                        Already achieved!
                      </Text>
                    ) : target.status === 'impossible' ? (
                      <Text style={[styles.survivalNeeded, { color: statusColors.impossible }]}>
                        Not possible
                      </Text>
                    ) : (
                      <>
                        <Text style={[styles.survivalNeeded, { color: theme.text }]}>
                          Need <Text style={styles.survivalBold}>{target.marksNeeded.toFixed(0)}</Text> / {target.marksAvailable}
                        </Text>
                        <Text style={[styles.survivalPercent, { color: theme.textMuted }]}>
                          ({target.percentageOfRemaining.toFixed(0)}% of remaining)
                        </Text>
                      </>
                    )}
                  </View>
                  
                  <View style={[styles.survivalStatus, { backgroundColor: statusColors[target.status] + '20' }]}>
                    <Text style={[styles.survivalStatusText, { color: statusColors[target.status] }]}>
                      {statusLabels[target.status]}
                    </Text>
                  </View>
                </View>
              );
            })}
            
            {/* Breakdown */}
            <View style={[styles.breakdownCard, { backgroundColor: theme.bgSecondary }]}>
              <Text style={[styles.breakdownTitle, { color: theme.text }]}>Current Breakdown</Text>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: theme.textSecondary }]}>Sessionals</Text>
                <Text style={[styles.breakdownValue, { color: theme.text }]}>
                  {currentScore?.sessionalObtained?.toFixed(1)} / {currentScore?.sessionalTotal}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: theme.textSecondary }]}>Final Exam</Text>
                <Text style={[styles.breakdownValue, { color: theme.text }]}>
                  {currentScore?.finalObtained?.toFixed(1) || '—'} / {currentScore?.finalTotal}
                </Text>
              </View>
              {course.hasLab && (
                <View style={styles.breakdownRow}>
                  <Text style={[styles.breakdownLabel, { color: theme.textSecondary }]}>Lab Total</Text>
                  <Text style={[styles.breakdownValue, { color: theme.text }]}>
                    {currentScore?.labObtained?.toFixed(1)} / {currentScore?.labMax}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Save Button */}
      {activeTab === 'marks' && (
        <View style={[styles.saveButtonContainer, { backgroundColor: theme.bg, borderTopColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.saveButton, isDark ? { backgroundColor: theme.success } : styles.saveButtonLight]}
            onPress={handleSaveMarks}
          >
            <Text style={styles.saveButtonText}>💾 Save Marks</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Saved Dialog */}
      <CustomDialog
        visible={savedDialog}
        title="Saved"
        message="Marks have been saved successfully"
        onCancel={() => setSavedDialog(false)}
        onConfirm={() => setSavedDialog(false)}
        confirmText="OK"
        confirmColor={theme.success}
        showCancel={false}
        icon="✅"
      />

      {/* Edit Course Dialog */}
      <Modal
        visible={editDialog.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditDialog({ visible: false, name: '', courseCode: '' })}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Course</Text>
            
            <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>Course Name</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
              value={editDialog.name}
              onChangeText={(text) => setEditDialog(prev => ({ ...prev, name: text }))}
              placeholder="Course name"
              placeholderTextColor={theme.textMuted}
            />
            
            <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>Course Code (optional)</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
              value={editDialog.courseCode}
              onChangeText={(text) => setEditDialog(prev => ({ ...prev, courseCode: text }))}
              placeholder="e.g., CS101"
              placeholderTextColor={theme.textMuted}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: theme.bgSecondary }]}
                onPress={() => setEditDialog({ visible: false, name: '', courseCode: '' })}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: theme.purple }]}
                onPress={handleSaveEdit}
              >
                <Text style={styles.modalSaveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 24,
  },
  
  // Header
  header: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  courseCode: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6366f1',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  courseName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 6,
  },
  courseMeta: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '500',
  },
  editCourseBtn: {
    padding: 10,
    borderRadius: 12,
    marginLeft: 12,
  },
  editCourseBtnIcon: {
    fontSize: 18,
  },
  
  // Grade Card
  gradeCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
  },
  gradeMain: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  gradeText: {
    fontSize: 64,
    fontWeight: '900',
  },
  gradeDetails: {
    marginLeft: 20,
  },
  percentText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1e293b',
  },
  marksText: {
    fontSize: 15,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '500',
  },
  remainingText: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 6,
  },
  maxPossibleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 12,
    gap: 8,
  },
  maxPossibleLabel: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  maxPossibleGrade: {
    fontSize: 15,
    fontWeight: '700',
  },
  riskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 10,
    marginTop: 4,
  },
  riskEmoji: {
    fontSize: 18,
  },
  riskText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  
  // Tabs
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 16,
    padding: 5,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#1e293b',
  },
  
  // Marks Section
  marksSection: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
  },
  markRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  markInfo: {
    flex: 1,
  },
  markLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  markTotal: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '500',
  },
  markInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    minWidth: 90,
    textAlign: 'center',
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  saveBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  
  // Survival Section
  survivalSection: {},
  survivalHeader: {
    marginBottom: 16,
  },
  survivalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  survivalSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  remainingCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  remainingTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 6,
  },
  remainingItem: {
    fontSize: 12,
    color: '#78350f',
    marginLeft: 4,
    lineHeight: 18,
  },
  survivalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  survivalGrade: {
    width: 60,
    alignItems: 'center',
  },
  survivalGradeText: {
    fontSize: 24,
    fontWeight: '800',
  },
  survivalMinPercent: {
    fontSize: 11,
    color: '#64748b',
  },
  survivalInfo: {
    flex: 1,
    marginLeft: 12,
  },
  survivalNeeded: {
    fontSize: 14,
    color: '#1e293b',
  },
  survivalBold: {
    fontWeight: '700',
  },
  survivalPercent: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  survivalStatus: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  survivalStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Breakdown Card
  breakdownCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  
  // Save Button Container
  saveButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
  },
  saveButton: {
    backgroundColor: '#10b981',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  saveButtonLight: {
    backgroundColor: '#6366f1',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalCancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalSaveBtn: {
    flex: 2,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
