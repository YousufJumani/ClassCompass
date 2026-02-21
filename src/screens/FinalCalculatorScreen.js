import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';

// NED Grade Scale
const GRADE_SCALE = [
  { grade: 'A', min: 85, points: 4.0 },
  { grade: 'A-', min: 80, points: 3.7 },
  { grade: 'B+', min: 75, points: 3.4 },
  { grade: 'B', min: 70, points: 3.0 },
  { grade: 'B-', min: 65, points: 2.7 },
  { grade: 'C+', min: 60, points: 2.4 },
  { grade: 'C', min: 55, points: 2.0 },
  { grade: 'C-', min: 50, points: 1.7 },
  { grade: 'D+', min: 45, points: 1.4 },
  { grade: 'D', min: 40, points: 1.0 },
  { grade: 'F', min: 0, points: 0.0 },
];

const getGradeFromPercentage = (pct) => {
  for (const g of GRADE_SCALE) {
    if (pct >= g.min) return g;
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1];
};

const getGradeColor = (grade) => {
  if (['A', 'A-'].includes(grade)) return '#10b981';
  if (['B+', 'B', 'B-'].includes(grade)) return '#3b82f6';
  if (['C+', 'C', 'C-'].includes(grade)) return '#f59e0b';
  if (['D+', 'D'].includes(grade)) return '#f97316';
  return '#ef4444';
};

