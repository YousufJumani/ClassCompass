/**
 * CGPA Calculator Screen
 * Calculate required GPA to achieve target CGPA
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
import { calculateRequiredGPA, planCGPAPath, formatGPA, getCGPAStatus } from '../logic/gradeLogic';

export default function CGPACalculatorScreen({ navigation }) {
  const { state } = useGrades();
  const { theme, isDark } = useTheme();
  const { computed } = state;
  
  // Pre-fill with current data
  const [currentCGPA, setCurrentCGPA] = useState(computed.cgpa?.toString() || '');
  const [completedCredits, setCompletedCredits] = useState(computed.totalCredits?.toString() || '');
  const [upcomingCredits, setUpcomingCredits] = useState('18');
  const [targetCGPA, setTargetCGPA] = useState('3.0');
  const [planMode, setPlanMode] = useState('single'); // 'single', 'multi'
  const [numSemesters, setNumSemesters] = useState('4');
  
  // Calculate required GPA
  const result = useMemo(() => {
    const cCGPA = parseFloat(currentCGPA) || 0;
    const cCredits = parseFloat(completedCredits) || 0;
    const uCredits = parseFloat(upcomingCredits) || 0;
    const tCGPA = parseFloat(targetCGPA) || 0;
    
    if (cCredits === 0 && uCredits === 0) return null;
    
    return calculateRequiredGPA({
      currentCGPA: cCGPA,
      completedCredits: cCredits,
      upcomingCredits: uCredits,
      targetCGPA: tCGPA,
    });
  }, [currentCGPA, completedCredits, upcomingCredits, targetCGPA]);
  
  // Multi-semester planning
  const multiPlan = useMemo(() => {
    if (planMode !== 'multi') return null;
    
    const cCGPA = parseFloat(currentCGPA) || 0;
    const cCredits = parseFloat(completedCredits) || 0;
    const tCGPA = parseFloat(targetCGPA) || 0;
    const nSemesters = parseInt(numSemesters) || 4;
    const creditsPerSem = parseInt(upcomingCredits) || 18;
    
    const remainingSemesters = [];
    for (let i = 0; i < nSemesters; i++) {
      remainingSemesters.push({
        name: `Semester ${i + 1}`,
        credits: creditsPerSem,
      });
    }
    
    return planCGPAPath({
      currentCGPA: cCGPA,
      completedCredits: cCredits,
      targetCGPA: tCGPA,
      remainingSemesters,
    });
  }, [currentCGPA, completedCredits, targetCGPA, numSemesters, upcomingCredits, planMode]);

  const getDifficultyColor = (difficulty) => {
    const colors = {
      easy: theme.success,
      moderate: '#22c55e',
      hard: theme.warning,
      very_hard: '#f97316',
      impossible: theme.danger,
    };
    return colors[difficulty] || theme.textSecondary;
  };

  const getDifficultyEmoji = (difficulty) => {
    const emojis = {
      easy: '😊',
      moderate: '🙂',
      hard: '😤',
      very_hard: '😰',
      impossible: '😱',
    };
    return emojis[difficulty] || '🤔';
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.title, { color: theme.text }]}>CGPA Target Calculator</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Find out what GPA you need in upcoming semesters to reach your target
        </Text>

        {/* Input Section */}
        <View style={[styles.inputCard, { backgroundColor: theme.card }]}>
          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.text }]}>Current CGPA</Text>
              <Text style={[styles.inputHint, { color: theme.textMuted }]}>From completed semesters</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
                value={currentCGPA}
                onChangeText={setCurrentCGPA}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={theme.textMuted}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.text }]}>Credits Done</Text>
              <Text style={[styles.inputHint, { color: theme.textMuted }]}>Total completed</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
                value={completedCredits}
                onChangeText={setCompletedCredits}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={theme.textMuted}
              />
            </View>
          </View>
          
          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.text }]}>Target CGPA</Text>
              <Text style={[styles.inputHint, { color: theme.textMuted }]}>What you want</Text>
              <TextInput
                style={[styles.input, styles.inputHighlight, { backgroundColor: theme.primaryBg, color: theme.text, borderColor: theme.primary }]}
                value={targetCGPA}
                onChangeText={setTargetCGPA}
                keyboardType="decimal-pad"
                placeholder="3.00"
                placeholderTextColor={theme.textMuted}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.text }]}>Upcoming CH</Text>
              <Text style={[styles.inputHint, { color: theme.textMuted }]}>Next sem credits</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.bgSecondary, color: theme.text, borderColor: theme.border }]}
                value={upcomingCredits}
                onChangeText={setUpcomingCredits}
                keyboardType="numeric"
                placeholder="18"
                placeholderTextColor={theme.textMuted}
              />
            </View>
          </View>
        </View>

        {/* Plan Mode Toggle */}
        <View style={[styles.modeToggle, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[styles.modeBtn, { backgroundColor: theme.bgSecondary }, planMode === 'single' && { backgroundColor: theme.purple }]}
            onPress={() => setPlanMode('single')}
          >
            <Text style={[styles.modeBtnText, { color: theme.textSecondary }, planMode === 'single' && styles.modeBtnTextActive]}>
              1 Semester
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, { backgroundColor: theme.bgSecondary }, planMode === 'multi' && { backgroundColor: theme.purple }]}
            onPress={() => setPlanMode('multi')}
          >
            <Text style={[styles.modeBtnText, { color: theme.textSecondary }, planMode === 'multi' && styles.modeBtnTextActive]}>
              Multi-Semester
            </Text>
          </TouchableOpacity>
        </View>

        {planMode === 'multi' && (
          <View style={[styles.numSemRow, { backgroundColor: theme.card }]}>
            <Text style={[styles.numSemLabel, { color: theme.text }]}>Number of semesters:</Text>
            <View style={styles.numSemBtns}>
              {['2', '3', '4', '6', '8'].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={[styles.numSemBtn, { backgroundColor: theme.bgSecondary }, numSemesters === n && { backgroundColor: theme.purple }]}
                  onPress={() => setNumSemesters(n)}
                >
                  <Text style={[styles.numSemBtnText, { color: theme.textSecondary }, numSemesters === n && styles.numSemBtnTextActive]}>
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Single Semester Result */}
        {planMode === 'single' && result && (
          <View style={[styles.resultCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.resultLabel, { color: theme.textSecondary }]}>Required GPA this semester</Text>
            
            {result.status === 'impossible' ? (
              <View style={[styles.impossibleBox, { backgroundColor: isDark ? '#1a0507' : '#fee2e2' }]}>
                <Text style={styles.impossibleEmoji}>🚫</Text>
                <Text style={[styles.impossibleTitle, { color: theme.danger }]}>Target Impossible</Text>
                <Text style={[styles.impossibleText, { color: theme.textSecondary }]}>
                  Required GPA of {result.requiredGPA.toFixed(2)} exceeds maximum 4.0
                </Text>
                <Text style={[styles.impossibleHint, { color: theme.textMuted }]}>
                  Try a lower target or plan over multiple semesters
                </Text>
              </View>
            ) : result.status === 'guaranteed' ? (
              <View style={[styles.guaranteedBox, { backgroundColor: isDark ? '#0a2a15' : '#dcfce7' }]}>
                <Text style={styles.guaranteedEmoji}>🎉</Text>
                <Text style={[styles.guaranteedTitle, { color: theme.success }]}>Already Achieved!</Text>
                <Text style={[styles.guaranteedText, { color: theme.textSecondary }]}>
                  You've already secured this target. Any grades will maintain it!
                </Text>
              </View>
            ) : (
              <>
                <View style={[styles.gpaBox, { borderColor: getDifficultyColor(result.difficulty) }]}>
                  <Text style={[styles.gpaValue, { color: getDifficultyColor(result.difficulty) }]}>
                    {result.requiredGPA.toFixed(2)}
                  </Text>
                  <Text style={styles.gpaEmoji}>{getDifficultyEmoji(result.difficulty)}</Text>
                </View>
                
                <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(result.difficulty) + '20' }]}>
                  <Text style={[styles.difficultyText, { color: getDifficultyColor(result.difficulty) }]}>
                    {result.message}
                  </Text>
                </View>
              </>
            )}

            {/* Formula breakdown */}
            <View style={[styles.formulaCard, { backgroundColor: theme.bgSecondary }]}>
              <Text style={[styles.formulaTitle, { color: theme.text }]}>Calculation Breakdown</Text>
              <View style={styles.formulaRow}>
                <Text style={[styles.formulaLabel, { color: theme.textSecondary }]}>Target Total QP</Text>
                <Text style={[styles.formulaValue, { color: theme.text }]}>
                  {targetCGPA} × {(parseFloat(completedCredits) || 0) + (parseFloat(upcomingCredits) || 0)} = {((parseFloat(targetCGPA) || 0) * ((parseFloat(completedCredits) || 0) + (parseFloat(upcomingCredits) || 0))).toFixed(1)}
                </Text>
              </View>
              <View style={styles.formulaRow}>
                <Text style={[styles.formulaLabel, { color: theme.textSecondary }]}>Current QP</Text>
                <Text style={[styles.formulaValue, { color: theme.text }]}>
                  {currentCGPA} × {completedCredits} = {((parseFloat(currentCGPA) || 0) * (parseFloat(completedCredits) || 0)).toFixed(1)}
                </Text>
              </View>
              <View style={styles.formulaRow}>
                <Text style={[styles.formulaLabel, { color: theme.textSecondary }]}>QP Needed</Text>
                <Text style={[styles.formulaValue, { color: theme.text }]}>
                  {result?.neededQualityPoints?.toFixed(1) || 0}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Multi-Semester Plan */}
        {planMode === 'multi' && multiPlan && (
          <View style={[styles.multiResultCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.multiTitle, { color: theme.text }]}>Semester-by-Semester Plan</Text>
            
            {!multiPlan.isPossible ? (
              <View style={[styles.impossibleBox, { backgroundColor: isDark ? '#1a0507' : '#fee2e2' }]}>
                <Text style={styles.impossibleEmoji}>🚫</Text>
                <Text style={[styles.impossibleTitle, { color: theme.danger }]}>Target Impossible</Text>
                <Text style={[styles.impossibleText, { color: theme.textSecondary }]}>
                  Even with perfect 4.0 GPA every semester, target cannot be achieved
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.avgGpaRow}>
                  <Text style={styles.avgGpaLabel}>Average GPA needed per semester:</Text>
                  <Text style={[styles.avgGpaValue, { color: getDifficultyColor(multiPlan.averageRequiredGPA >= 3.7 ? 'very_hard' : multiPlan.averageRequiredGPA >= 3.0 ? 'hard' : 'moderate') }]}>
                    {multiPlan.averageRequiredGPA.toFixed(2)}
                  </Text>
                </View>
                
                {multiPlan.semesterPlans.map((plan, index) => (
                  <View key={index} style={styles.semesterPlanCard}>
                    <View style={styles.semesterPlanHeader}>
                      <Text style={styles.semesterPlanName}>{plan.semesterName}</Text>
                      <Text style={styles.semesterPlanCredits}>{plan.credits} credits</Text>
                    </View>
                    
                    <View style={styles.semesterPlanBody}>
                      <View style={styles.semesterPlanGpa}>
                        <Text style={styles.semesterPlanGpaLabel}>Target GPA</Text>
                        <Text style={[
                          styles.semesterPlanGpaValue,
                          { color: plan.isPossible ? getDifficultyColor(plan.suggestedGPA >= 3.7 ? 'very_hard' : 'moderate') : '#ef4444' }
                        ]}>
                          {plan.suggestedGPA.toFixed(2)}
                        </Text>
                      </View>
                      
                      <View style={styles.semesterPlanProjected}>
                        <Text style={styles.semesterPlanProjectedLabel}>Projected CGPA</Text>
                        <Text style={styles.semesterPlanProjectedValue}>
                          {plan.projectedCGPA.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                    
                    {/* Progress bar to target */}
                    <View style={styles.progressContainer}>
                      <View style={styles.progressBg}>
                        <View 
                          style={[
                            styles.progressFill, 
                            { 
                              width: `${Math.min((plan.projectedCGPA / parseFloat(targetCGPA)) * 100, 100)}%`,
                              backgroundColor: plan.projectedCGPA >= parseFloat(targetCGPA) ? '#10b981' : '#6366f1',
                            }
                          ]} 
                        />
                      </View>
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {/* Quick Target Buttons */}
        <View style={styles.quickTargets}>
          <Text style={styles.quickTargetsTitle}>Quick Targets</Text>
          <View style={styles.quickTargetBtns}>
            {['2.5', '3.0', '3.5', '3.7', '4.0'].map((target) => (
              <TouchableOpacity
                key={target}
                style={[
                  styles.quickTargetBtn,
                  targetCGPA === target && styles.quickTargetBtnActive,
                ]}
                onPress={() => setTargetCGPA(target)}
              >
                <Text style={[
                  styles.quickTargetBtnText,
                  targetCGPA === target && styles.quickTargetBtnTextActive,
                ]}>
                  {target}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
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
  
  // Input Card
  inputCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 2,
  },
  inputHint: {
    fontSize: 10,
    color: '#94a3b8',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  inputHighlight: {
    backgroundColor: '#eef2ff',
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  
  // Mode Toggle
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  modeBtnActive: {
    backgroundColor: '#fff',
  },
  modeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  modeBtnTextActive: {
    color: '#1e293b',
  },
  
  // Num Semesters
  numSemRow: {
    marginBottom: 16,
  },
  numSemLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  numSemBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  numSemBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  numSemBtnActive: {
    backgroundColor: '#4f46e5',
  },
  numSemBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748b',
  },
  numSemBtnTextActive: {
    color: '#fff',
  },
  
  // Result Card
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  resultLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gpaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 16,
    borderWidth: 3,
    marginBottom: 16,
    gap: 12,
  },
  gpaValue: {
    fontSize: 56,
    fontWeight: '800',
  },
  gpaEmoji: {
    fontSize: 40,
  },
  difficultyBadge: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  difficultyText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  
  // Impossible/Guaranteed boxes
  impossibleBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  impossibleEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  impossibleTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 8,
  },
  impossibleText: {
    fontSize: 14,
    color: '#7f1d1d',
    textAlign: 'center',
    marginBottom: 8,
  },
  impossibleHint: {
    fontSize: 13,
    color: '#991b1b',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  guaranteedBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  guaranteedEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  guaranteedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#16a34a',
    marginBottom: 8,
  },
  guaranteedText: {
    fontSize: 14,
    color: '#166534',
    textAlign: 'center',
  },
  
  // Formula Card
  formulaCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
  },
  formulaTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  formulaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  formulaLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  formulaValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  
  // Multi Result
  multiResultCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  multiTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
  },
  avgGpaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  avgGpaLabel: {
    fontSize: 13,
    color: '#64748b',
    flex: 1,
  },
  avgGpaValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  semesterPlanCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  semesterPlanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  semesterPlanName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  semesterPlanCredits: {
    fontSize: 13,
    color: '#64748b',
  },
  semesterPlanBody: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  semesterPlanGpa: {
    alignItems: 'center',
  },
  semesterPlanGpaLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 2,
  },
  semesterPlanGpaValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  semesterPlanProjected: {
    alignItems: 'center',
  },
  semesterPlanProjectedLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 2,
  },
  semesterPlanProjectedValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#6366f1',
  },
  progressContainer: {
    marginTop: 4,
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
  
  // Quick Targets
  quickTargets: {
    marginTop: 8,
  },
  quickTargetsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 10,
  },
  quickTargetBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  quickTargetBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  quickTargetBtnActive: {
    backgroundColor: '#4f46e5',
  },
  quickTargetBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748b',
  },
  quickTargetBtnTextActive: {
    color: '#fff',
  },
});
