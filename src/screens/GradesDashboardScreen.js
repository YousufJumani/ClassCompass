/**
 * Grades Dashboard Screen
 * Main entry point for the grade tracking system
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { formatGPA, getCGPAStatus, calculateSemesterGPA, classifyCourseRisk } from '../logic/gradeLogic';
import CustomDialog from '../components/CustomDialog';

export default function GradesDashboardScreen({ navigation }) {
  const { state, addSemester, deleteSemester, setCurrentSemester } = useGrades();
  const { theme, isDark } = useTheme();
  const [showAddModal, setShowAddModal] = useState(false);
  const [semesterName, setSemesterName] = useState('');
  const [semesterTerm, setSemesterTerm] = useState('Fall');
  const [semesterYear, setSemesterYear] = useState(new Date().getFullYear().toString());
  
  // Dialog states
  const [errorDialog, setErrorDialog] = useState({ visible: false, message: '' });
  const [deleteDialog, setDeleteDialog] = useState({ visible: false, id: null, name: '' });

  const { semesters, computed, isLoading } = state;
  const cgpaStatus = getCGPAStatus(computed.cgpa || 0);

  const handleAddSemester = () => {
    if (!semesterName.trim()) {
      setErrorDialog({ visible: true, message: 'Please enter a semester name' });
      return;
    }
    
    addSemester({
      name: semesterName.trim(),
      term: semesterTerm,
      year: parseInt(semesterYear) || new Date().getFullYear(),
    });
    
    setSemesterName('');
    setShowAddModal(false);
  };

  const handleDeleteSemester = (id, name) => {
    setDeleteDialog({ visible: true, id, name });
  };

  const confirmDeleteSemester = () => {
    if (deleteDialog.id) {
      deleteSemester(deleteDialog.id);
    }
    setDeleteDialog({ visible: false, id: null, name: '' });
  };

  const handleSemesterPress = (semester) => {
    setCurrentSemester(semester.id);
    navigation.navigate('SemesterDetail', { semesterId: semester.id });
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.bg }]}>
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* CGPA Overview Card - Only from completed semesters */}
        <View style={[styles.cgpaCard, isDark ? { backgroundColor: theme.card } : styles.cgpaCardLight]}>
          <Text style={[styles.cgpaLabel, { color: isDark ? theme.textSecondary : '#e2e8f0', fontWeight: '600' }]}>Official CGPA</Text>
          <View style={styles.cgpaRow}>
            <Text style={[styles.cgpaValue, { color: isDark ? cgpaStatus.color : '#fff', fontWeight: '800' }]}>
              {formatGPA(computed.cgpa || 0)}
            </Text>
            <Text style={styles.cgpaEmoji}>{cgpaStatus.emoji}</Text>
          </View>
          <Text style={[styles.cgpaStatus, { color: isDark ? cgpaStatus.color : '#fbbf24', fontWeight: '700' }]}>
            {cgpaStatus.status}
          </Text>
          <Text style={[styles.cgpaNote, { color: isDark ? theme.textMuted : '#cbd5e1' }]}>Based on completed semesters only</Text>
          <View style={[styles.cgpaStats, { borderTopColor: isDark ? theme.border : 'rgba(255,255,255,0.15)' }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: isDark ? theme.text : '#fff', fontWeight: '700' }]}>{computed.totalCredits || 0}</Text>
              <Text style={[styles.statLabel, { color: isDark ? theme.textMuted : '#cbd5e1' }]}>Credits</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: isDark ? theme.border : 'rgba(255,255,255,0.15)' }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: isDark ? theme.text : '#fff', fontWeight: '700' }]}>{computed.totalCourses || 0}</Text>
              <Text style={[styles.statLabel, { color: isDark ? theme.textMuted : '#cbd5e1' }]}>Courses</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: isDark ? theme.border : 'rgba(255,255,255,0.15)' }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: isDark ? theme.text : '#fff', fontWeight: '700' }]}>{semesters.filter(s => s.isPast).length}</Text>
              <Text style={[styles.statLabel, { color: isDark ? theme.textMuted : '#cbd5e1' }]}>Completed</Text>
            </View>
          </View>
          
          {/* Current semester preview if exists */}
          {(() => {
            const currentSemesters = semesters.filter(s => !s.isPast);
            if (currentSemesters.length === 0) return null;
            const currentSem = currentSemesters[0];
            return (
              <TouchableOpacity 
                style={[styles.currentSemesterPreview, isDark ? { backgroundColor: theme.bgSecondary } : styles.currentSemesterPreviewLight]}
                onPress={() => navigation.navigate('SemesterDetail', { semesterId: currentSem.id })}
                activeOpacity={0.7}
              >
                <View style={styles.currentSemesterHeader}>
                  <Text style={[styles.previewLabel, { color: isDark ? theme.text : '#fff', fontWeight: '600' }]}>Current: {currentSem.name}</Text>
                  <Text style={[styles.previewArrow, { color: isDark ? theme.primary : '#fbbf24' }]}>→</Text>
                </View>
                <Text style={[styles.previewGPA, { color: isDark ? theme.textSecondary : '#fbbf24', fontWeight: '700' }]}>
                  GPA: {formatGPA(computed.currentSemesterGPA)} ({computed.currentSemesterCredits} CH)
                </Text>
                <Text style={[styles.previewProjected, { color: isDark ? theme.primary : '#e2e8f0', fontWeight: '500' }]}>
                  Projected CGPA: {formatGPA(computed.projectedCgpa || 0)}
                </Text>
                <Text style={[styles.previewTapHint, { color: isDark ? theme.textMuted : 'rgba(255,255,255,0.6)' }]}>Tap to open</Text>
              </TouchableOpacity>
            );
          })()}
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: isDark ? theme.purple : '#6366f1' }]}
            onPress={() => navigation.navigate('CGPACalculator')}
          >
            <Text style={styles.actionBtnIcon}>🎯</Text>
            <Text style={styles.actionBtnText}>CGPA Target</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: theme.warning }]}
            onPress={() => navigation.navigate('WhatIfSimulator')}
          >
            <Text style={styles.actionBtnIcon}>🔮</Text>
            <Text style={styles.actionBtnText}>What-If</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#8b5cf6' }]}
            onPress={() => navigation.navigate('FuturePlanner')}
          >
            <Text style={styles.actionBtnIcon}>🚀</Text>
            <Text style={styles.actionBtnText}>Planner</Text>
          </TouchableOpacity>
        </View>
        
        {/* More Actions Row */}
        <View style={styles.moreActionsRow}>
          <TouchableOpacity
            style={[styles.moreActionBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => navigation.navigate('BacklogCourses')}
          >
            <Text style={styles.moreActionIcon}>📋</Text>
            <Text style={[styles.moreActionLabel, { color: theme.textSecondary }]}>Backlogs</Text>
            {(state.backlogCourses || []).filter(b => !b.isImproved).length > 0 && (
              <View style={[styles.moreActionBadge, { backgroundColor: theme.danger }]}>
                <Text style={styles.moreActionBadgeText}>
                  {(state.backlogCourses || []).filter(b => !b.isImproved).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.moreActionBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => navigation.navigate('OnHoldCourses')}
          >
            <Text style={styles.moreActionIcon}>⏸️</Text>
            <Text style={[styles.moreActionLabel, { color: theme.textSecondary }]}>On-Hold</Text>
            {(state.onHoldCourses || []).length > 0 && (
              <View style={[styles.moreActionBadge, { backgroundColor: theme.primary }]}>
                <Text style={styles.moreActionBadgeText}>
                  {(state.onHoldCourses || []).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.moreActionBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => navigation.navigate('Reminders')}
          >
            <Text style={styles.moreActionIcon}>🔔</Text>
            <Text style={[styles.moreActionLabel, { color: theme.textSecondary }]}>Reminders</Text>
            {(() => {
              const now = new Date();
              const overdueCount = (state.reminders || []).filter(r => 
                new Date(r.dueDate) < now && !r.isCompleted
              ).length;
              if (overdueCount > 0) {
                return (
                  <View style={[styles.moreActionBadge, { backgroundColor: theme.danger }]}>
                    <Text style={styles.moreActionBadgeText}>{overdueCount}</Text>
                  </View>
                );
              }
              return null;
            })()}
          </TouchableOpacity>
        </View>

        {/* Smart Tools Row */}
        <View style={styles.smartToolsRow}>
          <TouchableOpacity
            style={[styles.smartToolBtn, { backgroundColor: theme.card }]}
            onPress={() => navigation.navigate('FinalCalculator')}
          >
            <Text style={styles.smartToolIcon}>🎯</Text>
            <View style={styles.smartToolContent}>
              <Text style={[styles.smartToolLabel, { color: theme.text }]}>Final Calculator</Text>
              <Text style={[styles.smartToolHint, { color: theme.textSecondary }]}>What do I need to pass?</Text>
            </View>
            <Text style={[styles.smartToolArrow, { color: theme.textSecondary }]}>→</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.smartToolBtn, { backgroundColor: theme.card }]}
            onPress={() => navigation.navigate('Insights')}
          >
            <Text style={styles.smartToolIcon}>📊</Text>
            <View style={styles.smartToolContent}>
              <Text style={[styles.smartToolLabel, { color: theme.text }]}>Smart Insights</Text>
              <Text style={[styles.smartToolHint, { color: theme.textSecondary }]}>Patterns & predictions</Text>
            </View>
            <Text style={[styles.smartToolArrow, { color: theme.textSecondary }]}>→</Text>
          </TouchableOpacity>
        </View>

        {/* Add Semester Options */}
        <View style={styles.addSemesterRow}>
          <TouchableOpacity
            style={[styles.addCurrentBtn, { backgroundColor: theme.card, borderColor: theme.purple }]}
            onPress={() => setShowAddModal(true)}
          >
            <Text style={styles.addBtnIcon}>📝</Text>
            <Text style={[styles.addBtnLabel, { color: theme.text }]}>Current Semester</Text>
            <Text style={[styles.addBtnHint, { color: theme.textSecondary }]}>Track marks in detail</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.addPastBtn, { backgroundColor: theme.card, borderColor: theme.success }]}
            onPress={() => navigation.navigate('AddPastSemester')}
          >
            <Text style={styles.addBtnIcon}>⏮️</Text>
            <Text style={[styles.addBtnLabel, { color: theme.text }]}>Past Semester</Text>
            <Text style={[styles.addBtnHint, { color: theme.textSecondary }]}>Quick: name + CH + grade</Text>
          </TouchableOpacity>
        </View>

        {/* Semesters List */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Semesters</Text>
        </View>

        {semesters.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyEmoji}>📚</Text>
            <Text style={[styles.emptyText, { color: theme.text }]}>No semesters yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Add your first semester to start tracking grades
            </Text>
          </View>
        ) : (
          semesters.map((semester) => {
            const gpaResult = computed.semesterGPAs?.[semester.id] || { gpa: 0, totalCreditHours: 0 };
            const courseCount = semester.courses?.length || 0;
            
            // Count risk levels
            let criticalCount = 0;
            let atRiskCount = 0;
            
            (semester.courses || []).forEach(course => {
              const risk = classifyCourseRisk(course);
              if (risk.level === 'CRITICAL' || risk.level === 'FAILED') criticalCount++;
              else if (risk.level === 'AT_RISK' || risk.level === 'SENSITIVE') atRiskCount++;
            });
            
            return (
              <TouchableOpacity
                key={semester.id}
                style={[
                  styles.semesterCard, 
                  { backgroundColor: theme.card, borderColor: theme.border },
                  semester.isPast && { backgroundColor: isDark ? '#0a1a0f' : '#f0fdf4', borderColor: isDark ? '#0a2a15' : '#bbf7d0' }
                ]}
                onPress={() => handleSemesterPress(semester)}
                onLongPress={() => handleDeleteSemester(semester.id, semester.name)}
              >
                <View style={styles.semesterHeader}>
                  <View style={styles.semesterTitleRow}>
                    <Text style={[styles.semesterName, { color: theme.text }]}>{semester.name}</Text>
                    {semester.isPast && (
                      <View style={[styles.pastBadge, { backgroundColor: isDark ? '#0a2a15' : '#dcfce7' }]}>
                        <Text style={[styles.pastBadgeText, { color: theme.success }]}>Completed</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.semesterGPA, { color: theme.textSecondary }]}>
                    GPA: <Text style={[styles.semesterGPAValue, { color: theme.purple }]}>{formatGPA(gpaResult.gpa)}</Text>
                  </Text>
                </View>
                
                <View style={styles.semesterMeta}>
                  <Text style={[styles.semesterInfo, { color: theme.textSecondary }]}>
                    {courseCount} course{courseCount !== 1 ? 's' : ''} • {gpaResult.totalCreditHours || 0} credits
                  </Text>
                  
                  {(criticalCount > 0 || atRiskCount > 0) && (
                    <View style={styles.riskBadges}>
                      {criticalCount > 0 && (
                        <View style={[styles.riskBadge, { backgroundColor: isDark ? '#2a0a0d' : '#fee2e2' }]}>
                          <Text style={[styles.riskBadgeText, { color: theme.danger }]}>
                            🔴 {criticalCount}
                          </Text>
                        </View>
                      )}
                      {atRiskCount > 0 && (
                        <View style={[styles.riskBadge, { backgroundColor: isDark ? '#1a1500' : '#fef3c7' }]}>
                          <Text style={[styles.riskBadgeText, { color: theme.warning }]}>
                            🟡 {atRiskCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>
                
                <Text style={[styles.semesterArrow, { color: theme.textMuted }]}>→</Text>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Add Semester Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Semester</Text>
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Semester Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
              value={semesterName}
              onChangeText={setSemesterName}
              placeholder="e.g., Fall 2024"
              placeholderTextColor={theme.textMuted}
            />
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Term</Text>
            <View style={styles.termRow}>
              {['Fall', 'Spring', 'Summer'].map((term) => (
                <TouchableOpacity
                  key={term}
                  style={[
                    styles.termBtn,
                    { backgroundColor: theme.bgSecondary },
                    semesterTerm === term && { backgroundColor: theme.purple },
                  ]}
                  onPress={() => setSemesterTerm(term)}
                >
                  <Text
                    style={[
                      styles.termBtnText,
                      { color: theme.textSecondary },
                      semesterTerm === term && styles.termBtnTextActive,
                    ]}
                  >
                    {term}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Year</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text }]}
              value={semesterYear}
              onChangeText={setSemesterYear}
              placeholder="2024"
              placeholderTextColor={theme.textMuted}
              keyboardType="numeric"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: theme.bgSecondary }]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: theme.purple }]}
                onPress={handleAddSemester}
              >
                <Text style={styles.modalSaveText}>Add Semester</Text>
              </TouchableOpacity>
            </View>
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

      {/* Delete Semester Dialog */}
      <CustomDialog
        visible={deleteDialog.visible}
        title="Delete Semester"
        message={`Are you sure you want to delete "${deleteDialog.name}"? All courses in this semester will be deleted.`}
        onCancel={() => setDeleteDialog({ visible: false, id: null, name: '' })}
        onConfirm={confirmDeleteSemester}
        confirmText="Delete"
        confirmColor="#ef4444"
        icon="🗑️"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  
  // CGPA Card
  cgpaCard: {
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  cgpaCardLight: {
    backgroundColor: '#1e293b',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.1)',
  },
  cgpaLabel: {
    fontSize: 14,
    color: '#94a3b8',
    fontWeight: '500',
  },
  cgpaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  cgpaValue: {
    fontSize: 56,
    fontWeight: '700',
  },
  cgpaEmoji: {
    fontSize: 32,
    marginLeft: 12,
  },
  cgpaStatus: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  cgpaStats: {
    flexDirection: 'row',
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#f1f5f9',
  },
  statLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#334155',
    marginHorizontal: 16,
  },
  cgpaNote: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  currentSemesterPreview: {
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    width: '100%',
  },
  currentSemesterPreviewLight: {
    backgroundColor: 'rgba(99, 102, 241, 0.9)',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  currentSemesterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  previewArrow: {
    fontSize: 16,
    color: '#fbbf24',
    fontWeight: '700',
  },
  previewGPA: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fbbf24',
    marginTop: 4,
  },
  previewProjected: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  previewTapHint: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 6,
    fontStyle: 'italic',
  },
  
  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  actionBtnIcon: {
    fontSize: 20,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  
  // More Actions Row
  moreActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  moreActionBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  moreActionIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  moreActionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  moreActionBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  moreActionBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  
  // Add Semester Options
  addSemesterRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  addCurrentBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4f46e5',
  },
  addPastBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10b981',
  },
  addBtnIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  addBtnLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  addBtnHint: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  
  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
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
    textAlign: 'center',
  },
  
  // Semester Card
  semesterCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pastSemesterCard: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  semesterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  semesterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  semesterName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  pastBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pastBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#16a34a',
  },
  semesterGPA: {
    fontSize: 14,
    color: '#64748b',
  },
  semesterGPAValue: {
    fontWeight: '700',
    color: '#4f46e5',
  },
  semesterMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  semesterInfo: {
    fontSize: 14,
    color: '#64748b',
  },
  riskBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  riskBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  semesterArrow: {
    position: 'absolute',
    right: 16,
    top: '50%',
    fontSize: 20,
    color: '#94a3b8',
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
  termRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  termBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  termBtnActive: {
    backgroundColor: '#4f46e5',
  },
  termBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  termBtnTextActive: {
    color: '#fff',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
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
  smartToolsRow: {
    gap: 10,
    marginBottom: 24,
  },
  smartToolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    marginBottom: 2,
  },
  smartToolIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  smartToolContent: {
    flex: 1,
  },
  smartToolLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  smartToolHint: {
    fontSize: 12,
    marginTop: 2,
  },
  smartToolArrow: {
    fontSize: 18,
  },
});
