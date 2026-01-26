/**
 * Add Past Semester Screen
 * Simplified input for completed semesters - only needs course name, CH, and grade
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { GRADE_SCALE, getGradePoint, formatGPA } from '../logic/gradeLogic';
import CustomDialog from '../components/CustomDialog';

const GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'];
const CREDIT_OPTIONS = ['1', '2', '3', '4'];

export default function AddPastSemesterScreen({ navigation }) {
  const { addSemester, addCourse } = useGrades();
  const { theme, isDark } = useTheme();
  
  // Dialog states
  const [errorDialog, setErrorDialog] = useState({ visible: false, message: '' });
  const [successDialog, setSuccessDialog] = useState({ visible: false, message: '' });
  
  // Semester info
  const [semesterName, setSemesterName] = useState('');
  const [semesterTerm, setSemesterTerm] = useState('Fall');
  const [semesterYear, setSemesterYear] = useState((new Date().getFullYear() - 1).toString());
  
  // Courses for this semester
  const [courses, setCourses] = useState([
    { id: 1, name: '', creditHours: '3', grade: 'B' }
  ]);
  
  const addEmptyCourse = () => {
    setCourses([
      ...courses,
      { id: Date.now(), name: '', creditHours: '3', grade: 'B' }
    ]);
  };
  
  const removeCourse = (id) => {
    if (courses.length <= 1) {
      setErrorDialog({ visible: true, message: 'You need at least one course' });
      return;
    }
    setCourses(courses.filter(c => c.id !== id));
  };
  
  const updateCourse = (id, field, value) => {
    setCourses(courses.map(c => 
      c.id === id ? { ...c, [field]: value } : c
    ));
  };
  
  // Calculate preview GPA
  const calculatePreviewGPA = () => {
    let totalQualityPoints = 0;
    let totalCredits = 0;
    
    courses.forEach(c => {
      if (c.name.trim()) {
        const ch = parseInt(c.creditHours) || 3;
        const gp = getGradePoint(c.grade);
        totalQualityPoints += gp * ch;
        totalCredits += ch;
      }
    });
    
    return totalCredits > 0 ? totalQualityPoints / totalCredits : 0;
  };
  
  const handleSave = () => {
    // Validate semester name
    if (!semesterName.trim()) {
      setErrorDialog({ visible: true, message: 'Please enter a semester name' });
      return;
    }
    
    // Validate courses
    const validCourses = courses.filter(c => c.name.trim());
    if (validCourses.length === 0) {
      setErrorDialog({ visible: true, message: 'Please add at least one course with a name' });
      return;
    }
    
    // Create semester with isPast flag
    const newSemester = {
      name: semesterName.trim(),
      term: semesterTerm,
      year: parseInt(semesterYear) || new Date().getFullYear(),
      isPast: true,
      isComplete: true,
    };
    
    addSemester(newSemester);
    
    // Need to get the newly created semester ID
    // Since addSemester creates the ID internally, we need to add courses after
    // The semester will be the last one added
    setTimeout(() => {
      // Get the latest state and find our semester
      // For now, we'll navigate back and let user see it
    }, 100);
    
    setSuccessDialog({
      visible: true,
      message: `Added "${semesterName}" with ${validCourses.length} courses.\n\nGPA: ${formatGPA(calculatePreviewGPA())}`,
    });
  };
  
  // This is a workaround - we need to save semester and courses together
  const handleSaveWithCourses = () => {
    if (!semesterName.trim()) {
      setErrorDialog({ visible: true, message: 'Please enter a semester name' });
      return;
    }
    
    const validCourses = courses.filter(c => c.name.trim());
    if (validCourses.length === 0) {
      setErrorDialog({ visible: true, message: 'Please add at least one course' });
      return;
    }
    
    // Prepare courses with isPastCourse flag
    const preparedCourses = validCourses.map(c => ({
      name: c.name.trim(),
      creditHours: parseInt(c.creditHours) || 3,
      grade: c.grade,
      isPastCourse: true,
    }));
    
    // Create semester with courses
    addSemester({
      name: semesterName.trim(),
      term: semesterTerm,
      year: parseInt(semesterYear) || new Date().getFullYear(),
      isPast: true,
      isComplete: true,
      courses: preparedCourses,
    });
    
    setSuccessDialog({
      visible: true,
      message: `"${semesterName}" saved with ${validCourses.length} courses\nSemester GPA: ${formatGPA(previewGPA)}`,
    });
  };
  
  const previewGPA = calculatePreviewGPA();
  const totalCredits = courses.reduce((sum, c) => {
    if (c.name.trim()) return sum + (parseInt(c.creditHours) || 3);
    return sum;
  }, 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Add Past Semester</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Quick entry for completed semesters - just enter course name, credit hours, and final grade
          </Text>
        </View>
        
        {/* Semester Info */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Semester Info</Text>
          
          <TextInput
            style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
            value={semesterName}
            onChangeText={setSemesterName}
            placeholder="e.g., Fall 2024, Semester 3"
            placeholderTextColor={theme.textMuted}
          />
          
          <View style={styles.row}>
            <View style={styles.termContainer}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Term</Text>
              <View style={styles.termButtons}>
                {['Fall', 'Spring', 'Summer'].map(term => (
                  <TouchableOpacity
                    key={term}
                    style={[styles.termBtn, { backgroundColor: theme.bgSecondary }, semesterTerm === term && { backgroundColor: theme.purple }]}
                    onPress={() => setSemesterTerm(term)}
                  >
                    <Text style={[styles.termBtnText, { color: theme.textSecondary }, semesterTerm === term && styles.termBtnTextActive]}>
                      {term}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.yearContainer}>
              <Text style={styles.label}>Year</Text>
              <TextInput
                style={[styles.yearInput, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
                value={semesterYear}
                onChangeText={setSemesterYear}
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
          </View>
        </View>
        
        {/* Preview GPA Card */}
        <View style={[styles.previewCard, isDark ? { backgroundColor: theme.purple } : styles.previewCardLight]}>
          <Text style={styles.previewLabel}>Preview GPA</Text>
          <Text style={styles.previewGPA}>{formatGPA(previewGPA)}</Text>
          <Text style={styles.previewCredits}>{totalCredits} credit hours</Text>
        </View>
        
        {/* Courses */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Courses</Text>
            <TouchableOpacity style={[styles.addCourseBtn, { backgroundColor: theme.primaryBg }]} onPress={addEmptyCourse}>
              <Text style={[styles.addCourseBtnText, { color: theme.primary }]}>+ Add Course</Text>
            </TouchableOpacity>
          </View>
          
          {courses.map((course, index) => (
            <View key={course.id} style={[styles.courseCard, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}>
              <View style={styles.courseHeader}>
                <Text style={[styles.courseNumber, { color: theme.text }]}>Course {index + 1}</Text>
                {courses.length > 1 && (
                  <TouchableOpacity onPress={() => removeCourse(course.id)}>
                    <Text style={[styles.removeBtn, { color: theme.danger }]}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
              
              {/* Course Name */}
              <TextInput
                style={[styles.courseInput, { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }]}
                value={course.name}
                onChangeText={(v) => updateCourse(course.id, 'name', v)}
                placeholder="Course name (e.g., Data Structures)"
                placeholderTextColor={theme.textMuted}
              />
              
              {/* Credit Hours */}
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Credit Hours</Text>
              <View style={styles.optionRow}>
                {CREDIT_OPTIONS.map(ch => (
                  <TouchableOpacity
                    key={ch}
                    style={[styles.optionBtn, { backgroundColor: theme.bg }, course.creditHours === ch && { backgroundColor: theme.purple }]}
                    onPress={() => updateCourse(course.id, 'creditHours', ch)}
                  >
                    <Text style={[styles.optionBtnText, { color: theme.textSecondary }, course.creditHours === ch && styles.optionBtnTextActive]}>
                      {ch}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Grade */}
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Final Grade</Text>
              <View style={styles.gradeRow}>
                {GRADE_OPTIONS.map(g => (
                  <TouchableOpacity
                    key={g}
                    style={[
                      styles.gradeBtn,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                      course.grade === g && styles.gradeBtnActive,
                      course.grade === g && { backgroundColor: getGradeColor(g), borderColor: getGradeColor(g) }
                    ]}
                    onPress={() => updateCourse(course.id, 'grade', g)}
                  >
                    <Text style={[
                      styles.gradeBtnText,
                      { color: theme.textSecondary },
                      course.grade === g && styles.gradeBtnTextActive
                    ]}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Course Preview */}
              {course.name.trim() && (
                <View style={[styles.coursePreview, { backgroundColor: theme.bg }]}>
                  <Text style={[styles.coursePreviewText, { color: theme.textSecondary }]}>
                    {course.name} • {course.creditHours} CH • Grade: {course.grade} ({getGradePoint(course.grade).toFixed(1)} GP)
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
      
      {/* Save Button */}
      <View style={[styles.footer, { backgroundColor: theme.bg, borderTopColor: theme.border }]}>
        <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: theme.bgSecondary }]} onPress={() => navigation.goBack()}>
          <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.success }]} onPress={handleSaveWithCourses}>
          <Text style={styles.saveBtnText}>Save Semester</Text>
        </TouchableOpacity>
      </View>

      {/* Error Dialog */}
      <CustomDialog
        visible={errorDialog.visible}
        title="Error"
        message={errorDialog.message}
        onCancel={() => setErrorDialog({ visible: false, message: '' })}
        onConfirm={() => setErrorDialog({ visible: false, message: '' })}
        confirmText="OK"
        confirmColor={theme.purple}
        showCancel={false}
        icon="⚠️"
      />

      {/* Success Dialog */}
      <CustomDialog
        visible={successDialog.visible}
        title="✅ Semester Added!"
        message={successDialog.message}
        onCancel={() => {
          setSuccessDialog({ visible: false, message: '' });
          navigation.goBack();
        }}
        onConfirm={() => {
          setSuccessDialog({ visible: false, message: '' });
          navigation.goBack();
        }}
        confirmText="Great!"
        confirmColor={theme.success}
        showCancel={false}
        icon="🎉"
      />
    </View>
  );
}

function getGradeColor(grade) {
  const colors = {
    'A': '#10b981', 'A-': '#34d399',
    'B+': '#3b82f6', 'B': '#60a5fa', 'B-': '#93c5fd',
    'C+': '#f59e0b', 'C': '#fbbf24', 'C-': '#fcd34d',
    'D+': '#f97316', 'D': '#fb923c',
    'F': '#ef4444'
  };
  return colors[grade] || '#9ca3af';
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
    paddingBottom: 100,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#334155',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  termContainer: {
    flex: 2,
  },
  yearContainer: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 8,
  },
  termButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  termBtn: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  termBtnActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  termBtnText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  termBtnTextActive: {
    color: '#fff',
  },
  yearInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    textAlign: 'center',
  },
  previewCard: {
    backgroundColor: '#4f46e5',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  previewCardLight: {
    backgroundColor: '#6366f1',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  previewLabel: {
    fontSize: 12,
    color: '#c7d2fe',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewGPA: {
    fontSize: 48,
    fontWeight: '800',
    color: '#fff',
    marginVertical: 4,
  },
  previewCredits: {
    fontSize: 14,
    color: '#c7d2fe',
  },
  addCourseBtn: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addCourseBtnText: {
    color: '#4f46e5',
    fontWeight: '600',
    fontSize: 14,
  },
  courseCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  courseNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4f46e5',
  },
  removeBtn: {
    fontSize: 18,
    color: '#ef4444',
    fontWeight: '600',
  },
  courseInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
    fontWeight: '500',
  },
  optionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  optionBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  optionBtnActive: {
    backgroundColor: '#4f46e5',
  },
  optionBtnText: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '600',
  },
  optionBtnTextActive: {
    color: '#fff',
  },
  gradeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  gradeBtn: {
    minWidth: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  gradeBtnActive: {
    backgroundColor: '#4f46e5',
  },
  gradeBtnText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  gradeBtnTextActive: {
    color: '#fff',
  },
  coursePreview: {
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 10,
    marginTop: 4,
  },
  coursePreviewText: {
    fontSize: 13,
    color: '#166534',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  saveBtn: {
    flex: 2,
    backgroundColor: '#4f46e5',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
