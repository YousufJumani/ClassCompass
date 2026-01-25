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
import { formatGPA, getCGPAStatus, calculateSemesterGPA, classifyCourseRisk } from '../logic/gradeLogic';
import CustomDialog from '../components/CustomDialog';

export default function GradesDashboardScreen({ navigation }) {
  const { state, addSemester, deleteSemester, setCurrentSemester } = useGrades();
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
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* CGPA Overview Card - Only from completed semesters */}
        <View style={styles.cgpaCard}>
          <Text style={styles.cgpaLabel}>Official CGPA</Text>
          <View style={styles.cgpaRow}>
            <Text style={[styles.cgpaValue, { color: cgpaStatus.color }]}>
              {formatGPA(computed.cgpa || 0)}
            </Text>
            <Text style={styles.cgpaEmoji}>{cgpaStatus.emoji}</Text>
          </View>
          <Text style={[styles.cgpaStatus, { color: cgpaStatus.color }]}>
            {cgpaStatus.status}
          </Text>
          <Text style={styles.cgpaNote}>Based on completed semesters only</Text>
          <View style={styles.cgpaStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{computed.totalCredits || 0}</Text>
              <Text style={styles.statLabel}>Credits</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{computed.totalCourses || 0}</Text>
              <Text style={styles.statLabel}>Courses</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{semesters.filter(s => s.isPast).length}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
          
          {/* Current semester preview if exists */}
          {(() => {
            const currentSemesters = semesters.filter(s => !s.isPast);
            if (currentSemesters.length === 0) return null;
            const currentSem = currentSemesters[0];
            return (
              <TouchableOpacity 
                style={styles.currentSemesterPreview}
                onPress={() => navigation.navigate('SemesterDetail', { semesterId: currentSem.id })}
                activeOpacity={0.7}
              >
                <View style={styles.currentSemesterHeader}>
                  <Text style={styles.previewLabel}>Current: {currentSem.name}</Text>
                  <Text style={styles.previewArrow}>→</Text>
                </View>
                <Text style={styles.previewGPA}>
                  GPA: {formatGPA(computed.currentSemesterGPA)} ({computed.currentSemesterCredits} CH)
                </Text>
                <Text style={styles.previewProjected}>
                  Projected CGPA: {formatGPA(computed.projectedCgpa || 0)}
                </Text>
                <Text style={styles.previewTapHint}>Tap to open</Text>
              </TouchableOpacity>
            );
          })()}
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#6366f1' }]}
            onPress={() => navigation.navigate('CGPACalculator')}
          >
            <Text style={styles.actionBtnIcon}>🎯</Text>
            <Text style={styles.actionBtnText}>CGPA Target</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]}
            onPress={() => navigation.navigate('WhatIfSimulator')}
          >
            <Text style={styles.actionBtnIcon}>🔮</Text>
            <Text style={styles.actionBtnText}>What-If</Text>
          </TouchableOpacity>
        </View>
        
        {/* More Actions Row */}
        <View style={styles.moreActionsRow}>
          <TouchableOpacity
            style={styles.moreActionBtn}
            onPress={() => navigation.navigate('BacklogCourses')}
          >
            <Text style={styles.moreActionIcon}>📋</Text>
            <Text style={styles.moreActionLabel}>Backlogs</Text>
            {(state.backlogCourses || []).filter(b => !b.isImproved).length > 0 && (
              <View style={[styles.moreActionBadge, { backgroundColor: '#ef4444' }]}>
                <Text style={styles.moreActionBadgeText}>
                  {(state.backlogCourses || []).filter(b => !b.isImproved).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.moreActionBtn}
            onPress={() => navigation.navigate('OnHoldCourses')}
          >
            <Text style={styles.moreActionIcon}>⏸️</Text>
            <Text style={styles.moreActionLabel}>On-Hold</Text>
            {(state.onHoldCourses || []).length > 0 && (
              <View style={[styles.moreActionBadge, { backgroundColor: '#3b82f6' }]}>
                <Text style={styles.moreActionBadgeText}>
                  {(state.onHoldCourses || []).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.moreActionBtn}
            onPress={() => navigation.navigate('Reminders')}
          >
            <Text style={styles.moreActionIcon}>🔔</Text>
            <Text style={styles.moreActionLabel}>Reminders</Text>
            {(() => {
              const now = new Date();
              const overdueCount = (state.reminders || []).filter(r => 
                new Date(r.dueDate) < now && !r.isCompleted
              ).length;
              if (overdueCount > 0) {
                return (
                  <View style={[styles.moreActionBadge, { backgroundColor: '#ef4444' }]}>
                    <Text style={styles.moreActionBadgeText}>{overdueCount}</Text>
                  </View>
                );
              }
              return null;
            })()}
          </TouchableOpacity>
        </View>

        {/* Add Semester Options */}
        <View style={styles.addSemesterRow}>
          <TouchableOpacity
            style={styles.addCurrentBtn}
            onPress={() => setShowAddModal(true)}
          >
            <Text style={styles.addBtnIcon}>📝</Text>
            <Text style={styles.addBtnLabel}>Current Semester</Text>
            <Text style={styles.addBtnHint}>Track marks in detail</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.addPastBtn}
            onPress={() => navigation.navigate('AddPastSemester')}
          >
            <Text style={styles.addBtnIcon}>⏮️</Text>
            <Text style={styles.addBtnLabel}>Past Semester</Text>
            <Text style={styles.addBtnHint}>Quick: name + CH + grade</Text>
          </TouchableOpacity>
        </View>

        {/* Semesters List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Semesters</Text>
        </View>

        {semesters.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📚</Text>
            <Text style={styles.emptyText}>No semesters yet</Text>
            <Text style={styles.emptySubtext}>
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
                style={[styles.semesterCard, semester.isPast && styles.pastSemesterCard]}
                onPress={() => handleSemesterPress(semester)}
                onLongPress={() => handleDeleteSemester(semester.id, semester.name)}
              >
                <View style={styles.semesterHeader}>
                  <View style={styles.semesterTitleRow}>
                    <Text style={styles.semesterName}>{semester.name}</Text>
                    {semester.isPast && (
                      <View style={styles.pastBadge}>
                        <Text style={styles.pastBadgeText}>Completed</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.semesterGPA}>
                    GPA: <Text style={styles.semesterGPAValue}>{formatGPA(gpaResult.gpa)}</Text>
                  </Text>
                </View>
                
                <View style={styles.semesterMeta}>
                  <Text style={styles.semesterInfo}>
                    {courseCount} course{courseCount !== 1 ? 's' : ''} • {gpaResult.totalCreditHours || 0} credits
                  </Text>
                  
                  {(criticalCount > 0 || atRiskCount > 0) && (
                    <View style={styles.riskBadges}>
                      {criticalCount > 0 && (
                        <View style={[styles.riskBadge, { backgroundColor: '#fee2e2' }]}>
                          <Text style={[styles.riskBadgeText, { color: '#ef4444' }]}>
                            🔴 {criticalCount}
                          </Text>
                        </View>
                      )}
                      {atRiskCount > 0 && (
                        <View style={[styles.riskBadge, { backgroundColor: '#fef3c7' }]}>
                          <Text style={[styles.riskBadgeText, { color: '#f59e0b' }]}>
                            🟡 {atRiskCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>
                
                <Text style={styles.semesterArrow}>→</Text>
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
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Semester</Text>
            
            <Text style={styles.inputLabel}>Semester Name</Text>
            <TextInput
              style={styles.input}
              value={semesterName}
              onChangeText={setSemesterName}
              placeholder="e.g., Fall 2024"
              placeholderTextColor="#9ca3af"
            />
            
            <Text style={styles.inputLabel}>Term</Text>
            <View style={styles.termRow}>
              {['Fall', 'Spring', 'Summer'].map((term) => (
                <TouchableOpacity
                  key={term}
                  style={[
                    styles.termBtn,
                    semesterTerm === term && styles.termBtnActive,
                  ]}
                  onPress={() => setSemesterTerm(term)}
                >
                  <Text
                    style={[
                      styles.termBtnText,
                      semesterTerm === term && styles.termBtnTextActive,
                    ]}
                  >
                    {term}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={styles.inputLabel}>Year</Text>
            <TextInput
              style={styles.input}
              value={semesterYear}
              onChangeText={setSemesterYear}
              placeholder="2024"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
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
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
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
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    width: '100%',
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
});