export default function FinalCalculatorScreen({ navigation }) {
  const { state } = useGrades();
  const { theme } = useTheme();
  
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [currentMarks, setCurrentMarks] = useState('');
  const [currentTotal, setCurrentTotal] = useState('');
  const [finalWeight, setFinalWeight] = useState('50');
  const [targetGrade, setTargetGrade] = useState('B');

  // Get current semester courses
  const currentCourses = useMemo(() => {
    const currentSem = (state.semesters || []).find(s => !s.isPast && !s.isComplete);
    return currentSem?.courses || [];
  }, [state.semesters]);

  // Calculate what's needed
  const calculation = useMemo(() => {
    const marks = parseFloat(currentMarks) || 0;
    const total = parseFloat(currentTotal) || 100;
    const weight = parseFloat(finalWeight) || 50;
    
    if (total <= 0 || weight <= 0 || weight > 100) return null;
    
    const currentPct = (marks / total) * 100;
    const currentWeight = 100 - weight;
    const currentContribution = (currentPct * currentWeight) / 100;
    
    // For each possible grade
    const results = GRADE_SCALE.map(g => {
      const needed = g.min;
      // needed = currentContribution + (finalScore * finalWeight / 100)
      // finalScore = (needed - currentContribution) * 100 / finalWeight
      const requiredFinalPct = ((needed - currentContribution) * 100) / weight;
      
      return {
        grade: g.grade,
        points: g.points,
        minTotal: g.min,
        requiredFinal: requiredFinalPct,
        isPossible: requiredFinalPct <= 100 && requiredFinalPct >= 0,
        isGuaranteed: requiredFinalPct <= 0,
      };
    });
    
    // Find current standing (if they get 0 on final)
    const worstCase = currentContribution;
    const worstGrade = getGradeFromPercentage(worstCase);
    
    // Find what they'll get if they get 100 on final
    const bestCase = currentContribution + weight;
    const bestGrade = getGradeFromPercentage(bestCase);
    
    // Current projected (if they maintain same performance)
    const projected = currentContribution + (currentPct * weight / 100);
    const projectedGrade = getGradeFromPercentage(projected);
    
    return {
      currentPct,
      currentContribution,
      results,
      worstCase: { pct: worstCase, grade: worstGrade },
      bestCase: { pct: bestCase, grade: bestGrade },
      projected: { pct: projected, grade: projectedGrade },
    };
  }, [currentMarks, currentTotal, finalWeight]);

  // Target grade result
  const targetResult = useMemo(() => {
    if (!calculation) return null;
    return calculation.results.find(r => r.grade === targetGrade);
  }, [calculation, targetGrade]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Final Grade Calculator</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Quick Select Course */}
        {currentCourses.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Select Course</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {currentCourses.map(course => (
                <TouchableOpacity
                  key={course.id}
                  style={[
                    styles.courseChip,
                    { borderColor: theme.border },
                    selectedCourse?.id === course.id && { backgroundColor: theme.primary, borderColor: theme.primary }
                  ]}
                  onPress={() => {
                    setSelectedCourse(course);
                    // Auto-fill if course has marks
                    // This is simplified - would need actual course mark calculation
                  }}
                >
                  <Text style={[
                    styles.courseChipText,
                    { color: theme.textSecondary },
                    selectedCourse?.id === course.id && { color: '#fff' }
                  ]}>
                    {course.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Input Section */}
        <View style={[styles.inputCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.inputCardTitle, { color: theme.text }]}>📊 Your Current Marks</Text>
          
          <View style={styles.inputRow}>
            <View style={styles.inputCol}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Marks Obtained</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., 35"
                placeholderTextColor={theme.textSecondary}
                keyboardType="decimal-pad"
                value={currentMarks}
                onChangeText={setCurrentMarks}
              />
            </View>
            <Text style={[styles.inputDivider, { color: theme.textSecondary }]}>/</Text>
            <View style={styles.inputCol}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Total Marks</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., 50"
                placeholderTextColor={theme.textSecondary}
                keyboardType="decimal-pad"
                value={currentTotal}
                onChangeText={setCurrentTotal}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputCol, { flex: 1 }]}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Final Exam Weight (%)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }]}
                placeholder="50"
                placeholderTextColor={theme.textSecondary}
                keyboardType="decimal-pad"
                value={finalWeight}
                onChangeText={setFinalWeight}
              />
            </View>
          </View>
          
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            💡 Example: If you got 35/50 in mid+assignments (50% of grade), and final is worth 50%
          </Text>
        </View>

        {/* Target Grade Selector */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>🎯 I Want to Get</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gradeSelector}>
            {GRADE_SCALE.slice(0, -1).map(g => (
              <TouchableOpacity
                key={g.grade}
                style={[
                  styles.gradeChip,
                  { backgroundColor: theme.card, borderColor: theme.border },
                  targetGrade === g.grade && { backgroundColor: getGradeColor(g.grade), borderColor: getGradeColor(g.grade) }
                ]}
                onPress={() => setTargetGrade(g.grade)}
              >
                <Text style={[
                  styles.gradeChipText,
                  { color: theme.text },
                  targetGrade === g.grade && { color: '#fff' }
                ]}>
                  {g.grade}
                </Text>
                <Text style={[
                  styles.gradeChipPoints,
                  { color: theme.textSecondary },
                  targetGrade === g.grade && { color: 'rgba(255,255,255,0.8)' }
                ]}>
                  {g.points.toFixed(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Results */}
        {calculation && targetResult && (
          <>
            {/* Main Result Card */}
            <View style={[
              styles.resultCard, 
              { backgroundColor: targetResult.isPossible ? (targetResult.isGuaranteed ? '#10b98115' : theme.primary + '15') : '#ef444415' }
            ]}>
              {targetResult.isGuaranteed ? (
                <>
                  <Text style={styles.resultEmoji}>🎉</Text>
                  <Text style={[styles.resultTitle, { color: '#10b981' }]}>
                    You've Already Secured {targetGrade}!
                  </Text>
                  <Text style={[styles.resultSubtitle, { color: theme.textSecondary }]}>
                    Even if you get 0 on the final, you'll still get at least {targetGrade}
                  </Text>
                </>
              ) : targetResult.isPossible ? (
                <>
                  <Text style={styles.resultEmoji}>📝</Text>
                  <Text style={[styles.resultTitle, { color: theme.primary }]}>
                    You Need {targetResult.requiredFinal.toFixed(1)}% on Final
                  </Text>
                  <Text style={[styles.resultSubtitle, { color: theme.textSecondary }]}>
                    Score at least {targetResult.requiredFinal.toFixed(1)}% on your final exam to get {targetGrade}
                  </Text>
                  {targetResult.requiredFinal > 80 && (
                    <View style={[styles.warningBox, { backgroundColor: '#f59e0b20' }]}>
                      <Ionicons name="warning" size={16} color="#f59e0b" />
                      <Text style={styles.warningText}>That's a high bar! Consider aiming for a more realistic grade.</Text>
                    </View>
                  )}
                </>
              ) : (
                <>
                  <Text style={styles.resultEmoji}>😔</Text>
                  <Text style={[styles.resultTitle, { color: '#ef4444' }]}>
                    {targetGrade} is Not Achievable
                  </Text>
                  <Text style={[styles.resultSubtitle, { color: theme.textSecondary }]}>
                    Even with 100% on the final, you can't reach {targetGrade}. Best possible: {calculation.bestCase.grade.grade}
                  </Text>
                </>
              )}
            </View>

            {/* Scenario Cards */}
            <View style={styles.scenarioRow}>
              <View style={[styles.scenarioCard, { backgroundColor: theme.card }]}>
                <Text style={[styles.scenarioLabel, { color: theme.textSecondary }]}>😰 Worst Case</Text>
                <Text style={[styles.scenarioGrade, { color: '#ef4444' }]}>{calculation.worstCase.grade.grade}</Text>
                <Text style={[styles.scenarioDetail, { color: theme.textSecondary }]}>If you get 0%</Text>
              </View>
              <View style={[styles.scenarioCard, { backgroundColor: theme.card }]}>
                <Text style={[styles.scenarioLabel, { color: theme.textSecondary }]}>📊 Projected</Text>
                <Text style={[styles.scenarioGrade, { color: getGradeColor(calculation.projected.grade.grade) }]}>
                  {calculation.projected.grade.grade}
                </Text>
                <Text style={[styles.scenarioDetail, { color: theme.textSecondary }]}>Same performance</Text>
              </View>
              <View style={[styles.scenarioCard, { backgroundColor: theme.card }]}>
                <Text style={[styles.scenarioLabel, { color: theme.textSecondary }]}>🚀 Best Case</Text>
                <Text style={[styles.scenarioGrade, { color: '#10b981' }]}>{calculation.bestCase.grade.grade}</Text>
                <Text style={[styles.scenarioDetail, { color: theme.textSecondary }]}>If you get 100%</Text>
              </View>
            </View>

            {/* All Grades Breakdown */}
            <View style={[styles.breakdownCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.breakdownTitle, { color: theme.text }]}>📋 Full Breakdown</Text>
              {calculation.results.filter(r => r.isPossible || r.grade === 'F').map(r => (
                <View key={r.grade} style={[styles.breakdownRow, { borderBottomColor: theme.border }]}>
                  <View style={styles.breakdownLeft}>
                    <Text style={[styles.breakdownGrade, { color: getGradeColor(r.grade) }]}>{r.grade}</Text>
                    <Text style={[styles.breakdownPoints, { color: theme.textSecondary }]}>({r.points.toFixed(1)})</Text>
                  </View>
                  <View style={styles.breakdownRight}>
                    {r.isGuaranteed ? (
                      <Text style={[styles.breakdownNeeded, { color: '#10b981' }]}>✓ Secured</Text>
                    ) : r.isPossible ? (
                      <Text style={[styles.breakdownNeeded, { color: theme.text }]}>
                        Need {r.requiredFinal.toFixed(1)}% on final
                      </Text>
                    ) : (
                      <Text style={[styles.breakdownNeeded, { color: '#ef4444' }]}>Not possible</Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {!calculation && (
          <View style={[styles.emptyState, { backgroundColor: theme.card }]}>
            <Text style={{ fontSize: 48 }}>🧮</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Enter Your Marks</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Input your current marks and final exam weight to see what you need to score
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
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
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  courseChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  courseChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  inputCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  inputCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  inputDivider: {
    fontSize: 24,
    paddingBottom: 8,
  },
  hint: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
    lineHeight: 18,
  },
  gradeSelector: {
    flexDirection: 'row',
  },
  gradeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
    alignItems: 'center',
    minWidth: 55,
  },
  gradeChipText: {
    fontSize: 18,
    fontWeight: '700',
  },
  gradeChipPoints: {
    fontSize: 10,
    marginTop: 2,
  },
  resultCard: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  resultEmoji: {
    fontSize: 40,
    marginBottom: 12,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  resultSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  warningText: {
    color: '#f59e0b',
    fontSize: 12,
    flex: 1,
  },
  scenarioRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  scenarioCard: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  scenarioLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  scenarioGrade: {
    fontSize: 24,
    fontWeight: '700',
  },
  scenarioDetail: {
    fontSize: 10,
    marginTop: 2,
  },
  breakdownCard: {
    padding: 16,
    borderRadius: 16,
  },
  breakdownTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  breakdownGrade: {
    fontSize: 16,
    fontWeight: '700',
    width: 30,
  },
  breakdownPoints: {
    fontSize: 12,
  },
  breakdownRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  breakdownNeeded: {
    fontSize: 13,
  },
  emptyState: {
    padding: 40,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
});
