import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { GRADE_OPTIONS, getGradePoint, getGradeColor } from '../logic/gradeLogic';
import { createBacklogCourse } from '../models/gradeModels';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function BacklogCoursesScreen({ navigation }) {
  const { 
    state, 
    addBacklog, 
    deleteBacklog,
    updateBacklog,
    getImprovableCourses, 
    addCourse,
    getCurrentSemester,
  } = useGrades();
  const { theme, isDark } = useTheme();
  
  const [activeTab, setActiveTab] = useState('recommendations');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedCourseForRegister, setSelectedCourseForRegister] = useState(null);
  const [targetGrade, setTargetGrade] = useState('A');
  
  // Custom confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    visible: false,
    title: '',
    message: '',
    onConfirm: null,
    confirmText: 'Confirm',
    confirmColor: '#ef4444',
  });
  
  const currentSemester = getCurrentSemester();
  
  // Get all courses that can be improved
  const improvableCourses = useMemo(() => {
    const courses = getImprovableCourses();
    
    // Get all registered backlog original course IDs
    const registeredIds = new Set((state.backlogCourses || []).map(b => b.originalCourseId).filter(Boolean));
    
    // Get all current semesters (not past)
    const currentSemesters = state.semesters.filter(s => !s.isPast);
    
    // Collect course IDs and names already in any current semester as backlogs
    const currentSemesterBacklogIds = new Set();
    const currentSemesterBacklogNames = new Set();
    
    currentSemesters.forEach(sem => {
      (sem.courses || []).forEach(course => {
        if (course.isBacklog) {
          if (course.originalCourseId) {
            currentSemesterBacklogIds.add(course.originalCourseId);
          }
          if (course.name) {
            // Use course name directly (no more [Backlog] prefix)
            currentSemesterBacklogNames.add(course.name.toLowerCase());
          }
        }
      });
    });
    
    return courses.filter(c => {
      // Skip if already in registered backlogs by ID
      if (registeredIds.has(c.courseId)) return false;
      // Skip if already in any current semester by ID
      if (currentSemesterBacklogIds.has(c.courseId)) return false;
      // Skip if already in any current semester by name (fallback)
      if (currentSemesterBacklogNames.has(c.courseName.toLowerCase())) return false;
      return true;
    });
  }, [state.semesters, state.backlogCourses]);
  
  // Get registered backlog courses
  const registeredBacklogs = useMemo(() => {
    return (state.backlogCourses || []).sort((a, b) => {
      const aImpact = (getGradePoint(a.newGrade) - (a.originalGradePoint || 0)) * a.creditHours;
      const bImpact = (getGradePoint(b.newGrade) - (b.originalGradePoint || 0)) * b.creditHours;
      return bImpact - aImpact;
    });
  }, [state.backlogCourses]);
  
  // Calculate CGPA projection from registered backlogs with their current target grades
  const projection = useMemo(() => {
    const gradePointMap = {
      'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
      'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
    };
    
    const pastSemesters = state.semesters.filter(s => s.isPast);
    let totalQP = 0;
    let totalCH = 0;
    
    // Create improvement map from registered backlogs
    const improvementMap = {};
    for (const backlog of registeredBacklogs) {
      if (backlog.originalCourseId) {
        const newGP = gradePointMap[backlog.newGrade] || 0;
        const originalGP = backlog.originalGradePoint || gradePointMap[backlog.originalGrade] || 0;
        if (newGP > originalGP) {
          improvementMap[backlog.originalCourseId] = {
            newGP: newGP,
            creditHours: backlog.creditHours,
          };
        }
      }
    }
    
    for (const sem of pastSemesters) {
      for (const course of sem.courses || []) {
        const ch = course.creditHours || 0;
        const improvement = improvementMap[course.id];
        
        if (improvement) {
          totalQP += improvement.newGP * ch;
        } else {
          const grade = course.finalGrade || course.score?.grade || 'F';
          const gp = course.finalGradePoint ?? gradePointMap[grade] ?? 0;
          totalQP += gp * ch;
        }
        totalCH += ch;
      }
    }
    





























































































































































    
    const currentCGPA = state.computed?.cgpa || 0;
    const projectedCGPA = totalCH > 0 ? totalQP / totalCH : 0;
    
    return {
      currentCGPA,
      projectedCGPA: Math.round(projectedCGPA * 1000) / 1000,
      improvement: Math.round((projectedCGPA - currentCGPA) * 1000) / 1000,
      totalCredits: totalCH,
    };
  }, [state.semesters, registeredBacklogs, state.computed?.cgpa]);

  // Show custom confirmation dialog
  const showConfirmation = (title, message, onConfirm, confirmText = 'Confirm', confirmColor = '#ef4444') => {
    setConfirmDialog({
      visible: true,
      title,
      message,
      onConfirm,
      confirmText,
      confirmColor,
    });
  };

  // Register a backlog course
  const handleRegisterBacklog = () => {
    if (!selectedCourseForRegister || !targetGrade) return;
    
    if (!currentSemester) {
      showConfirmation(
        'No Current Semester',
        'Please create a current semester first before registering backlog courses.',
        () => {
          setConfirmDialog({ ...confirmDialog, visible: false });
          navigation.navigate('GradesDashboard');
        },
        'Go to Dashboard',
        '#6366f1'
      );
      return;
    }
    
    const targetGP = getGradePoint(targetGrade);
    const originalGP = selectedCourseForRegister.currentGradePoint || 0;
    
    if (targetGP <= originalGP) {
      showConfirmation(
        'No Improvement',
        `${targetGrade} (${targetGP.toFixed(1)}) won't improve your grade from ${selectedCourseForRegister.currentGrade} (${originalGP.toFixed(1)})`,
        () => setConfirmDialog({ ...confirmDialog, visible: false }),
        'OK',
        '#6366f1'
      );
      return;
    }
    
    const backlog = createBacklogCourse({
      courseName: selectedCourseForRegister.courseName,
      courseCode: selectedCourseForRegister.courseCode || '',
      creditHours: selectedCourseForRegister.creditHours,
      originalGrade: selectedCourseForRegister.currentGrade,
      newGrade: targetGrade,
      originalCourseId: selectedCourseForRegister.courseId,
      originalGradePoint: originalGP,
      originalSemesterId: selectedCourseForRegister.semesterId,
      originalSemesterName: selectedCourseForRegister.semesterName,
      status: 'registered',
    });
    
    addBacklog(backlog);
    
    addCourse(currentSemester.id, {
      name: selectedCourseForRegister.courseName, // No prefix, just use isBacklog flag
      courseCode: selectedCourseForRegister.courseCode || '',
      creditHours: selectedCourseForRegister.creditHours,
      hasLab: false,
      isRepeat: true,
      isBacklog: true,
      originalGrade: selectedCourseForRegister.currentGrade,
      originalCourseId: selectedCourseForRegister.courseId, // Link to original course
      targetGrade: targetGrade,
    });
    
    setShowRegisterModal(false);
    setSelectedCourseForRegister(null);
    setTargetGrade('A');
  };

  const handleDeleteBacklog = (backlogId, courseName) => {
    showConfirmation(
      'Remove Backlog',
      `Remove "${courseName}" from your backlog list? This won't remove it from your current semester if already added.`,
      () => {
        deleteBacklog(backlogId);
        setConfirmDialog({ ...confirmDialog, visible: false });
      },
      'Remove',
      '#ef4444'
    );
  };
  
  // Update backlog target grade
  const handleUpdateBacklogGrade = (backlogId, newGrade, originalGradePoint) => {
    const newGP = getGradePoint(newGrade);
    if (newGP <= originalGradePoint) {
      showConfirmation(
        'Invalid Grade',
        `${newGrade} is not better than the original grade. Please select a higher grade.`,
        () => setConfirmDialog({ ...confirmDialog, visible: false }),
        'OK',
        '#6366f1'
      );
      return;
    }
    updateBacklog(backlogId, { newGrade });
  };
  
  // Calculate CGPA gain for a course
  const calculateCGPAGain = (course, newGrade) => {
    const totalCredits = state.computed?.totalCredits || 1;
    const newGP = getGradePoint(newGrade);
    const oldGP = course.currentGradePoint || course.originalGradePoint || 0;
    const gain = ((newGP - oldGP) * (course.creditHours || 0)) / totalCredits;
    return Math.max(0, gain);
  };

  // Render recommended course
  const renderRecommendedCourse = (course, index) => {
    const maxGain = calculateCGPAGain(course, 'A');
    const bGain = calculateCGPAGain(course, 'B');
    
    return (
      <View key={course.courseId} style={styles.courseCard}>
        <View style={styles.courseCardHeader}>
          <View style={styles.rankBadge}>
            <Text style={styles.rankText}>#{index + 1}</Text>
            {index < 3 && <Text style={styles.starIcon}>⭐</Text>}
          </View>
          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => {
              setSelectedCourseForRegister(course);
              setShowRegisterModal(true);
            }}
          >
            <Text style={styles.registerButtonText}>+ Register</Text>
          </TouchableOpacity>
        </View>
        
        <Text style={styles.courseCardName}>{course.courseName}</Text>
        <Text style={styles.courseCardMeta}>
          {course.semesterName} • {course.creditHours} Credit Hours
        </Text>
        
        <View style={styles.courseCardGradeRow}>
          <View style={[styles.currentGradeBadge, { backgroundColor: getGradeColor(course.currentGrade) + '15' }]}>
            <Text style={[styles.currentGradeText, { color: getGradeColor(course.currentGrade) }]}>
              Current: {course.currentGrade}
            </Text>
          </View>
        </View>
        
        <View style={styles.impactPreviewRow}>
          <Text style={styles.impactPreviewLabel}>If you get:</Text>
          <View style={styles.impactOptions}>
            <View style={[styles.impactOption, { backgroundColor: '#f0fdf4' }]}>
              <Text style={[styles.impactGrade, { color: '#10b981' }]}>A</Text>
              <Text style={[styles.impactValue, { color: '#10b981' }]}>+{maxGain.toFixed(3)}</Text>
            </View>
            <View style={[styles.impactOption, { backgroundColor: '#eff6ff' }]}>
              <Text style={[styles.impactGrade, { color: '#3b82f6' }]}>B</Text>
              <Text style={[styles.impactValue, { color: '#3b82f6' }]}>+{bGain.toFixed(3)}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  // Render registered backlog with editable grade
  const renderRegisteredBacklog = (backlog) => {
    const originalGP = backlog.originalGradePoint || getGradePoint(backlog.originalGrade);
    const newGP = getGradePoint(backlog.newGrade);
    const cgpaGain = ((newGP - originalGP) * backlog.creditHours) / (state.computed?.totalCredits || 1);
    
    // Get available grades (better than original)
    const availableGrades = GRADE_OPTIONS.filter(g => getGradePoint(g) > originalGP);
    
    return (
      <View key={backlog.id} style={styles.backlogCard}>
        <View style={styles.backlogCardHeader}>
          <View style={styles.backlogCardInfo}>
            <Text style={styles.backlogCardName}>{backlog.courseName || backlog.name || 'Unknown Course'}</Text>
            <Text style={styles.backlogCardMeta}>
              {backlog.originalSemesterName || 'Past Semester'} • {backlog.creditHours} CH
            </Text>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteBacklog(backlog.id, backlog.name)}
          >
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.gradeChangeRow}>
          <View style={styles.originalGradeBox}>
            <Text style={styles.gradeBoxLabel}>From</Text>
            <View style={[styles.gradeDisplay, { backgroundColor: getGradeColor(backlog.originalGrade) + '15' }]}>
              <Text style={[styles.gradeDisplayText, { color: getGradeColor(backlog.originalGrade) }]}>
                {backlog.originalGrade}
              </Text>
            </View>
          </View>
          
          <Ionicons name="arrow-forward" size={20} color="#6366f1" />
          
          <View style={styles.targetGradeBox}>
            <Text style={styles.gradeBoxLabel}>Target</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.gradeSelector}>
                {availableGrades.map((grade) => (
                  <TouchableOpacity
                    key={grade}
                    style={[
                      styles.gradeSelectorBtn,
                      backlog.newGrade === grade && { backgroundColor: getGradeColor(grade) },
                    ]}
                    onPress={() => handleUpdateBacklogGrade(backlog.id, grade, originalGP)}
                  >
                    <Text style={[
                      styles.gradeSelectorText,
                      { color: backlog.newGrade === grade ? '#fff' : getGradeColor(grade) }
                    ]}>
                      {grade}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
        
        <View style={styles.cgpaGainRow}>
          <Text style={styles.cgpaGainLabel}>Expected CGPA Gain</Text>
          <View style={styles.cgpaGainBadge}>
            <Text style={styles.cgpaGainValue}>+{cgpaGain.toFixed(3)}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerEmoji}>📋</Text>
          <Text style={styles.headerTitle}>Backlog Courses</Text>
          <Text style={styles.headerSubtitle}>
            Plan and prioritize courses to improve your CGPA
          </Text>
        </View>

        {/* CGPA Projection Card */}
        <View style={styles.projectionCard}>
          <Text style={styles.projectionLabel}>CGPA IMPROVEMENT PROJECTION</Text>
          
          <View style={styles.projectionMain}>
            <View style={styles.projectionItem}>
              <Text style={styles.projectionItemLabel}>Current</Text>
              <Text style={styles.projectionItemValue}>
                {(projection?.currentCGPA || 0).toFixed(2)}
              </Text>
            </View>
            
            <View style={styles.projectionArrow}>
              <Ionicons name="arrow-forward" size={28} color="#6366f1" />
            </View>
            
            <View style={styles.projectionItem}>
              <Text style={styles.projectionItemLabel}>Projected</Text>
              <Text style={[styles.projectionItemValue, { color: '#6366f1' }]}>
                {(projection?.projectedCGPA || 0).toFixed(2)}
              </Text>
            </View>
          </View>
          
          <View style={[
            styles.projectionChange,
            { backgroundColor: (projection?.improvement || 0) > 0 ? '#f0fdf4' : '#f8fafc' }
          ]}>
            <Text style={[
              styles.projectionChangeText,
              { color: (projection?.improvement || 0) > 0 ? '#10b981' : '#64748b' }
            ]}>
              {(projection?.improvement || 0) > 0 ? '↑ +' : ''}{(projection?.improvement || 0).toFixed(3)} CGPA
            </Text>
            {registeredBacklogs.length > 0 && (
              <Text style={styles.projectionNote}>
                Based on {registeredBacklogs.length} backlog{registeredBacklogs.length > 1 ? 's' : ''}
              </Text>
            )}
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'recommendations' && styles.tabActive]}
            onPress={() => setActiveTab('recommendations')}
          >
            <Text style={[styles.tabText, activeTab === 'recommendations' && styles.tabTextActive]}>
              Recommendations
            </Text>
            {improvableCourses.length > 0 && (
              <View style={[styles.tabBadge, activeTab === 'recommendations' && styles.tabBadgeActive]}>
                <Text style={styles.tabBadgeText}>{improvableCourses.length}</Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tab, activeTab === 'registered' && styles.tabActive]}
            onPress={() => setActiveTab('registered')}
          >
            <Text style={[styles.tabText, activeTab === 'registered' && styles.tabTextActive]}>
              Registered
            </Text>
            {registeredBacklogs.length > 0 && (
              <View style={[styles.tabBadge, { backgroundColor: '#10b981' }]}>
                <Text style={styles.tabBadgeText}>{registeredBacklogs.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'recommendations' ? (
          <View style={styles.tabContent}>
            {improvableCourses.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>
                  Courses to Improve
                </Text>
                <Text style={styles.sectionSubtitle}>
                  Sorted by maximum CGPA improvement potential
                </Text>
                
                {improvableCourses.slice(0, 10).map((course, index) => 
                  renderRecommendedCourse(course, index)
                )}
                
                {improvableCourses.length > 10 && (
                  <View style={styles.moreCoursesBox}>
                    <Text style={styles.moreCoursesText}>
                      +{improvableCourses.length - 10} more courses available
                    </Text>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateEmoji}>✅</Text>
                <Text style={styles.emptyStateTitle}>All Caught Up!</Text>
                <Text style={styles.emptyStateText}>
                  {state.semesters.filter(s => s.isPast).length === 0
                    ? 'Add past semesters to see recommendations'
                    : 'No courses available to improve'}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.tabContent}>
            {registeredBacklogs.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>
                  Registered Backlogs
                </Text>
                <Text style={styles.sectionSubtitle}>
                  Adjust target grades to see live CGPA projection
                </Text>
                
                {registeredBacklogs.map(renderRegisteredBacklog)}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateEmoji}>📋</Text>
                <Text style={styles.emptyStateTitle}>No Backlogs Registered</Text>
                <Text style={styles.emptyStateText}>
                  Go to Recommendations and register courses you want to retake
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Register Modal */}
      <Modal visible={showRegisterModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Register Backlog</Text>
              <TouchableOpacity onPress={() => {
                setShowRegisterModal(false);
                setSelectedCourseForRegister(null);
                setTargetGrade('A');
              }}>
                <Ionicons name="close" size={24} color="#1e293b" />
              </TouchableOpacity>
            </View>

            {selectedCourseForRegister && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalCourseCard}>
                  <Text style={styles.modalCourseName}>
                    {selectedCourseForRegister.courseName}
                  </Text>
                  <Text style={styles.modalCourseMeta}>
                    {selectedCourseForRegister.semesterName} • {selectedCourseForRegister.creditHours} Credit Hours
                  </Text>
                  <View style={[styles.modalCurrentGrade, { backgroundColor: getGradeColor(selectedCourseForRegister.currentGrade) + '15' }]}>
                    <Text style={[styles.modalCurrentGradeText, { color: getGradeColor(selectedCourseForRegister.currentGrade) }]}>
                      Current: {selectedCourseForRegister.currentGrade} ({selectedCourseForRegister.currentGradePoint?.toFixed(1) || '0.0'})
                    </Text>
                  </View>
                </View>

                <Text style={styles.modalLabel}>Select Target Grade</Text>
                <View style={styles.modalGradeGrid}>
                  {GRADE_OPTIONS.filter(g => 
                    getGradePoint(g) > (selectedCourseForRegister.currentGradePoint || 0)
                  ).map((grade) => {
                    const gain = calculateCGPAGain(selectedCourseForRegister, grade);
                    return (
                      <TouchableOpacity
                        key={grade}
                        style={[
                          styles.modalGradeOption,
                          targetGrade === grade && { backgroundColor: getGradeColor(grade), borderColor: getGradeColor(grade) },
                        ]}
                        onPress={() => setTargetGrade(grade)}
                      >
                        <Text style={[
                          styles.modalGradeText,
                          { color: targetGrade === grade ? '#fff' : getGradeColor(grade) }
                        ]}>
                          {grade}
                        </Text>
                        <Text style={[
                          styles.modalGradeGain,
                          { color: targetGrade === grade ? '#fff' : '#64748b' }
                        ]}>
                          +{gain.toFixed(3)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {targetGrade && (
                  <View style={styles.modalPreview}>
                    <Text style={styles.modalPreviewTitle}>Expected Impact</Text>
                    <View style={styles.modalPreviewRow}>
                      <Text style={styles.modalPreviewLabel}>Grade Change:</Text>
                      <Text style={styles.modalPreviewValue}>
                        {selectedCourseForRegister.currentGrade} → {targetGrade}
                      </Text>
                    </View>
                    <View style={styles.modalPreviewRow}>
                      <Text style={styles.modalPreviewLabel}>CGPA Gain:</Text>
                      <Text style={[styles.modalPreviewValue, { color: '#10b981' }]}>
                        +{calculateCGPAGain(selectedCourseForRegister, targetGrade).toFixed(3)}
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setShowRegisterModal(false);
                  setSelectedCourseForRegister(null);
                  setTargetGrade('A');
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, !targetGrade && { opacity: 0.5 }]}
                onPress={handleRegisterBacklog}
                disabled={!targetGrade}
              >
                <Text style={styles.modalConfirmText}>Register</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom Confirmation Dialog */}
      <Modal visible={confirmDialog.visible} animationType="fade" transparent>
        <View style={styles.dialogOverlay}>
          <View style={styles.dialogContent}>
            <Text style={styles.dialogTitle}>{confirmDialog.title}</Text>
            <Text style={styles.dialogMessage}>{confirmDialog.message}</Text>
            <View style={styles.dialogButtons}>
              <TouchableOpacity
                style={styles.dialogCancelBtn}
                onPress={() => setConfirmDialog({ ...confirmDialog, visible: false })}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dialogConfirmBtn, { backgroundColor: confirmDialog.confirmColor }]}
                onPress={confirmDialog.onConfirm}
              >
                <Text style={styles.dialogConfirmText}>{confirmDialog.confirmText}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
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
  
  // Header
  header: {
    marginBottom: 20,
  },
  headerEmoji: {
    fontSize: 14,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#64748b',
  },
  
  // Projection Card
  projectionCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  projectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  projectionMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  projectionItem: {
    alignItems: 'center',
    flex: 1,
  },
  projectionItemLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 4,
  },
  projectionItemValue: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
  },
  projectionArrow: {
    paddingHorizontal: 16,
  },
  projectionChange: {
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  projectionChangeText: {
    fontSize: 16,
    fontWeight: '700',
  },
  projectionNote: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  
  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 9,
    gap: 4,
  },
  tabActive: {
    backgroundColor: '#6366f1',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    textAlign: 'center',
    flexShrink: 1,
  },
  tabTextActive: {
    color: '#fff',
  },
  tabBadge: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 20,
    alignItems: 'center',
    flexShrink: 0,
  },
  tabBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  
  // Tab Content
  tabContent: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 16,
  },
  
  // Course Card (Recommendations)
  courseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  courseCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  rankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rankText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f59e0b',
  },
  starIcon: {
    fontSize: 12,
  },
  registerButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  courseCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  courseCardMeta: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 10,
  },
  courseCardGradeRow: {
    marginBottom: 12,
  },
  currentGradeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  currentGradeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  impactPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  impactPreviewLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  impactOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  impactOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  impactGrade: {
    fontSize: 13,
    fontWeight: '700',
  },
  impactValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Backlog Card (Registered)
  backlogCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  backlogCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  backlogCardInfo: {
    flex: 1,
  },
  backlogCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  backlogCardMeta: {
    fontSize: 13,
    color: '#64748b',
  },
  deleteButton: {
    padding: 6,
  },
  gradeChangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
  },
  originalGradeBox: {
    alignItems: 'center',
  },
  gradeBoxLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 6,
  },
  gradeDisplay: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  gradeDisplayText: {
    fontSize: 20,
    fontWeight: '800',
  },
  targetGradeBox: {
    flex: 1,
    marginLeft: 16,
    alignItems: 'center',
  },
  gradeSelector: {
    flexDirection: 'row',
    gap: 6,
  },
  gradeSelectorBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  gradeSelectorText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cgpaGainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cgpaGainLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  cgpaGainBadge: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cgpaGainValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#10b981',
  },
  
  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  moreCoursesBox: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  moreCoursesText: {
    fontSize: 13,
    color: '#64748b',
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
    maxHeight: SCREEN_HEIGHT * 0.85,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  modalBody: {
    padding: 20,
  },
  modalCourseCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  modalCourseName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  modalCourseMeta: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 10,
  },
  modalCurrentGrade: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modalCurrentGradeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  modalLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  modalGradeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  modalGradeOption: {
    width: '22%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  modalGradeText: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalGradeGain: {
    fontSize: 10,
    marginTop: 2,
  },
  modalPreview: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
  },
  modalPreviewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10b981',
    marginBottom: 10,
  },
  modalPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalPreviewLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  modalPreviewValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  modalButtons: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  modalCancelBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  modalConfirmBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  
  // Custom Dialog
  dialogOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  dialogContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 340,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 12,
  },
  dialogMessage: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  dialogButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  dialogCancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  dialogCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  dialogConfirmBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  dialogConfirmText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
