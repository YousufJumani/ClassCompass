/**
 * What-If Simulator Screen
 * Simulate CGPA with hypothetical course grades
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { 
  simulateCGPA, 
  formatGPA, 
  getGradeColor,
  getGradePoint,
  GRADE_SCALE,
} from '../logic/gradeLogic';
import CustomDialog from '../components/CustomDialog';

export default function WhatIfSimulatorScreen({ navigation }) {
  const { state, saveSimulation } = useGrades();
  const { theme, isDark } = useTheme();
  const { computed } = state;
  
  const [currentCGPA, setCurrentCGPA] = useState(computed.cgpa?.toString() || '');
  const [completedCredits, setCompletedCredits] = useState(computed.totalCredits?.toString() || '');
  const [courses, setCourses] = useState([
    { id: '1', name: 'Course 1', creditHours: '3', expectedGrade: 'B' },
    { id: '2', name: 'Course 2', creditHours: '3', expectedGrade: 'B' },
    { id: '3', name: 'Course 3', creditHours: '3', expectedGrade: 'B' },
    { id: '4', name: 'Course 4', creditHours: '4', expectedGrade: 'B' },
    { id: '5', name: 'Course 5', creditHours: '3', expectedGrade: 'B' },
  ]);
  
  // Dialog states
  const [errorDialog, setErrorDialog] = useState({ visible: false, message: '' });
  
  // Simulation result
  const simulation = useMemo(() => {
    const cCGPA = parseFloat(currentCGPA) || 0;
    const cCredits = parseFloat(completedCredits) || 0;
    
    const hypotheticalCourses = courses
      .filter(c => c.creditHours && c.expectedGrade)
      .map(c => ({
        name: c.name,
        creditHours: parseInt(c.creditHours) || 0,
        expectedGrade: c.expectedGrade,
      }));
    
    if (hypotheticalCourses.length === 0) return null;
    
    return simulateCGPA({
      currentCGPA: cCGPA,
      completedCredits: cCredits,
      hypotheticalCourses,
    });
  }, [currentCGPA, completedCredits, courses]);

  const addCourse = () => {
    const newId = Date.now().toString();
    setCourses([...courses, { id: newId, name: `Course ${courses.length + 1}`, creditHours: '3', expectedGrade: 'C' }]);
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

  const setAllGrades = (grade) => {
    setCourses(courses.map(c => ({ ...c, expectedGrade: grade })));
  };

  const totalUpcomingCredits = courses.reduce((sum, c) => sum + (parseInt(c.creditHours) || 0), 0);

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>What-If Simulator</Text>
        <Text style={styles.subtitle}>
          See how different grades would affect your CGPA
        </Text>

        {/* Current State */}
        <View style={styles.currentCard}>
          <View style={styles.currentRow}>
            <View style={styles.currentItem}>
              <Text style={styles.currentLabel}>Current CGPA</Text>
              <TextInput
                style={styles.currentInput}
                value={currentCGPA}
                onChangeText={setCurrentCGPA}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#9ca3af"
              />
            </View>
            <View style={styles.currentItem}>
              <Text style={styles.currentLabel}>Credits Done</Text>
              <TextInput
                style={styles.currentInput}
                value={completedCredits}
                onChangeText={setCompletedCredits}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#9ca3af"
              />
            </View>
          </View>
        </View>

        {/* CGPA Scenarios */}
        {simulation && (
          <View style={styles.scenariosCard}>
            <Text style={styles.scenariosTitle}>Projected CGPA</Text>
            
            <View style={styles.mainProjection}>
              <Text style={styles.mainProjectionLabel}>With Selected Grades</Text>
              <Text style={[styles.mainProjectionValue, { color: simulation.cgpaChange >= 0 ? '#10b981' : '#ef4444' }]}>
                {formatGPA(simulation.simulatedCGPA)}
              </Text>
              <Text style={[styles.changeText, { color: simulation.cgpaChange >= 0 ? '#10b981' : '#ef4444' }]}>
                {simulation.cgpaChange >= 0 ? '↑' : '↓'} {Math.abs(simulation.cgpaChange).toFixed(2)}
              </Text>
            </View>
            
            <View style={styles.scenariosRow}>
              <View style={[styles.scenarioBox, { backgroundColor: '#f0fdf4' }]}>
                <Text style={styles.scenarioLabel}>Best Case</Text>
                <Text style={styles.scenarioSubLabel}>(All A's)</Text>
                <Text style={[styles.scenarioValue, { color: '#10b981' }]}>
                  {formatGPA(simulation.scenarios.best)}
                </Text>
              </View>
              
              <View style={[styles.scenarioBox, { backgroundColor: '#fef3c7' }]}>
                <Text style={styles.scenarioLabel}>Current</Text>
                <Text style={styles.scenarioSubLabel}>(Selected)</Text>
                <Text style={[styles.scenarioValue, { color: '#f59e0b' }]}>
                  {formatGPA(simulation.scenarios.realistic)}
                </Text>
              </View>
              
              <View style={[styles.scenarioBox, { backgroundColor: '#fef2f2' }]}>
                <Text style={styles.scenarioLabel}>Worst Case</Text>
                <Text style={styles.scenarioSubLabel}>(All F's)</Text>
                <Text style={[styles.scenarioValue, { color: '#ef4444' }]}>
                  {formatGPA(simulation.scenarios.worst)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Quick Set All Grades */}
        <View style={styles.quickSetCard}>
          <Text style={styles.quickSetTitle}>Set All Grades To:</Text>
          <View style={styles.quickSetBtns}>
            {['A', 'B', 'C', 'D', 'F'].map((grade) => (
              <TouchableOpacity
                key={grade}
                style={[styles.quickSetBtn, { borderColor: getGradeColor(grade) }]}
                onPress={() => setAllGrades(grade)}
              >
                <Text style={[styles.quickSetBtnText, { color: getGradeColor(grade) }]}>
                  {grade}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Courses List */}
        <View style={styles.coursesHeader}>
          <Text style={styles.coursesTitle}>
            Upcoming Courses ({totalUpcomingCredits} credits)
          </Text>
          <TouchableOpacity style={styles.addCourseBtn} onPress={addCourse}>
            <Text style={styles.addCourseBtnText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {courses.map((course, index) => (
          <View key={course.id} style={styles.courseCard}>
            <View style={styles.courseHeader}>
              <TextInput
                style={styles.courseNameInput}
                value={course.name}
                onChangeText={(value) => updateCourse(course.id, 'name', value)}
                placeholder="Course Name"
                placeholderTextColor="#9ca3af"
              />
              <TouchableOpacity 
                style={styles.removeCourseBtn}
                onPress={() => removeCourse(course.id)}
              >
                <Text style={styles.removeCourseBtnText}>×</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.courseBody}>
              {/* Credit Hours */}
              <View style={styles.creditSelector}>
                <Text style={styles.creditLabel}>Credits</Text>
                <View style={styles.creditBtns}>
                  {['1', '2', '3', '4'].map((ch) => (
                    <TouchableOpacity
                      key={ch}
                      style={[
                        styles.creditBtn,
                        course.creditHours === ch && styles.creditBtnActive,
                      ]}
                      onPress={() => updateCourse(course.id, 'creditHours', ch)}
                    >
                      <Text style={[
                        styles.creditBtnText,
                        course.creditHours === ch && styles.creditBtnTextActive,
                      ]}>
                        {ch}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              {/* Grade Selector */}
              <View style={styles.gradeSelector}>
                <Text style={styles.gradeLabel}>Expected Grade</Text>
                <View style={styles.gradeBtns}>
                  {['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'].map((grade) => (
                    <TouchableOpacity
                      key={grade}
                      style={[
                        styles.gradeBtn,
                        course.expectedGrade === grade && [styles.gradeBtnActive, { backgroundColor: getGradeColor(grade) }],
                      ]}
                      onPress={() => updateCourse(course.id, 'expectedGrade', grade)}
                    >
                      <Text style={[
                        styles.gradeBtnText,
                        course.expectedGrade === grade && styles.gradeBtnTextActive,
                      ]}>
                        {grade}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              {/* Grade Point Info */}
              <View style={styles.gradePointInfo}>
                <Text style={styles.gradePointText}>
                  Quality Points: <Text style={styles.gradePointValue}>
                    {getGradePoint(course.expectedGrade)} × {course.creditHours || 0} = {(getGradePoint(course.expectedGrade) * (parseInt(course.creditHours) || 0)).toFixed(1)}
                  </Text>
                </Text>
              </View>
            </View>
          </View>
        ))}

        {/* Summary */}
        {simulation && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Calculation Summary</Text>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Previous Quality Points</Text>
              <Text style={styles.summaryValue}>
                {((parseFloat(currentCGPA) || 0) * (parseFloat(completedCredits) || 0)).toFixed(1)}
              </Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>New Quality Points</Text>
              <Text style={styles.summaryValue}>
                +{simulation.courseResults.reduce((sum, c) => sum + c.qualityPoints, 0).toFixed(1)}
              </Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Credits</Text>
              <Text style={styles.summaryValue}>
                {(parseFloat(completedCredits) || 0) + totalUpcomingCredits}
              </Text>
            </View>
            
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <Text style={styles.summaryTotalLabel}>Final CGPA</Text>
              <Text style={styles.summaryTotalValue}>
                {formatGPA(simulation.simulatedCGPA)}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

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
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    marginBottom: 20,
  },
  
  // Current Card
  currentCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  currentRow: {
    flexDirection: 'row',
    gap: 12,
  },
  currentItem: {
    flex: 1,
  },
  currentLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 6,
  },
  currentInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  
  // Scenarios Card
  scenariosCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  scenariosTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 12,
  },
  mainProjection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  mainProjectionLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 4,
  },
  mainProjectionValue: {
    fontSize: 56,
    fontWeight: '800',
  },
  changeText: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  scenariosRow: {
    flexDirection: 'row',
    gap: 10,
  },
  scenarioBox: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  scenarioLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  scenarioSubLabel: {
    fontSize: 10,
    color: '#94a3b8',
    marginBottom: 4,
  },
  scenarioValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  
  // Quick Set Card
  quickSetCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  quickSetTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 10,
  },
  quickSetBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  quickSetBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
  },
  quickSetBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  
  // Courses Header
  coursesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  coursesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  addCourseBtn: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addCourseBtnText: {
    color: '#4f46e5',
    fontWeight: '600',
    fontSize: 14,
  },
  
  // Course Card
  courseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  courseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  courseNameInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  removeCourseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeCourseBtnText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ef4444',
    marginTop: -2,
  },
  courseBody: {
    padding: 12,
  },
  creditSelector: {
    marginBottom: 12,
  },
  creditLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 6,
  },
  creditBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  creditBtn: {
    width: 44,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  creditBtnActive: {
    backgroundColor: '#4f46e5',
  },
  creditBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  creditBtnTextActive: {
    color: '#fff',
  },
  gradeSelector: {
    marginBottom: 10,
  },
  gradeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 6,
  },
  gradeBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  gradeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  gradeBtnActive: {
  },
  gradeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  gradeBtnTextActive: {
    color: '#fff',
  },
  gradePointInfo: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 10,
  },
  gradePointText: {
    fontSize: 13,
    color: '#64748b',
  },
  gradePointValue: {
    fontWeight: '700',
    color: '#1e293b',
  },
  
  // Summary Card
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  summaryTotal: {
    borderBottomWidth: 0,
    paddingTop: 12,
    marginTop: 4,
    borderTopWidth: 2,
    borderTopColor: '#e2e8f0',
  },
  summaryTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  summaryTotalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#4f46e5',
  },
});
