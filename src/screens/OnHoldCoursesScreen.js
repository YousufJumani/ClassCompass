import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { createOnHoldCourse } from '../models/gradeModels';
import { GRADE_OPTIONS, getGradePoint, getGradeColor } from '../logic/gradeLogic';
import CustomDialog from '../components/CustomDialog';

export default function OnHoldCoursesScreen({ navigation }) {
  const { state, addOnHold, updateOnHold, deleteOnHold, registerOnHold, calculateOnHoldProjection } = useGrades();
  const { theme } = useTheme();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showProjection, setShowProjection] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [projectionGrades, setProjectionGrades] = useState({});
  
  // Dialog states
  const [errorDialog, setErrorDialog] = useState({ visible: false, message: '' });
  const [deleteDialog, setDeleteDialog] = useState({ visible: false, course: null });
  const [noSemesterDialog, setNoSemesterDialog] = useState(false);
  const [successDialog, setSuccessDialog] = useState({ visible: false, courseName: '' });
  
  // Form state
  const [formData, setFormData] = useState({
    courseName: '',
    courseCode: '',
    creditHours: '3',
    hasLab: false,
    plannedSemester: '',
    reason: '',
    priority: 'normal',
    notes: '',
  });
  
  const onHoldCourses = state.onHoldCourses || [];
  const currentSemesters = (state.semesters || []).filter(s => !s.isPast);
  
  // Group by priority
  const highPriority = onHoldCourses.filter(c => c.priority === 'high');
  const normalPriority = onHoldCourses.filter(c => c.priority === 'normal');
  const lowPriority = onHoldCourses.filter(c => c.priority === 'low');
  
  const totalCredits = onHoldCourses.reduce((sum, c) => sum + (c.creditHours || 0), 0);
  
  // Calculate projection when grades are selected
  const projection = useMemo(() => {
    const projections = Object.entries(projectionGrades)
      .filter(([_, grade]) => grade)
      .map(([onHoldId, expectedGrade]) => ({ onHoldId, expectedGrade }));
    
    if (projections.length === 0) return null;
    return calculateOnHoldProjection(projections);
  }, [projectionGrades, state.computed, state.onHoldCourses]);
  
  const resetForm = () => {
    setFormData({
      courseName: '',
      courseCode: '',
      creditHours: '3',
      hasLab: false,
      plannedSemester: '',
      reason: '',
      priority: 'normal',
      notes: '',
    });
    setSelectedCourse(null);
  };
  
  const handleSave = () => {
    if (!formData.courseName.trim()) {
      setErrorDialog({ visible: true, message: 'Course name is required' });
      return;
    }
    
    const courseData = createOnHoldCourse({
      ...formData,
      creditHours: parseInt(formData.creditHours) || 3,
    });
    
    if (selectedCourse) {
      updateOnHold(selectedCourse.id, courseData);
    } else {
      addOnHold(courseData);
    }
    
    setShowAddModal(false);
    resetForm();
  };
  
  const handleEdit = (course) => {
    setSelectedCourse(course);
    setFormData({
      courseName: course.courseName,
      courseCode: course.courseCode || '',
      creditHours: String(course.creditHours),
      hasLab: course.hasLab || false,
      plannedSemester: course.plannedSemester || '',
      reason: course.reason || '',
      priority: course.priority || 'normal',
      notes: course.notes || '',
    });
    setShowAddModal(true);
  };
  
  const handleDelete = (course) => {
    setDeleteDialog({ visible: true, course });
  };
  
  const confirmDelete = () => {
    if (deleteDialog.course) {
      deleteOnHold(deleteDialog.course.id);
    }
    setDeleteDialog({ visible: false, course: null });
  };
  
  const handleRegister = (course) => {
    if (currentSemesters.length === 0) {
      setNoSemesterDialog(true);
      return;
    }
    
    setSelectedCourse(course);
    setShowRegisterModal(true);
  };
  
  const confirmRegister = (semesterId) => {
    if (selectedCourse) {
      registerOnHold(selectedCourse.id, semesterId);
      setShowRegisterModal(false);
      setSuccessDialog({ visible: true, courseName: selectedCourse.courseName });
      setSelectedCourse(null);
    }
  };
  
  const getPriorityColor = (priority) => {
    const colors = { high: '#ef4444', normal: '#3b82f6', low: '#6b7280' };
    return colors[priority] || '#3b82f6';
  };
  
  const renderCourseCard = (course) => (
    <View key={course.id} style={[styles.courseCard, { backgroundColor: theme.card }]}>
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleArea}>
          <View style={[styles.priorityIndicator, { backgroundColor: getPriorityColor(course.priority) }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.courseName, { color: theme.text }]}>{course.courseName}</Text>
            {course.courseCode && (
              <Text style={[styles.courseCode, { color: theme.textSecondary }]}>{course.courseCode}</Text>
            )}
          </View>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleEdit(course)}>
            <Ionicons name='pencil' size={18} color={theme.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(course)}>
            <Ionicons name='trash-outline' size={18} color='#ef4444' />
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.cardDetails}>
        <View style={styles.detailItem}>
          <Ionicons name='school-outline' size={14} color={theme.textSecondary} />
          <Text style={[styles.detailText, { color: theme.textSecondary }]}>{course.creditHours} CH</Text>
        </View>
        
        {course.hasLab && (
          <View style={styles.detailItem}>
            <Ionicons name='flask-outline' size={14} color='#8b5cf6' />
            <Text style={[styles.detailText, { color: '#8b5cf6' }]}>Has Lab</Text>
          </View>
        )}
        
        {course.plannedSemester && (
          <View style={styles.detailItem}>
            <Ionicons name='calendar-outline' size={14} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>{course.plannedSemester}</Text>
          </View>
        )}
      </View>
      
      {course.reason && (
        <View style={[styles.reasonBox, { backgroundColor: '#f59e0b15' }]}>
          <Ionicons name='information-circle-outline' size={14} color='#f59e0b' />
          <Text style={[styles.reasonText, { color: theme.textSecondary }]}>{course.reason}</Text>
        </View>
      )}
      
      <TouchableOpacity
        style={[styles.registerBtn, { backgroundColor: '#10b98115' }]}
        onPress={() => handleRegister(course)}
      >
        <Ionicons name='add-circle-outline' size={18} color='#10b981' />
        <Text style={styles.registerBtnText}>Register in Semester</Text>
      </TouchableOpacity>
    </View>
  );
  
  const renderSection = (title, courses, icon, color) => {
    if (courses.length === 0) return null;
    
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name={icon} size={18} color={color} />
          <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
          <View style={[styles.countBadge, { backgroundColor: color + '20' }]}>
            <Text style={[styles.countText, { color }]}>{courses.length}</Text>
          </View>
        </View>
        {courses.map(renderCourseCard)}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name='arrow-back' size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>On-Hold Courses</Text>
        <TouchableOpacity 
          onPress={() => setShowProjection(!showProjection)} 
          style={[styles.projectionBtn, showProjection && { backgroundColor: theme.primary }]}
        >
          <Ionicons name='calculator' size={20} color={showProjection ? '#fff' : theme.primary} />
        </TouchableOpacity>
      </View>
      
      {/* Summary */}
      <View style={[styles.summary, { backgroundColor: theme.card }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: theme.text }]}>{onHoldCourses.length}</Text>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Courses</Text>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: theme.text }]}>{totalCredits}</Text>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total CH</Text>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: '#ef4444' }]}>{highPriority.length}</Text>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>High Priority</Text>
        </View>
      </View>

      {/* CGPA Projection Panel */}
      {showProjection && onHoldCourses.length > 0 && (
        <View style={[styles.projectionPanel, { backgroundColor: theme.primary + '10' }]}>
          <Text style={[styles.projectionTitle, { color: theme.primary }]}>
            CGPA Projection Calculator
          </Text>
          <Text style={[styles.projectionSubtitle, { color: theme.textSecondary }]}>
            Select expected grades to see how taking these courses would affect your CGPA
          </Text>
          
          {onHoldCourses.map(course => (
            <View key={course.id} style={[styles.projectionRow, { borderBottomColor: theme.border }]}>
              <View style={styles.projectionCourseInfo}>
                <Text style={[styles.projectionCourseName, { color: theme.text }]} numberOfLines={1}>
                  {course.courseName}
                </Text>
                <Text style={[styles.projectionCourseCH, { color: theme.textSecondary }]}>
                  {course.creditHours} CH
                </Text>
              </View>
              <View style={styles.projectionGradeSelector}>
                {['A', 'B', 'C', 'D'].map(grade => (
                  <TouchableOpacity
                    key={grade}
                    style={[
                      styles.projectionGradeBtn,
                      { borderColor: getGradeColor(grade) },
                      projectionGrades[course.id] === grade && { backgroundColor: getGradeColor(grade) }
                    ]}
                    onPress={() => setProjectionGrades({
                      ...projectionGrades,
                      [course.id]: projectionGrades[course.id] === grade ? null : grade,
                    })}
                  >
                    <Text style={[
                      styles.projectionGradeText,
                      { color: projectionGrades[course.id] === grade ? '#fff' : getGradeColor(grade) }
                    ]}>
                      {grade}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
          
          {projection && (
            <View style={[styles.projectionResult, { backgroundColor: theme.card }]}>
              <View style={styles.projectionResultRow}>
                <Text style={[styles.projectionResultLabel, { color: theme.textSecondary }]}>Current CGPA:</Text>
                <Text style={[styles.projectionResultValue, { color: theme.text }]}>{projection.currentCGPA.toFixed(2)}</Text>
              </View>
              <View style={styles.projectionResultRow}>
                <Text style={[styles.projectionResultLabel, { color: theme.textSecondary }]}>After Completing:</Text>
                <Text style={[styles.projectionResultValue, { color: theme.primary, fontWeight: '700' }]}>
                  {projection.projectedCGPA.toFixed(2)}
                </Text>
              </View>
              <View style={styles.projectionResultRow}>
                <Text style={[styles.projectionResultLabel, { color: theme.textSecondary }]}>Change:</Text>
                <Text style={[styles.projectionResultValue, { color: projection.improvement >= 0 ? '#10b981' : '#ef4444' }]}>
                  {projection.improvement >= 0 ? '+' : ''}{projection.improvement.toFixed(2)}
                </Text>
              </View>
              <View style={styles.projectionResultRow}>
                <Text style={[styles.projectionResultLabel, { color: theme.textSecondary }]}>Added Credits:</Text>
                <Text style={[styles.projectionResultValue, { color: theme.text }]}>+{projection.additionalCredits} CH</Text>
              </View>
            </View>
          )}
        </View>
      )}
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {onHoldCourses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name='pause-circle-outline' size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No On-Hold Courses</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Add courses you plan to take in the future
            </Text>
          </View>
        ) : (
          <>
            {renderSection('High Priority', highPriority, 'flame', '#ef4444')}
            {renderSection('Normal Priority', normalPriority, 'flag', '#3b82f6')}
            {renderSection('Low Priority', lowPriority, 'leaf', '#6b7280')}
          </>
        )}
        
        <View style={{ height: 100 }} />
      </ScrollView>
      
      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => {
          resetForm();
          setShowAddModal(true);
        }}
      >
        <Ionicons name='add' size={28} color='#fff' />
      </TouchableOpacity>
      
      {/* Add/Edit Modal */}
      <Modal visible={showAddModal} animationType='slide' transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.bg }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {selectedCourse ? 'Edit Course' : 'Add On-Hold Course'}
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name='close' size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              {/* Course Name */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Course Name *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={formData.courseName}
                onChangeText={(text) => setFormData({...formData, courseName: text})}
                placeholder='e.g., Data Structures'
                placeholderTextColor={theme.textSecondary}
              />
              
              {/* Course Code */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Course Code</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={formData.courseCode}
                onChangeText={(text) => setFormData({...formData, courseCode: text})}
                placeholder='e.g., CS-201'
                placeholderTextColor={theme.textSecondary}
              />
              
              {/* Credit Hours */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Credit Hours</Text>
              <View style={styles.creditSelector}>
                {['1', '2', '3', '4'].map(ch => (
                  <TouchableOpacity
                    key={ch}
                    style={[
                      styles.creditBtn,
                      { backgroundColor: theme.card, borderColor: theme.border },
                      formData.creditHours === ch && { backgroundColor: theme.primary, borderColor: theme.primary }
                    ]}
                    onPress={() => setFormData({...formData, creditHours: ch})}
                  >
                    <Text style={[
                      styles.creditBtnText,
                      { color: theme.text },
                      formData.creditHours === ch && { color: '#fff' }
                    ]}>{ch}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Has Lab */}
              <TouchableOpacity
                style={[styles.checkboxRow, { backgroundColor: theme.card }]}
                onPress={() => setFormData({...formData, hasLab: !formData.hasLab})}
              >
                <Ionicons 
                  name={formData.hasLab ? 'checkbox' : 'square-outline'} 
                  size={24} 
                  color={formData.hasLab ? theme.primary : theme.textSecondary} 
                />
                <Text style={[styles.checkboxLabel, { color: theme.text }]}>Has Lab Component</Text>
              </TouchableOpacity>
              
              {/* Priority */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Priority</Text>
              <View style={styles.prioritySelector}>
                {[
                  { key: 'high', label: 'High', color: '#ef4444', icon: 'flame' },
                  { key: 'normal', label: 'Normal', color: '#3b82f6', icon: 'flag' },
                  { key: 'low', label: 'Low', color: '#6b7280', icon: 'leaf' },
                ].map(p => (
                  <TouchableOpacity
                    key={p.key}
                    style={[
                      styles.priorityBtn,
                      { borderColor: p.color },
                      formData.priority === p.key && { backgroundColor: p.color }
                    ]}
                    onPress={() => setFormData({...formData, priority: p.key})}
                  >
                    <Ionicons name={p.icon} size={16} color={formData.priority === p.key ? '#fff' : p.color} />
                    <Text style={[
                      styles.priorityBtnText,
                      { color: formData.priority === p.key ? '#fff' : p.color }
                    ]}>{p.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Reason */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Reason for Holding</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={formData.reason}
                onChangeText={(text) => setFormData({...formData, reason: text})}
                placeholder='e.g., Prerequisite not completed'
                placeholderTextColor={theme.textSecondary}
                multiline
                numberOfLines={3}
              />
              
              {/* Notes */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={formData.notes}
                onChangeText={(text) => setFormData({...formData, notes: text})}
                placeholder='Additional notes...'
                placeholderTextColor={theme.textSecondary}
                multiline
                numberOfLines={3}
              />
            </ScrollView>
            
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={handleSave}>
              <Text style={styles.saveBtnText}>{selectedCourse ? 'Update Course' : 'Add Course'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      {/* Register Modal */}
      <Modal visible={showRegisterModal} animationType='fade' transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.registerModalContent, { backgroundColor: theme.bg }]}>
            <Text style={[styles.registerModalTitle, { color: theme.text }]}>Select Semester</Text>
            <Text style={[styles.registerModalSubtitle, { color: theme.textSecondary }]}>
              Register '{selectedCourse?.courseName}' in:
            </Text>
            
            {currentSemesters.map(sem => (
              <TouchableOpacity
                key={sem.id}
                style={[styles.semesterOption, { backgroundColor: theme.card }]}
                onPress={() => confirmRegister(sem.id)}
              >
                <Ionicons name='folder-outline' size={20} color={theme.primary} />
                <Text style={[styles.semesterOptionText, { color: theme.text }]}>{sem.name}</Text>
                <Ionicons name='chevron-forward' size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            ))}
            
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: theme.border }]}
              onPress={() => setShowRegisterModal(false)}
            >
              <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Error Dialog */}
      <CustomDialog
        visible={errorDialog.visible}
        title="Error"
        message={errorDialog.message}
        onCancel={() => setErrorDialog({ visible: false, message: '' })}
        onConfirm={() => setErrorDialog({ visible: false, message: '' })}
        confirmText="OK"
        confirmColor="#6366f1"
        showCancel={false}
        icon="⚠️"
      />

      {/* Delete Dialog */}
      <CustomDialog
        visible={deleteDialog.visible}
        title="Delete Course"
        message={`Remove "${deleteDialog.course?.courseName}" from on-hold list?`}
        onCancel={() => setDeleteDialog({ visible: false, course: null })}
        onConfirm={confirmDelete}
        confirmText="Delete"
        confirmColor="#ef4444"
        icon="🗑️"
      />

      {/* No Semester Dialog */}
      <CustomDialog
        visible={noSemesterDialog}
        title="No Current Semester"
        message="Create a current semester first to register this course."
        onCancel={() => setNoSemesterDialog(false)}
        onConfirm={() => setNoSemesterDialog(false)}
        confirmText="OK"
        confirmColor="#6366f1"
        showCancel={false}
        icon="📝"
      />

      {/* Success Dialog */}
      <CustomDialog
        visible={successDialog.visible}
        title="Registered!"
        message={`${successDialog.courseName} has been added to the semester.`}
        onCancel={() => setSuccessDialog({ visible: false, courseName: '' })}
        onConfirm={() => setSuccessDialog({ visible: false, courseName: '' })}
        confirmText="OK"
        confirmColor="#22c55e"
        showCancel={false}
        icon="✅"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  projectionBtn: {
    padding: 8,
    borderRadius: 8,
  },
  summary: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 24,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    marginVertical: 4,
  },
  projectionPanel: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  projectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  projectionSubtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  projectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  projectionCourseInfo: {
    flex: 1,
    marginRight: 12,
  },
  projectionCourseName: {
    fontSize: 14,
    fontWeight: '500',
  },
  projectionCourseCH: {
    fontSize: 11,
    marginTop: 2,
  },
  projectionGradeSelector: {
    flexDirection: 'row',
    gap: 6,
  },
  projectionGradeBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectionGradeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  projectionResult: {
    marginTop: 16,
    padding: 12,
    borderRadius: 10,
  },
  projectionResultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  projectionResultLabel: {
    fontSize: 13,
  },
  projectionResultValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
    marginRight: 8,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
  courseCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitleArea: {
    flexDirection: 'row',
    flex: 1,
  },
  priorityIndicator: {
    width: 4,
    borderRadius: 2,
    marginRight: 10,
  },
  courseName: {
    fontSize: 15,
    fontWeight: '600',
  },
  courseCode: {
    fontSize: 12,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
  },
  actionBtn: {
    padding: 4,
    marginLeft: 8,
  },
  cardDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 12,
    marginLeft: 4,
  },
  reasonBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  reasonText: {
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 8,
  },
  registerBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10b981',
    marginLeft: 6,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  creditSelector: {
    flexDirection: 'row',
    gap: 10,
  },
  creditBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  creditBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  checkboxLabel: {
    fontSize: 15,
    marginLeft: 10,
  },
  prioritySelector: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 2,
  },
  priorityBtnText: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 4,
  },
  saveBtn: {
    margin: 20,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  registerModalContent: {
    margin: 20,
    borderRadius: 16,
    padding: 20,
  },
  registerModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  registerModalSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  semesterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 10,
    marginBottom: 8,
  },
  semesterOptionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 12,
  },
  cancelBtn: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 8,
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '500',
  },
});