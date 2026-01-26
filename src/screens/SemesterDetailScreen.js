/**
 * Semester Detail Screen
 * View and manage courses within a semester
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { 
  calculateSemesterGPA, 
  calculateCourseScore, 
  classifyCourseRisk,
  formatGPA,
  getGradeColor,
} from '../logic/gradeLogic';
import { COURSE_TEMPLATES } from '../models/gradeModels';
import CustomDialog from '../components/CustomDialog';

export default function SemesterDetailScreen({ route, navigation }) {
  const { semesterId } = route.params;
  const { state, getSemester, addCourse, deleteCourse, updateCourse, markSemesterComplete } = useGrades();
  const { theme, isDark } = useTheme();
  
  const semester = getSemester(semesterId);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [editMode, setEditMode] = useState(false); // For editing past semesters
  
  // Dialog states
  const [errorDialog, setErrorDialog] = useState({ visible: false, title: '', message: '' });
  const [deleteDialog, setDeleteDialog] = useState({ visible: false, courseId: null, courseName: '' });
  const [successDialog, setSuccessDialog] = useState({ visible: false, title: '', message: '' });
  const [editDialog, setEditDialog] = useState({ visible: false, courseId: null, currentName: '', newName: '' });
  
  // Course form state
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [creditHours, setCreditHours] = useState('3');
  const [hasLab, setHasLab] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  
  // Calculate semester GPA
  const gpaResult = useMemo(() => {
    if (!semester?.courses) return { gpa: 0, totalCreditHours: 0 };
    return calculateSemesterGPA(semester.courses);
  }, [semester?.courses]);
  
  // Calculate course metrics
  const courseMetrics = useMemo(() => {
    if (!semester?.courses) return [];
    return semester.courses.map(course => {
      const score = calculateCourseScore(course);
      const risk = classifyCourseRisk(course);
      return { ...course, score, risk };
    });
  }, [semester?.courses]);

  const handleAddCourse = () => {
    if (!courseName.trim()) {
      setErrorDialog({ visible: true, title: 'Error', message: 'Please enter a course name' });
      return;
    }
    
    const ch = parseInt(creditHours) || 3;
    const courseHasLab = hasLab || ch === 4;
    
    addCourse(semesterId, {
      name: courseName.trim(),
      courseCode: courseCode.trim(),
      creditHours: ch,
      hasLab: courseHasLab,
      isRepeat,
      ...COURSE_TEMPLATES[courseHasLab ? 'theoryWithLab4ch' : 'theory3ch'],
      creditHours: ch,
      hasLab: courseHasLab,
    });
    
    // Reset form
    setCourseName('');
    setCourseCode('');
    setCreditHours('3');
    setHasLab(false);
    setIsRepeat(false);
    setShowAddModal(false);
  };

  const handleDeleteCourse = (courseId, name) => {
    setDeleteDialog({ visible: true, courseId, courseName: name });
  };

  const confirmDeleteCourse = () => {
    if (deleteDialog.courseId) {
      deleteCourse(semesterId, deleteDialog.courseId);
    }
    setDeleteDialog({ visible: false, courseId: null, courseName: '' });
  };

  const handleCoursePress = (course) => {
    navigation.navigate('CourseDetail', { semesterId, courseId: course.id });
  };
  
  const handleEditCourseName = (course) => {
    setEditDialog({ 
      visible: true, 
      courseId: course.id, 
      currentName: course.name,
      newName: course.name 
    });
  };
  
  const confirmEditCourseName = () => {
    const trimmedName = editDialog.newName.trim();
    
    if (!trimmedName) {
      setErrorDialog({ visible: true, title: 'Error', message: 'Course name cannot be empty' });
      return;
    }
    
    // Check for duplicates (excluding the current course)
    const isDuplicate = semester.courses.some(c => 
      c.id !== editDialog.courseId && 
      c.name.toLowerCase() === trimmedName.toLowerCase()
    );
    
    if (isDuplicate) {
      setErrorDialog({ visible: true, title: 'Duplicate Name', message: 'A course with this name already exists in this semester' });
      return;
    }
    
    updateCourse(semesterId, editDialog.courseId, { name: trimmedName });
    setEditDialog({ visible: false, courseId: null, currentName: '', newName: '' });
  };
  
  const handleMarkComplete = () => {
    if (!semester?.courses || semester.courses.length === 0) {
      setErrorDialog({ visible: true, title: 'No Courses', message: 'Add courses before marking the semester as complete.' });
      return;
    }
    
    // Check if all courses have at least some marks entered
    const coursesWithGrades = semester.courses.filter(c => {
      const score = calculateCourseScore(c);
      return score.totalObtained > 0 || c.isPastCourse;
    });
    
    if (coursesWithGrades.length === 0) {
      setErrorDialog({
        visible: true,
        title: 'No Grades Entered',
        message: 'Please enter marks for at least one course before completing the semester.',
      });
      return;
    }
    
    setShowCompleteModal(true);
  };
  
  const confirmMarkComplete = () => {
    // Gather final grades for each course
    const courseGrades = {};
    for (const course of semester.courses) {
      const score = calculateCourseScore(course);
      courseGrades[course.id] = score.grade;
    }
    
    markSemesterComplete(semesterId, courseGrades);
    setShowCompleteModal(false);
    
    setSuccessDialog({
      visible: true,
      title: 'Semester Completed! 🎉',
      message: `${semester.name} has been marked as complete. Your grades are now locked and included in your Official CGPA.`,
    });
  };

  if (!semester) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>Semester not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Semester Header */}
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <View style={styles.semesterTitleRow}>
            <Text style={[styles.semesterName, { color: theme.text }]}>{semester.name}</Text>
            {semester.isPast && (
              <View style={[styles.pastBadge, { backgroundColor: isDark ? '#0a2a15' : '#dcfce7' }]}>
                <Text style={[styles.pastBadgeText, { color: theme.success }]}>✓ Completed</Text>
              </View>
            )}
          </View>
          <View style={[
            styles.gpaCard, 
            isDark 
              ? { backgroundColor: semester.isPast ? '#0a1a0f' : '#1a1a2e' }
              : semester.isPast 
                ? styles.gpaCardPastLight 
                : styles.gpaCardCurrentLight
          ]}>
            <Text style={[styles.gpaLabel, { color: isDark ? theme.textSecondary : '#fff', fontWeight: '600' }]}>
              {semester.isPast ? 'Final GPA' : 'Semester GPA'}
            </Text>
            <Text style={[styles.gpaValue, { color: isDark ? (semester.isPast ? theme.success : theme.purple) : '#fff', fontWeight: '800' }]}>
              {formatGPA(gpaResult.gpa)}
            </Text>
            <Text style={[styles.gpaInfo, { color: isDark ? theme.textMuted : 'rgba(255,255,255,0.85)', fontWeight: '500' }]}>
              {gpaResult.totalCreditHours} credits • {semester.courses?.length || 0} courses
            </Text>
            {semester.isPast && (
              <Text style={[styles.gpaNoteText, { color: isDark ? theme.textMuted : 'rgba(255,255,255,0.9)' }]}>🔒 This semester is complete</Text>
            )}
          </View>
          
          {/* Mark Complete Button - only for current semesters */}
          {!semester.isPast && semester.courses?.length > 0 && (
            <TouchableOpacity
              style={[styles.markCompleteBtn, { backgroundColor: isDark ? '#0a2a15' : '#dcfce7', borderColor: theme.success }]}
              onPress={handleMarkComplete}
            >
              <Text style={styles.markCompleteBtnIcon}>✅</Text>
              <View style={styles.markCompleteBtnContent}>
                <Text style={[styles.markCompleteBtnText, { color: theme.success }]}>Mark Semester as Complete</Text>
                <Text style={[styles.markCompleteBtnHint, { color: theme.textMuted }]}>Lock grades and add to Official CGPA</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Courses List */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Courses</Text>
          {!semester.isPast && (
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: theme.primaryBg }]}
              onPress={() => setShowAddModal(true)}
            >
              <Text style={[styles.addBtnText, { color: theme.purple }]}>+ Add Course</Text>
            </TouchableOpacity>
          )}
          {semester.isPast && !editMode && (
            <TouchableOpacity 
              style={[styles.lockedBadge, { backgroundColor: theme.bgSecondary }]}
              onPress={() => setEditMode(true)}
            >
              <Text style={[styles.lockedBadgeText, { color: theme.textMuted }]}>🔒 Locked</Text>
            </TouchableOpacity>
          )}
          {semester.isPast && editMode && (
            <TouchableOpacity 
              style={[styles.editModeBadge, { backgroundColor: isDark ? '#1a1500' : '#fef3c7', borderColor: theme.warning }]}
              onPress={() => setEditMode(false)}
            >
              <Text style={[styles.editModeBadgeText, { color: theme.warning }]}>✏️ Done Editing</Text>
            </TouchableOpacity>
          )}
        </View>

        {courseMetrics.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyEmoji}>📖</Text>
            <Text style={[styles.emptyText, { color: theme.text }]}>No courses yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>Add courses to start tracking your grades</Text>
          </View>
        ) : (
          courseMetrics.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={[
                styles.courseCard, 
                { backgroundColor: theme.card, borderColor: theme.border },
                semester.isPast && !editMode && { backgroundColor: isDark ? '#0a1a0f' : '#f0fdf4', borderColor: isDark ? '#0a2a15' : '#bbf7d0' },
                semester.isPast && editMode && { backgroundColor: isDark ? '#1a1500' : '#fffbeb', borderColor: theme.warning }
              ]}
              onPress={() => {
                if (!semester.isPast) handleCoursePress(course);
                // In edit mode for past, allow editing grade
              }}
              onLongPress={() => {
                if (!semester.isPast || editMode) {
                  handleDeleteCourse(course.id, course.name);
                }
              }}
              activeOpacity={semester.isPast && !editMode ? 1 : 0.7}
            >
              <View style={styles.courseHeader}>
                <View style={styles.courseInfo}>
                  {course.courseCode && (
                    <Text style={[styles.courseCode, { color: theme.textMuted }]}>{course.courseCode}</Text>
                  )}
                  <Text style={[styles.courseName, { color: theme.text }]}>{course.name}</Text>
                  <View style={styles.courseMeta}>
                    <Text style={[styles.courseCredits, { color: theme.textSecondary }]}>{course.creditHours} CH</Text>
                    {course.hasLab && (
                      <View style={[styles.labBadge, { backgroundColor: theme.purpleBg }]}>
                        <Text style={[styles.labBadgeText, { color: theme.purple }]}>+Lab</Text>
                      </View>
                    )}
                    {course.isRepeat && (
                      <View style={[styles.labBadge, { backgroundColor: isDark ? '#1a1500' : '#fef3c7' }]}>
                        <Text style={[styles.labBadgeText, { color: theme.warning }]}>Repeat</Text>
                      </View>
                    )}
                  </View>
                </View>
                
                <View style={styles.courseGrade}>
                  <Text style={[styles.courseGradeText, { color: getGradeColor(course.score.grade) }]}>
                    {course.score.grade}
                  </Text>
                  <Text style={[styles.courseGpaPoints, { color: theme.textMuted }]}>
                    {course.score.gradePoint.toFixed(1)} GP
                  </Text>
                </View>
              </View>
              
              {/* Progress bar - only for current semesters */}
              {!semester.isPast && (
                <View style={styles.progressContainer}>
                  <View style={[styles.progressBg, { backgroundColor: theme.bgSecondary }]}>
                    <View 
                      style={[
                        styles.progressFill, 
                        { 
                          width: `${Math.min(course.score.percentage, 100)}%`,
                          backgroundColor: getGradeColor(course.score.grade),
                        }
                      ]} 
                    />
                  </View>
                </View>
              )}
              
              {/* Risk indicator - only for current semesters */}
              {!semester.isPast && (
                <View style={styles.courseFooter}>
                  <View style={[styles.riskIndicator, { backgroundColor: course.risk.color + '20' }]}>
                    <Text style={styles.riskEmoji}>{course.risk.emoji}</Text>
                    <Text style={[styles.riskText, { color: course.risk.color }]}>
                      {course.risk.level === 'SAFE' ? 'On Track' : course.risk.reason}
                    </Text>
                  </View>
                </View>
              )}
              
              {/* Final grade badge for past courses */}
              {semester.isPast && !editMode && (
                <View style={[styles.finalGradeBadge, { backgroundColor: theme.bgSecondary }]}>
                  <Text style={[styles.finalGradeText, { color: theme.textMuted }]}>Final Grade Locked</Text>
                </View>
              )}
              
              {/* Edit hint for past courses in edit mode */}
              {semester.isPast && editMode && (
                <View style={[styles.editHintBadge, { backgroundColor: isDark ? '#1a1500' : '#fef3c7' }]}>
                  <Text style={[styles.editHintText, { color: theme.warning }]}>Long press to delete</Text>
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Add Course Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Course</Text>
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Course Code (optional)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
              value={courseCode}
              onChangeText={setCourseCode}
              placeholder="e.g., CS-101"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="characters"
            />
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Course Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
              value={courseName}
              onChangeText={setCourseName}
              placeholder="e.g., Data Structures"
              placeholderTextColor={theme.textMuted}
            />
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Credit Hours</Text>
            <View style={styles.creditRow}>
              {['1', '2', '3', '4'].map((ch) => (
                <TouchableOpacity
                  key={ch}
                  style={[
                    styles.creditBtn,
                    { backgroundColor: theme.bgSecondary },
                    creditHours === ch && { backgroundColor: theme.purple },
                  ]}
                  onPress={() => {
                    setCreditHours(ch);
                    if (ch === '4') setHasLab(true);
                  }}
                >
                  <Text
                    style={[
                      styles.creditBtnText,
                      { color: theme.textSecondary },
                      creditHours === ch && styles.creditBtnTextActive,
                    ]}
                  >
                    {ch}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: theme.text }]}>Has Lab Component</Text>
              <Switch
                value={hasLab}
                onValueChange={setHasLab}
                trackColor={{ false: theme.border, true: theme.primaryLight }}
                thumbColor={hasLab ? theme.purple : theme.textMuted}
              />
            </View>
            
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: theme.text }]}>Repeating Course</Text>
              <Switch
                value={isRepeat}
                onValueChange={setIsRepeat}
                trackColor={{ false: theme.border, true: theme.warningBg }}
                thumbColor={isRepeat ? theme.warning : theme.textMuted}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: theme.bgSecondary }]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: theme.purple }]}
                onPress={handleAddCourse}
              >
                <Text style={styles.modalSaveText}>Add Course</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      
      {/* Mark Complete Confirmation Modal */}
      <Modal
        visible={showCompleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCompleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.completeModalContent, { backgroundColor: theme.card }]}>
            <Text style={styles.completeModalEmoji}>🎓</Text>
            <Text style={[styles.completeModalTitle, { color: theme.text }]}>Complete Semester?</Text>
            <Text style={[styles.completeModalText, { color: theme.textSecondary }]}>
              This will lock all grades in {semester?.name} and add them to your Official CGPA.
            </Text>
            
            <View style={[styles.completeModalSummary, { backgroundColor: theme.bgSecondary }]}>
              <Text style={[styles.completeSummaryLabel, { color: theme.textSecondary }]}>Final GPA</Text>
              <Text style={[styles.completeSummaryValue, { color: theme.success }]}>{formatGPA(gpaResult.gpa)}</Text>
              <Text style={[styles.completeSummaryCredits, { color: theme.textMuted }]}>{gpaResult.totalCreditHours} credits</Text>
            </View>
            
            <View style={[styles.completeModalGrades, { backgroundColor: theme.bgSecondary }]}>
              <Text style={[styles.completeGradesTitle, { color: theme.text }]}>Course Grades:</Text>
              {semester?.courses?.map(course => {
                const score = calculateCourseScore(course);
                return (
                  <View key={course.id} style={styles.completeGradeRow}>
                    <Text style={[styles.completeGradeName, { color: theme.textSecondary }]} numberOfLines={1}>
                      {course.name}
                    </Text>
                    <Text style={[styles.completeGradeValue, { color: getGradeColor(score.grade) }]}>
                      {score.grade}
                    </Text>
                  </View>
                );
              })}
            </View>
            
            <Text style={[styles.completeWarning, { color: theme.warning }]}>
              ⚠️ This action cannot be undone
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: theme.bgSecondary }]}
                onPress={() => setShowCompleteModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, styles.completeBtn, { backgroundColor: theme.success }]}
                onPress={confirmMarkComplete}
              >
                <Text style={styles.modalSaveText}>Complete Semester</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Error Dialog */}
      <CustomDialog
        visible={errorDialog.visible}
        title={errorDialog.title}
        message={errorDialog.message}
        onCancel={() => setErrorDialog({ visible: false, title: '', message: '' })}
        onConfirm={() => setErrorDialog({ visible: false, title: '', message: '' })}
        confirmText="OK"
        confirmColor="#6366f1"
        showCancel={false}
        icon="⚠️"
      />

      {/* Delete Course Dialog */}
      <CustomDialog
        visible={deleteDialog.visible}
        title="Delete Course"
        message={`Are you sure you want to delete "${deleteDialog.courseName}"?`}
        onCancel={() => setDeleteDialog({ visible: false, courseId: null, courseName: '' })}
        onConfirm={confirmDeleteCourse}
        confirmText="Delete"
        confirmColor="#ef4444"
        icon="🗑️"
      />

      {/* Success Dialog */}
      <CustomDialog
        visible={successDialog.visible}
        title={successDialog.title}
        message={successDialog.message}
        onCancel={() => {
          setSuccessDialog({ visible: false, title: '', message: '' });
          navigation.goBack();
        }}
        onConfirm={() => {
          setSuccessDialog({ visible: false, title: '', message: '' });
          navigation.goBack();
        }}
        confirmText="OK"
        confirmColor="#22c55e"
        showCancel={false}
        icon="🎉"
      />
      
      {/* Edit Course Name Dialog */}
      <Modal visible={editDialog.visible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.editModalContent}>
            <Text style={styles.editModalTitle}>Edit Course Name</Text>
            <TextInput
              style={styles.editModalInput}
              value={editDialog.newName}
              onChangeText={(text) => setEditDialog({ ...editDialog, newName: text })}
              placeholder="Enter course name"
              placeholderTextColor="#9ca3af"
              autoFocus
            />
            <View style={styles.editModalButtons}>
              <TouchableOpacity
                style={styles.editModalCancelBtn}
                onPress={() => setEditDialog({ visible: false, courseId: null, currentName: '', newName: '' })}
              >
                <Text style={styles.editModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editModalSaveBtn}
                onPress={confirmEditCourseName}
              >
                <Text style={styles.editModalSaveText}>Save</Text>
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
    padding: 16,
    paddingBottom: 32,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 24,
  },
  
  // Header
  header: {
    marginBottom: 24,
  },
  semesterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  semesterName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
  },
  pastBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pastBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
  gpaCard: {
    backgroundColor: '#4f46e5',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  gpaCardPast: {
    backgroundColor: '#16a34a',
  },
  gpaCardCurrentLight: {
    backgroundColor: '#6366f1',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  gpaCardPastLight: {
    backgroundColor: '#22c55e',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#16a34a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  gpaLabel: {
    fontSize: 12,
    color: '#c7d2fe',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  gpaValue: {
    fontSize: 48,
    fontWeight: '800',
    color: '#fff',
    marginVertical: 4,
  },
  gpaInfo: {
    fontSize: 14,
    color: '#c7d2fe',
  },
  gpaNoteText: {
    fontSize: 12,
    color: '#bbf7d0',
    marginTop: 8,
  },
  
  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  lockedBadge: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  lockedBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
  editModeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  editModeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  addBtn: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: {
    color: '#4f46e5',
    fontWeight: '600',
    fontSize: 14,
  },
  
  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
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
  
  // Course Card
  courseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pastCourseCard: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  courseInfo: {
    flex: 1,
  },
  courseCode: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 2,
  },
  courseName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 6,
  },
  courseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  courseCredits: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  labBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  labBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563eb',
  },
  courseGrade: {
    alignItems: 'flex-end',
  },
  courseGradeText: {
    fontSize: 28,
    fontWeight: '800',
  },
  coursePercent: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  courseGpaPoints: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  finalGradeBadge: {
    marginTop: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  finalGradeText: {
    fontSize: 12,
    color: '#16a34a',
    fontWeight: '500',
  },
  editHintBadge: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  editHintText: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.8,
  },
  
  // Progress bar
  progressContainer: {
    marginTop: 12,
  },
  progressBg: {
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  
  // Course Footer
  courseFooter: {
    marginTop: 12,
  },
  riskIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    gap: 6,
  },
  riskEmoji: {
    fontSize: 12,
  },
  riskText: {
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 20,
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
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1e293b',
    marginBottom: 16,
  },
  creditRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  creditBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  creditBtnActive: {
    backgroundColor: '#4f46e5',
  },
  creditBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#64748b',
  },
  creditBtnTextActive: {
    color: '#fff',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  switchLabel: {
    fontSize: 16,
    color: '#1e293b',
    fontWeight: '500',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalCancelBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#64748b',
    fontWeight: '600',
  },
  modalSaveBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '600',
  },
  
  // Mark Complete Button
  markCompleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#10b981',
    gap: 12,
  },
  markCompleteBtnIcon: {
    fontSize: 24,
  },
  markCompleteBtnContent: {
    flex: 1,
  },
  markCompleteBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10b981',
  },
  markCompleteBtnHint: {
    fontSize: 12,
    color: '#059669',
    marginTop: 2,
  },
  
  // Complete Modal
  completeModalContent: {
    alignItems: 'center',
  },
  completeModalEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  completeModalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 8,
  },
  completeModalText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 16,
  },
  completeModalSummary: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  completeSummaryLabel: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  completeSummaryValue: {
    fontSize: 36,
    fontWeight: '800',
    color: '#10b981',
    marginVertical: 4,
  },
  completeSummaryCredits: {
    fontSize: 14,
    color: '#059669',
  },
  completeModalGrades: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  completeGradesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  completeGradeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  completeGradeName: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
    marginRight: 12,
  },
  completeGradeValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  completeWarning: {
    fontSize: 12,
    color: '#f59e0b',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  completeBtn: {
    backgroundColor: '#10b981',
  },
  editNameBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    backgroundColor: '#eef2ff',
  },
  editNameBtnText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6366f1',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  editModalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  editModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
  },
  editModalInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1e293b',
    backgroundColor: '#f8fafc',
    marginBottom: 16,
  },
  editModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  editModalCancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  editModalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  editModalSaveBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  editModalSaveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
