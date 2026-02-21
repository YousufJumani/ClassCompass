/**
 * Future Semester Planner Screen
 * Plan multiple future semesters and see projected CGPA trajectory
 */

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { formatGPA, getGradeColor
} from '../logic/gradeLogic';
import {
  getGradePoint,
} from '../logic/cgpaPlanner';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TOTAL_DEGREE_CREDITS = 136; // NED typical
const GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'];
const STORAGE_KEY = '@future_planner_data';

const DEFAULT_SEMESTERS = [
  {
    id: 'future_1',
    name: 'Semester 1',
    courses: [
      { id: 'f1_1', name: 'Course 1', creditHours: 3, expectedGrade: 'B', isBacklog: false },
      { id: 'f1_2', name: 'Course 2', creditHours: 3, expectedGrade: 'B', isBacklog: false },
      { id: 'f1_3', name: 'Course 3', creditHours: 3, expectedGrade: 'B', isBacklog: false },
      { id: 'f1_4', name: 'Course 4', creditHours: 4, expectedGrade: 'B', isBacklog: false },
      { id: 'f1_5', name: 'Course 5', creditHours: 3, expectedGrade: 'B', isBacklog: false },
    ],
  },
];

export default function FuturePlannerScreen({ navigation }) {
  const { state } = useGrades();
  const { theme, isDark } = useTheme();
  
  // Loading state
  const [isLoaded, setIsLoaded] = useState(false);
  
  // Future semesters state - courses now have isBacklog flag
  const [futureSemesters, setFutureSemesters] = useState(DEFAULT_SEMESTERS);
  
  const [targetCGPA, setTargetCGPA] = useState('3.0');
  
  // Load saved data on mount
  useEffect(() => {
    const loadSavedData = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const data = JSON.parse(saved);
          if (data.futureSemesters && data.futureSemesters.length > 0) {
            setFutureSemesters(data.futureSemesters);
          }
          if (data.targetCGPA) {
            setTargetCGPA(data.targetCGPA);
          }
        }
      } catch (error) {
        console.log('Error loading planner data:', error);
      } finally {
        setIsLoaded(true);
      }
    };
    loadSavedData();
  }, []);
  
  // Save data whenever it changes
  useEffect(() => {
    if (!isLoaded) return; // Don't save until initial load is complete
    
    const saveData = async () => {
      try {
        const data = {
          futureSemesters,
          targetCGPA,
          lastUpdated: new Date().toISOString(),
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (error) {
        console.log('Error saving planner data:', error);
      }
    };
    saveData();
  }, [futureSemesters, targetCGPA, isLoaded]);
  const [activeTab, setActiveTab] = useState('plan'); // plan, analysis, ceiling
  const [showAddSemesterModal, setShowAddSemesterModal] = useState(false);
  const [selectedSemesterIndex, setSelectedSemesterIndex] = useState(0);
  const [showBacklogPicker, setShowBacklogPicker] = useState(false);
  
  // Get available backlog courses (D/F grades that can be repeated)
  const backlogCourses = useMemo(() => {
    const backlogs = [];
    
    // From state.backlogCourses
    for (const backlog of state.backlogCourses || []) {
      if (!backlog.isImproved) {
        backlogs.push({
          id: backlog.id,
          originalCourseId: backlog.originalCourseId || backlog.id,
          name: backlog.courseName || backlog.name,
          creditHours: backlog.creditHours || 3,
          originalGrade: backlog.originalGrade || 'F',
          originalGP: getGradePoint(backlog.originalGrade || 'F'),
          semesterName: backlog.semesterName || 'Unknown',
        });
      }
    }
    
    // Also find D/F grades from completed courses
    const pastSemesters = state.semesters.filter(s => s.isPast);
    for (const sem of pastSemesters) {
      for (const course of sem.courses || []) {
        const grade = course.finalGrade || 'F';
        const gp = getGradePoint(grade);
        if (gp <= 1.0) { // D or F
          const alreadyInBacklogs = backlogs.some(b => 
            b.originalCourseId === course.id || b.name === course.name
          );
          if (!alreadyInBacklogs) {
            backlogs.push({
              id: `backlog_${course.id}`,
              originalCourseId: course.id,
              name: course.name,
              creditHours: course.creditHours || 3,
              originalGrade: grade,
              originalGP: gp,
              semesterName: sem.name,
            });
          }
        }
      }
    }
    
    return backlogs;
  }, [state.backlogCourses, state.semesters]);
  
  // Run full simulation with proper backlog handling
  const simulation = useMemo(() => {
    const completedCourses = [];
    const pastSemesters = state.semesters.filter(s => s.isPast);
    
    for (const sem of pastSemesters) {
      for (const course of sem.courses || []) {
        completedCourses.push({
          id: course.id,
          name: course.name,
          creditHours: course.creditHours || 3,
          finalGrade: course.finalGrade || 'F',
          finalGradePoint: course.finalGradePoint ?? getGradePoint(course.finalGrade || 'F'),
          grade: course.finalGrade || 'F',
        });
      }
    }
    
    // Calculate initial state
    let totalCredits = 0;
    let totalQP = 0;
    for (const c of completedCourses) {
      totalCredits += c.creditHours;
      totalQP += c.creditHours * (c.finalGradePoint ?? getGradePoint(c.finalGrade || 'F'));
    }
    const initialCGPA = totalCredits > 0 ? totalQP / totalCredits : 0;
    
    // Process future semesters with backlog handling
    let runningCredits = totalCredits;
    let runningQP = totalQP;
    const semesterResults = [];
    let backlogQPGain = 0;
    let backlogCount = 0;
    
    for (const semester of futureSemesters) {
      const semesterStartCGPA = runningCredits > 0 ? runningQP / runningCredits : 0;
      let semNewCredits = 0;
      let semNewQP = 0;
      
      for (const course of semester.courses) {
        const newGP = getGradePoint(course.expectedGrade);
        
        if (course.isBacklog) {
          // BACKLOG: Only add QP difference, NO credits added
          const oldGP = course.originalGP || 0;
          const qpDiff = (newGP - oldGP) * course.creditHours;
          if (qpDiff > 0) {
            runningQP += qpDiff;
            backlogQPGain += qpDiff;
            backlogCount++;
          }
          // Note: Credits stay the same for backlogs
        } else {
          // NEW COURSE: Add both credits and QP
          runningCredits += course.creditHours;
          runningQP += course.creditHours * newGP;
          semNewCredits += course.creditHours;
          semNewQP += course.creditHours * newGP;
        }
      }
      
      const semesterEndCGPA = runningCredits > 0 ? runningQP / runningCredits : 0;
      const semesterGPA = semNewCredits > 0 ? semNewQP / semNewCredits : 0;
      
      semesterResults.push({
        name: semester.name,
        courses: semester.courses.length,
        credits: semNewCredits,
        semesterGPA,
        cumulativeCGPA: semesterEndCGPA,
        cgpaChange: semesterEndCGPA - semesterStartCGPA,
      });
    }
    
    const projectedCGPA = runningCredits > 0 ? runningQP / runningCredits : 0;
    const remainingCredits = Math.max(0, TOTAL_DEGREE_CREDITS - runningCredits);
    
    // Calculate ceiling (all A in remaining)
    const ceilingQP = runningQP + (remainingCredits * 4.0);
    const ceilingCredits = runningCredits + remainingCredits;
    const maxPossibleCGPA = ceilingCredits > 0 ? ceilingQP / ceilingCredits : 0;
    
    // Scenarios for remaining credits
    const scenarios = {};
    for (const grade of ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C']) {
      const gp = getGradePoint(grade);
      const scenarioQP = runningQP + (remainingCredits * gp);
      const scenarioCGPA = ceilingCredits > 0 ? scenarioQP / ceilingCredits : 0;
      scenarios[grade] = {
        projectedCGPA: scenarioCGPA,
        cgpaChange: scenarioCGPA - projectedCGPA,
      };
    }
    
    // Target analysis
    const target = parseFloat(targetCGPA) || 3.0;
    let targetAnalysis = null;
    if (remainingCredits > 0) {
      const totalQPNeeded = target * ceilingCredits;
      const additionalQPNeeded = totalQPNeeded - runningQP;
      const requiredGPA = additionalQPNeeded / remainingCredits;
      const isAchievable = requiredGPA <= 4.0 && requiredGPA >= 0;
      targetAnalysis = {
        requiredGPA: Math.max(0, requiredGPA),
        isAchievable,
        message: isAchievable
          ? `Need ${requiredGPA.toFixed(2)} GPA in remaining ${remainingCredits} credits`
          : `Target not achievable. Max: ${maxPossibleCGPA.toFixed(3)}`,
      };
    }
    
    return {
      initial: { cgpa: initialCGPA, credits: totalCredits },
      afterPlanned: { cgpa: projectedCGPA, credits: runningCredits },
      semesterResults,
      remaining: { credits: remainingCredits },
      ceiling: { maxPossibleCGPA, potentialGain: maxPossibleCGPA - projectedCGPA },
      scenarios,
      targetAnalysis,
      backlogImpact: { qpGain: backlogQPGain, count: backlogCount },
      summary: {
        creditsCompleted: totalCredits,
        creditsPlanned: runningCredits - totalCredits,
        creditsRemaining: remainingCredits,
        totalDegreeCredits: TOTAL_DEGREE_CREDITS,
      },
    };
  }, [state.semesters, futureSemesters, targetCGPA]);
  
  // Add new future semester
  const addFutureSemester = () => {
    const newId = `future_${Date.now()}`;
    const newSemester = {
      id: newId,
      name: `Semester ${futureSemesters.length + 1}`,
      courses: [
        { id: `${newId}_1`, name: 'Course 1', creditHours: 3, expectedGrade: 'B' },
        { id: `${newId}_2`, name: 'Course 2', creditHours: 3, expectedGrade: 'B' },
        { id: `${newId}_3`, name: 'Course 3', creditHours: 3, expectedGrade: 'B' },
      ],
    };
    setFutureSemesters([...futureSemesters, newSemester]);
    setSelectedSemesterIndex(futureSemesters.length);
    setShowAddSemesterModal(false);
  };
  
  // Remove semester
  const removeSemester = (index) => {
    if (futureSemesters.length <= 1) return;
    const newSemesters = futureSemesters.filter((_, i) => i !== index);
    setFutureSemesters(newSemesters);
    if (selectedSemesterIndex >= newSemesters.length) {
      setSelectedSemesterIndex(newSemesters.length - 1);
    }
  };
  
  // Add course to semester
  const addCourse = (semesterIndex) => {
    const sem = futureSemesters[semesterIndex];
    const newCourse = {
      id: `${sem.id}_${Date.now()}`,
      name: `Course ${sem.courses.length + 1}`,
      creditHours: 3,
      expectedGrade: 'B',
      isBacklog: false,
    };
    
    const newSemesters = [...futureSemesters];
    newSemesters[semesterIndex] = {
      ...sem,
      courses: [...sem.courses, newCourse],
    };
    setFutureSemesters(newSemesters);
  };
  
  // Add backlog course to semester
  const addBacklogCourse = (backlog) => {
    const sem = futureSemesters[selectedSemesterIndex];
    // Check if already added to any semester
    const alreadyAdded = futureSemesters.some(s => 
      s.courses.some(c => c.isBacklog && c.originalCourseId === backlog.originalCourseId)
    );
    if (alreadyAdded) {
      setShowBacklogPicker(false);
      return;
    }
    
    const newCourse = {
      id: `backlog_${Date.now()}`,
      name: backlog.name,
      creditHours: backlog.creditHours,
      expectedGrade: 'B', // Default expected grade
      isBacklog: true,
      originalCourseId: backlog.originalCourseId,
      originalGrade: backlog.originalGrade,
      originalGP: backlog.originalGP,
      semesterName: backlog.semesterName,
    };
    
    const newSemesters = [...futureSemesters];
    newSemesters[selectedSemesterIndex] = {
      ...sem,
      courses: [...sem.courses, newCourse],
    };
    setFutureSemesters(newSemesters);
    setShowBacklogPicker(false);
  };
  
  // Get available backlogs (not yet added to any future semester)
  const availableBacklogs = useMemo(() => {
    const addedBacklogIds = new Set();
    futureSemesters.forEach(sem => {
      sem.courses.forEach(c => {
        if (c.isBacklog && c.originalCourseId) {
          addedBacklogIds.add(c.originalCourseId);
        }
      });
    });
    return backlogCourses.filter(b => !addedBacklogIds.has(b.originalCourseId));
  }, [backlogCourses, futureSemesters]);
  
  // Remove course
  const removeCourse = (semesterIndex, courseIndex) => {
    const sem = futureSemesters[semesterIndex];
    if (sem.courses.length <= 1) return;
    
    const newSemesters = [...futureSemesters];
    newSemesters[semesterIndex] = {
      ...sem,
      courses: sem.courses.filter((_, i) => i !== courseIndex),
    };
    setFutureSemesters(newSemesters);
  };
  
  // Update course
  const updateCourse = (semesterIndex, courseIndex, field, value) => {
    const newSemesters = [...futureSemesters];
    newSemesters[semesterIndex].courses[courseIndex] = {
      ...newSemesters[semesterIndex].courses[courseIndex],
      [field]: value,
    };
    setFutureSemesters(newSemesters);
  };
  
  // Set all grades in semester
  const setAllGrades = (semesterIndex, grade) => {
    const newSemesters = [...futureSemesters];
    newSemesters[semesterIndex].courses = newSemesters[semesterIndex].courses.map(c => ({
      ...c,
      expectedGrade: grade,
    }));
    setFutureSemesters(newSemesters);
  };
  
  // Calculate semester stats (only count new courses for credits, backlogs for QP gain)
  const getSemesterStats = (semester) => {
    const newCourses = semester.courses.filter(c => !c.isBacklog);
    const backlogCourses = semester.courses.filter(c => c.isBacklog);
    
    const newCredits = newCourses.reduce((sum, c) => sum + c.creditHours, 0);
    const newQP = newCourses.reduce((sum, c) => sum + (c.creditHours * getGradePoint(c.expectedGrade)), 0);
    const newGPA = newCredits > 0 ? newQP / newCredits : 0;
    
    // Backlog QP gain (only positive difference)
    let backlogQPGain = 0;
    for (const c of backlogCourses) {
      const newGP = getGradePoint(c.expectedGrade);
      const oldGP = c.originalGP || 0;
      const diff = (newGP - oldGP) * c.creditHours;
      if (diff > 0) backlogQPGain += diff;
    }
    
    return { 
      totalCredits: newCredits, 
      gpa: newGPA, 
      backlogCount: backlogCourses.length,
      backlogQPGain,
    };
  };

  const selectedSemester = futureSemesters[selectedSemesterIndex];
  const selectedStats = selectedSemester ? getSemesterStats(selectedSemester) : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Future Planner</Text>
        <View style={{ width: 40 }} />
      </View>
      
      {/* CGPA Summary Bar */}
      <View style={[styles.summaryBar, { backgroundColor: isDark ? '#1e293b' : '#4f46e5' }]}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Current</Text>
          <Text style={styles.summaryValue}>{simulation?.initial?.cgpa?.toFixed(2) || '0.00'}</Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.5)" />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Projected</Text>
          <Text style={[styles.summaryValue, { color: '#4ade80' }]}>
            {simulation?.afterPlanned?.cgpa?.toFixed(2) || '0.00'}
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.5)" />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Maximum</Text>
          <Text style={[styles.summaryValue, { color: '#fbbf24' }]}>
            {simulation?.ceiling?.maxPossibleCGPA?.toFixed(2) || '4.00'}
          </Text>
        </View>
      </View>
      
      {/* Tabs */}
      <View style={[styles.tabs, { backgroundColor: theme.card }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'plan' && styles.tabActive]}
          onPress={() => setActiveTab('plan')}
        >
          <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'plan' && styles.tabTextActive]}>
            📅 Plan
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'analysis' && styles.tabActive]}
          onPress={() => setActiveTab('analysis')}
        >
          <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'analysis' && styles.tabTextActive]}>
            📊 Analysis
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'ceiling' && styles.tabActive]}
          onPress={() => setActiveTab('ceiling')}
        >
          <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'ceiling' && styles.tabTextActive]}>
            🎯 Targets
          </Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* PLAN TAB */}
        {activeTab === 'plan' && (
          <>
            {/* Semester Selector */}
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.semesterSelector}
              contentContainerStyle={styles.semesterSelectorContent}
            >
              {futureSemesters.map((sem, index) => {
                const stats = getSemesterStats(sem);
                return (
                  <TouchableOpacity
                    key={sem.id}
                    style={[
                      styles.semesterTab,
                      { backgroundColor: theme.card, borderColor: theme.border },
                      selectedSemesterIndex === index && { borderColor: '#6366f1', backgroundColor: isDark ? '#1e1b4b' : '#eef2ff' },
                    ]}
                    onPress={() => setSelectedSemesterIndex(index)}
                  >
                    <Text style={[styles.semesterTabName, { color: theme.text }]}>{sem.name}</Text>
                    <Text style={[styles.semesterTabStats, { color: theme.textMuted }]}>
                      {stats.totalCredits} CH • {stats.gpa.toFixed(2)} GPA
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={[styles.addSemesterBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                onPress={addFutureSemester}
              >
                <Ionicons name="add" size={24} color="#6366f1" />
              </TouchableOpacity>
            </ScrollView>
            
            {/* Selected Semester Header */}
            {selectedSemester && (
              <View style={[styles.selectedSemesterHeader, { backgroundColor: theme.card }]}>
                <View>
                  <TextInput
                    style={[styles.semesterNameInput, { color: theme.text }]}
                    value={selectedSemester.name}
                    onChangeText={(text) => {
                      const newSemesters = [...futureSemesters];
                      newSemesters[selectedSemesterIndex].name = text;
                      setFutureSemesters(newSemesters);
                    }}
                    placeholder="Semester Name"
                    placeholderTextColor={theme.textMuted}
                  />
                  <Text style={[styles.semesterMeta, { color: theme.textSecondary }]}>
                    {selectedStats?.totalCredits} credits • GPA: {selectedStats?.gpa.toFixed(2)}
                    {selectedStats?.backlogCount > 0 && (
                      <Text style={{ color: '#f59e0b' }}> • {selectedStats.backlogCount} backlog{selectedStats.backlogCount > 1 ? 's' : ''}</Text>
                    )}
                  </Text>
                </View>
                <View style={styles.semesterActions}>
                  <TouchableOpacity
                    style={[styles.quickGradeBtn, { backgroundColor: '#dcfce7' }]}
                    onPress={() => setAllGrades(selectedSemesterIndex, 'A')}
                  >
                    <Text style={{ color: '#16a34a', fontWeight: '700' }}>All A</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.quickGradeBtn, { backgroundColor: '#dbeafe' }]}
                    onPress={() => setAllGrades(selectedSemesterIndex, 'B')}
                  >
                    <Text style={{ color: '#2563eb', fontWeight: '700' }}>All B</Text>
                  </TouchableOpacity>
                  {futureSemesters.length > 1 && (
                    <TouchableOpacity
                      style={[styles.deleteSemBtn, { backgroundColor: '#fee2e2' }]}
                      onPress={() => removeSemester(selectedSemesterIndex)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
            
            {/* Courses List */}
            {selectedSemester?.courses.map((course, courseIndex) => (
              <View key={course.id} style={[
                styles.courseCard, 
                { backgroundColor: theme.card, borderColor: theme.border },
                course.isBacklog && { borderColor: '#f59e0b', borderWidth: 2 },
              ]}>
                <View style={[styles.courseHeader, { borderBottomColor: theme.border }]}>
                  {course.isBacklog ? (
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.courseNameInput, { color: theme.text }]}>{course.name}</Text>
                        <View style={styles.backlogBadge}>
                          <Text style={styles.backlogBadgeText}>REPEAT</Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                        Original: {course.originalGrade} ({course.semesterName})
                      </Text>
                    </View>
                  ) : (
                    <TextInput
                      style={[styles.courseNameInput, { color: theme.text }]}
                      value={course.name}
                      onChangeText={(v) => updateCourse(selectedSemesterIndex, courseIndex, 'name', v)}
                      placeholder="Course Name"
                      placeholderTextColor={theme.textMuted}
                    />
                  )}
                  <TouchableOpacity
                    style={styles.removeCourseBtn}
                    onPress={() => removeCourse(selectedSemesterIndex, courseIndex)}
                  >
                    <Text style={styles.removeCourseBtnText}>×</Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.courseBody}>
                  {/* Credit Hours - disabled for backlogs */}
                  <View style={styles.creditRow}>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Credits</Text>
                    <View style={styles.creditBtns}>
                      {[1, 2, 3, 4].map((ch) => (
                        <TouchableOpacity
                          key={ch}
                          style={[
                            styles.creditBtn,
                            { backgroundColor: theme.bgSecondary },
                            course.creditHours === ch && { backgroundColor: course.isBacklog ? '#f59e0b' : '#6366f1' },
                          ]}
                          onPress={() => !course.isBacklog && updateCourse(selectedSemesterIndex, courseIndex, 'creditHours', ch)}
                          disabled={course.isBacklog}
                        >
                          <Text style={[
                            styles.creditBtnText,
                            { color: theme.textSecondary },
                            course.creditHours === ch && { color: '#fff' },
                          ]}>{ch}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                  
                  {/* Grade Selector */}
                  <View style={styles.gradeRow}>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Grade</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.gradeBtns}>
                        {GRADE_OPTIONS.map((g) => (
                          <TouchableOpacity
                            key={g}
                            style={[
                              styles.gradeBtn,
                              { backgroundColor: theme.bgSecondary },
                              course.expectedGrade === g && { backgroundColor: getGradeColor(g) },
                            ]}
                            onPress={() => updateCourse(selectedSemesterIndex, courseIndex, 'expectedGrade', g)}
                          >
                            <Text style={[
                              styles.gradeBtnText,
                              { color: theme.textSecondary },
                              course.expectedGrade === g && { color: '#fff' },
                            ]}>{g}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                  
                  {/* Quality Points - show different info for backlogs */}
                  <View style={[styles.qpRow, { backgroundColor: course.isBacklog ? '#fef3c7' : theme.bgSecondary }]}>
                    {course.isBacklog ? (
                      <Text style={[styles.qpText, { color: '#92400e' }]}>
                        QP Change: ({getGradePoint(course.expectedGrade).toFixed(1)} - {(course.originalGP || 0).toFixed(1)}) × {course.creditHours} = 
                        <Text style={{ fontWeight: '700', color: (getGradePoint(course.expectedGrade) - (course.originalGP || 0)) > 0 ? '#16a34a' : '#dc2626' }}>
                          {' '}{((getGradePoint(course.expectedGrade) - (course.originalGP || 0)) * course.creditHours) >= 0 ? '+' : ''}{((getGradePoint(course.expectedGrade) - (course.originalGP || 0)) * course.creditHours).toFixed(1)} QP
                        </Text>
                        <Text style={{ fontSize: 10, color: '#92400e' }}> (no credits added)</Text>
                      </Text>
                    ) : (
                      <Text style={[styles.qpText, { color: theme.textMuted }]}>
                        Quality Points: {course.creditHours} × {getGradePoint(course.expectedGrade).toFixed(1)} = 
                        <Text style={{ fontWeight: '700', color: theme.text }}> {(course.creditHours * getGradePoint(course.expectedGrade)).toFixed(1)}</Text>
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            ))}
            
            {/* Add Course Buttons */}
            <View style={styles.addButtonsRow}>
              <TouchableOpacity
                style={[styles.addCourseBtn, { backgroundColor: theme.card, borderColor: theme.border, flex: 1 }]}
                onPress={() => addCourse(selectedSemesterIndex)}
              >
                <Ionicons name="add-circle-outline" size={20} color="#6366f1" />
                <Text style={styles.addCourseBtnText}>Add Course</Text>
              </TouchableOpacity>
              
              {availableBacklogs.length > 0 && (
                <TouchableOpacity
                  style={[styles.addCourseBtn, { backgroundColor: '#fef3c7', borderColor: '#f59e0b', flex: 1 }]}
                  onPress={() => setShowBacklogPicker(true)}
                >
                  <Ionicons name="refresh-circle-outline" size={20} color="#d97706" />
                  <Text style={[styles.addCourseBtnText, { color: '#d97706' }]}>Add Backlog ({availableBacklogs.length})</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {/* Backlog Info Card */}
            {simulation.backlogImpact.count > 0 && (
              <View style={[styles.backlogInfoCard, { backgroundColor: '#fef3c7' }]}>
                <Text style={styles.backlogInfoTitle}>🔄 Backlog Impact</Text>
                <Text style={styles.backlogInfoText}>
                  {simulation.backlogImpact.count} repeat course{simulation.backlogImpact.count > 1 ? 's' : ''} will add 
                  <Text style={{ fontWeight: '700', color: '#16a34a' }}> +{simulation.backlogImpact.qpGain.toFixed(1)} QP</Text> without adding credits
                </Text>
              </View>
            )}
          </>
        )}
        
        {/* Backlog Picker Modal */}
        <Modal
          visible={showBacklogPicker}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowBacklogPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Select Backlog Course</Text>
                <TouchableOpacity onPress={() => setShowBacklogPicker(false)}>
                  <Ionicons name="close" size={24} color={theme.text} />
                </TouchableOpacity>
              </View>
              
              <Text style={[styles.modalSubtitle, { color: theme.textMuted }]}>
                Repeating a course replaces the old grade. Only QP is updated, no extra credits.
              </Text>
              
              <ScrollView style={styles.backlogList}>
                {availableBacklogs.length === 0 ? (
                  <View style={styles.emptyBacklogs}>
                    <Text style={{ fontSize: 32, marginBottom: 8 }}>🎉</Text>
                    <Text style={[styles.emptyBacklogsText, { color: theme.textMuted }]}>
                      No backlog courses available!
                    </Text>
                  </View>
                ) : (
                  availableBacklogs.map((backlog) => (
                    <TouchableOpacity
                      key={backlog.id}
                      style={[styles.backlogItem, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}
                      onPress={() => addBacklogCourse(backlog)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.backlogItemName, { color: theme.text }]}>{backlog.name}</Text>
                        <Text style={[styles.backlogItemMeta, { color: theme.textMuted }]}>
                          {backlog.creditHours} CH • {backlog.semesterName}
                        </Text>
                      </View>
                      <View style={[styles.backlogItemGrade, { backgroundColor: getGradeColor(backlog.originalGrade) }]}>
                        <Text style={styles.backlogItemGradeText}>{backlog.originalGrade}</Text>
                      </View>
                      <Ionicons name="add-circle" size={28} color="#6366f1" style={{ marginLeft: 12 }} />
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
        
        {/* ANALYSIS TAB */}
        {activeTab === 'analysis' && simulation && (
          <>
            {/* CGPA Trajectory */}
            <View style={[styles.trajectoryCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>📈 CGPA Trajectory</Text>
              
              <View style={styles.trajectoryRow}>
                <View style={styles.trajectoryPoint}>
                  <View style={[styles.trajectoryDot, { backgroundColor: theme.textMuted }]} />
                  <Text style={[styles.trajectoryLabel, { color: theme.textMuted }]}>Current</Text>
                  <Text style={[styles.trajectoryValue, { color: theme.text }]}>
                    {simulation.initial.cgpa.toFixed(2)}
                  </Text>
                  <Text style={[styles.trajectoryCredits, { color: theme.textMuted }]}>
                    {simulation.initial.credits} CH
                  </Text>
                </View>
                
                <View style={[styles.trajectoryLine, { backgroundColor: theme.border }]} />
                
                {simulation.semesterResults.map((sem, index) => (
                  <React.Fragment key={index}>
                    <View style={styles.trajectoryPoint}>
                      <View style={[styles.trajectoryDot, { backgroundColor: '#6366f1' }]} />
                      <Text style={[styles.trajectoryLabel, { color: theme.textMuted }]}>{sem.name}</Text>
                      <Text style={[styles.trajectoryValue, { color: '#6366f1' }]}>
                        {sem.cumulativeCGPA.toFixed(2)}
                      </Text>
                      <Text style={[
                        styles.trajectoryChange,
                        { color: sem.cgpaChange >= 0 ? '#10b981' : '#ef4444' }
                      ]}>
                        {sem.cgpaChange >= 0 ? '+' : ''}{sem.cgpaChange.toFixed(3)}
                      </Text>
                    </View>
                    {index < simulation.semesterResults.length - 1 && (
                      <View style={[styles.trajectoryLine, { backgroundColor: theme.border }]} />
                    )}
                  </React.Fragment>
                ))}
              </View>
            </View>
            
            {/* Semester Breakdown */}
            <View style={[styles.breakdownCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>📊 Semester Breakdown</Text>
              
              {simulation.semesterResults.map((sem, index) => (
                <View key={index} style={[styles.breakdownRow, { borderBottomColor: theme.border }]}>
                  <View style={styles.breakdownInfo}>
                    <Text style={[styles.breakdownName, { color: theme.text }]}>{sem.name}</Text>
                    <Text style={[styles.breakdownMeta, { color: theme.textMuted }]}>
                      {sem.credits} credits • {sem.courses} courses
                    </Text>
                  </View>
                  <View style={styles.breakdownStats}>
                    <Text style={[styles.breakdownGPA, { color: getGradeColor(sem.semesterGPA >= 3.4 ? 'A' : sem.semesterGPA >= 3.0 ? 'B+' : 'B') }]}>
                      {sem.semesterGPA.toFixed(2)}
                    </Text>
                    <Text style={[styles.breakdownLabel, { color: theme.textMuted }]}>Sem GPA</Text>
                  </View>
                </View>
              ))}
            </View>
            
            {/* Scenarios */}
            <View style={[styles.scenariosCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>🎲 What If Remaining Credits...</Text>
              <Text style={[styles.scenariosSubtitle, { color: theme.textMuted }]}>
                With {simulation.remaining.credits} credits left
              </Text>
              
              <View style={styles.scenariosList}>
                {['A', 'B+', 'B', 'C+', 'C'].map((grade) => {
                  const scenario = simulation.scenarios[grade];
                  if (!scenario) return null;
                  return (
                    <View key={grade} style={[styles.scenarioItem, { backgroundColor: theme.bgSecondary }]}>
                      <View style={[styles.scenarioGrade, { backgroundColor: getGradeColor(grade) }]}>
                        <Text style={styles.scenarioGradeText}>{grade}</Text>
                      </View>
                      <View style={styles.scenarioInfo}>
                        <Text style={[styles.scenarioLabel, { color: theme.textMuted }]}>Average</Text>
                        <Text style={[styles.scenarioCGPA, { color: theme.text }]}>
                          {scenario.projectedCGPA.toFixed(2)}
                        </Text>
                        <Text style={[
                          styles.scenarioChange,
                          { color: scenario.cgpaChange >= 0 ? '#10b981' : '#ef4444' }
                        ]}>
                          {scenario.cgpaChange >= 0 ? '+' : ''}{scenario.cgpaChange.toFixed(3)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </>
        )}
        
        {/* TARGETS TAB */}
        {activeTab === 'ceiling' && simulation && (
          <>
            {/* Target CGPA Input */}
            <View style={[styles.targetCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>🎯 Target CGPA</Text>
              
              <View style={styles.targetInputRow}>
                <TextInput
                  style={[styles.targetInput, { backgroundColor: theme.bgSecondary, color: theme.text }]}
                  value={targetCGPA}
                  onChangeText={setTargetCGPA}
                  keyboardType="decimal-pad"
                  placeholder="3.00"
                  placeholderTextColor={theme.textMuted}
                />
                <View style={styles.targetPresets}>
                  {['2.5', '3.0', '3.5', '3.7'].map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.targetPreset,
                        { backgroundColor: theme.bgSecondary },
                        targetCGPA === t && { backgroundColor: '#6366f1' },
                      ]}
                      onPress={() => setTargetCGPA(t)}
                    >
                      <Text style={[
                        styles.targetPresetText,
                        { color: theme.textMuted },
                        targetCGPA === t && { color: '#fff' },
                      ]}>{t}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              {simulation.targetAnalysis && (
                <View style={[
                  styles.targetResult,
                  { backgroundColor: simulation.targetAnalysis.isAchievable ? '#dcfce7' : '#fee2e2' }
                ]}>
                  <Text style={[
                    styles.targetResultText,
                    { color: simulation.targetAnalysis.isAchievable ? '#166534' : '#991b1b' }
                  ]}>
                    {simulation.targetAnalysis.message}
                  </Text>
                  {simulation.targetAnalysis.isAchievable && (
                    <View style={styles.targetRequirement}>
                      <Text style={[styles.targetRequirementLabel, { color: '#166534' }]}>
                        Required average in remaining {simulation.remaining.credits} credits:
                      </Text>
                      <View style={[styles.targetRequirementBadge, { backgroundColor: getGradeColor(simulation.targetAnalysis.requiredGrade) }]}>
                        <Text style={styles.targetRequirementGrade}>
                          {simulation.targetAnalysis.requiredGrade}
                        </Text>
                        <Text style={styles.targetRequirementGPA}>
                          ({simulation.targetAnalysis.requiredGPA.toFixed(2)} GPA)
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
            
            {/* CGPA Ceiling */}
            <View style={[styles.ceilingCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>🏆 Maximum Possible CGPA</Text>
              
              <View style={styles.ceilingMain}>
                <Text style={[styles.ceilingValue, { color: '#f59e0b' }]}>
                  {simulation.ceiling.maxPossibleCGPA.toFixed(2)}
                </Text>
                <Text style={[styles.ceilingLabel, { color: theme.textMuted }]}>
                  If you get A in all remaining courses
                </Text>
              </View>
              
              <View style={[styles.ceilingBreakdown, { backgroundColor: theme.bgSecondary }]}>
                <View style={styles.ceilingRow}>
                  <Text style={[styles.ceilingRowLabel, { color: theme.textMuted }]}>Current CGPA</Text>
                  <Text style={[styles.ceilingRowValue, { color: theme.text }]}>{simulation.initial.cgpa.toFixed(2)}</Text>
                </View>
                <View style={styles.ceilingRow}>
                  <Text style={[styles.ceilingRowLabel, { color: theme.textMuted }]}>After Planned Semesters</Text>
                  <Text style={[styles.ceilingRowValue, { color: theme.text }]}>{simulation.afterPlanned.cgpa.toFixed(2)}</Text>
                </View>
                <View style={styles.ceilingRow}>
                  <Text style={[styles.ceilingRowLabel, { color: theme.textMuted }]}>Potential Gain</Text>
                  <Text style={[styles.ceilingRowValue, { color: '#10b981' }]}>+{simulation.ceiling.potentialGain.toFixed(3)}</Text>
                </View>
              </View>
            </View>
            
            {/* Summary Stats */}
            <View style={[styles.statsCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>📋 Degree Progress</Text>
              
              <View style={styles.statsGrid}>
                <View style={[styles.statBox, { backgroundColor: theme.bgSecondary }]}>
                  <Text style={[styles.statValue, { color: theme.text }]}>{simulation.summary.creditsCompleted}</Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>Completed</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: theme.bgSecondary }]}>
                  <Text style={[styles.statValue, { color: '#6366f1' }]}>{simulation.summary.creditsPlanned}</Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>Planned</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: theme.bgSecondary }]}>
                  <Text style={[styles.statValue, { color: '#f59e0b' }]}>{simulation.summary.creditsRemaining}</Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>Remaining</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: theme.bgSecondary }]}>
                  <Text style={[styles.statValue, { color: theme.text }]}>{simulation.summary.totalDegreeCredits}</Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>Total</Text>
                </View>
              </View>
              
              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={[styles.progressBar, { backgroundColor: theme.bgSecondary }]}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${(simulation.summary.creditsCompleted / simulation.summary.totalDegreeCredits) * 100}%`,
                        backgroundColor: theme.textMuted,
                      }
                    ]} 
                  />
                  <View 
                    style={[
                      styles.progressFill, 
                      styles.progressPlanned,
                      { 
                        width: `${(simulation.summary.creditsPlanned / simulation.summary.totalDegreeCredits) * 100}%`,
                        backgroundColor: '#6366f1',
                      }
                    ]} 
                  />
                </View>
                <Text style={[styles.progressText, { color: theme.textMuted }]}>
                  {Math.round(((simulation.summary.creditsCompleted + simulation.summary.creditsPlanned) / simulation.summary.totalDegreeCredits) * 100)}% of degree
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>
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
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  
  // Summary Bar
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  
  // Tabs
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#6366f1',
  },
  
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  
  // Semester Selector
  semesterSelector: {
    marginBottom: 16,
    marginHorizontal: -16,
  },
  semesterSelectorContent: {
    paddingHorizontal: 16,
    gap: 10,
  },
  semesterTab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    minWidth: 120,
  },
  semesterTabName: {
    fontSize: 14,
    fontWeight: '700',
  },
  semesterTabStats: {
    fontSize: 11,
    marginTop: 2,
  },
  addSemesterBtn: {
    width: 50,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Selected Semester Header
  selectedSemesterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  semesterNameInput: {
    fontSize: 18,
    fontWeight: '700',
  },
  semesterMeta: {
    fontSize: 13,
    marginTop: 2,
  },
  semesterActions: {
    flexDirection: 'row',
    gap: 8,
  },
  quickGradeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deleteSemBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Course Card
  courseCard: {
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  courseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  courseNameInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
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
    color: '#ef4444',
    marginTop: -2,
  },
  courseBody: {
    padding: 12,
  },
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    width: 60,
  },
  creditBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  creditBtn: {
    width: 40,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  creditBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  gradeRow: {
    marginBottom: 12,
  },
  gradeBtns: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  gradeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gradeBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  qpRow: {
    padding: 10,
    borderRadius: 8,
  },
  qpText: {
    fontSize: 12,
  },
  
  // Add Course Button
  addCourseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    marginBottom: 16,
  },
  addCourseBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
  },
  
  // Cards
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  
  // Trajectory
  trajectoryCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  trajectoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  trajectoryPoint: {
    alignItems: 'center',
    minWidth: 70,
  },
  trajectoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: 6,
  },
  trajectoryLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  trajectoryValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  trajectoryCredits: {
    fontSize: 10,
  },
  trajectoryChange: {
    fontSize: 11,
    fontWeight: '600',
  },
  trajectoryLine: {
    width: 20,
    height: 2,
  },
  
  // Breakdown
  breakdownCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  breakdownInfo: {
    flex: 1,
  },
  breakdownName: {
    fontSize: 15,
    fontWeight: '600',
  },
  breakdownMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  breakdownStats: {
    alignItems: 'flex-end',
  },
  breakdownGPA: {
    fontSize: 20,
    fontWeight: '800',
  },
  breakdownLabel: {
    fontSize: 10,
  },
  
  // Scenarios
  scenariosCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  scenariosSubtitle: {
    fontSize: 12,
    marginTop: -12,
    marginBottom: 16,
  },
  scenariosList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  scenarioItem: {
    width: (SCREEN_WIDTH - 32 - 16 - 20) / 3,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  scenarioGrade: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  scenarioGradeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  scenarioInfo: {
    alignItems: 'center',
  },
  scenarioLabel: {
    fontSize: 9,
  },
  scenarioCGPA: {
    fontSize: 16,
    fontWeight: '800',
  },
  scenarioChange: {
    fontSize: 10,
    fontWeight: '600',
  },
  
  // Target
  targetCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  targetInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  targetInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  targetPresets: {
    flexDirection: 'row',
    gap: 8,
  },
  targetPreset: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  targetPresetText: {
    fontSize: 13,
    fontWeight: '600',
  },
  targetResult: {
    padding: 16,
    borderRadius: 12,
  },
  targetResultText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  targetRequirement: {
    marginTop: 12,
    alignItems: 'center',
  },
  targetRequirementLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  targetRequirementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  targetRequirementGrade: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  targetRequirementGPA: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
  },
  
  // Ceiling
  ceilingCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  ceilingMain: {
    alignItems: 'center',
    marginBottom: 20,
  },
  ceilingValue: {
    fontSize: 56,
    fontWeight: '800',
  },
  ceilingLabel: {
    fontSize: 13,
    marginTop: 4,
  },
  ceilingBreakdown: {
    borderRadius: 12,
    padding: 12,
  },
  ceilingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  ceilingRowLabel: {
    fontSize: 13,
  },
  ceilingRowValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  
  // Stats
  statsCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  progressFill: {
    height: '100%',
  },
  progressPlanned: {
    marginLeft: 0,
  },
  progressText: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },
  
  // Backlog styles
  backlogBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  backlogBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  addButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  backlogInfoCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  backlogInfoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400e',
    marginBottom: 4,
  },
  backlogInfoText: {
    fontSize: 12,
    color: '#92400e',
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  backlogList: {
    maxHeight: 400,
  },
  emptyBacklogs: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyBacklogsText: {
    fontSize: 14,
    textAlign: 'center',
  },
  backlogItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  backlogItemName: {
    fontSize: 15,
    fontWeight: '600',
  },
  backlogItemMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  backlogItemGrade: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backlogItemGradeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});
