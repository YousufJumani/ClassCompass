import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSubjects } from '../store/subjectsStore';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { computeSubjectMetrics } from '../logic/attendanceLogic';

const SCHEDULE_KEY = '@class_schedule';
const { width } = Dimensions.get('window');

export default function InsightsScreen({ navigation }) {
  const { subjects } = useSubjects();
  const { state } = useGrades();
  const { theme } = useTheme();
  const [schedule, setSchedule] = useState([]);

  const activeSubjects = subjects.filter(s => !s.archived);

  useEffect(() => {
    AsyncStorage.getItem(SCHEDULE_KEY)
      .then(saved => {
        if (saved) setSchedule(JSON.parse(saved).classes || []);
      })
      .catch(() => {});
  }, []);

  // Attendance Insights
  const attendanceInsights = useMemo(() => {
    if (activeSubjects.length === 0) return null;

    const subjectStats = activeSubjects.map(s => {
      const metrics = computeSubjectMetrics(s);
      const sessions = s.sessions || [];
      
      // Count by day of week
      const dayAbsences = [0, 0, 0, 0, 0, 0, 0];
      sessions.forEach(sess => {
        if (sess.status === 'absent') {
          const date = new Date(sess.date);
          dayAbsences[date.getDay()]++;
        }
      });
      
      return {
        ...s,
        metrics,
        dayAbsences,
        totalAbsences: sessions.filter(s => s.status === 'absent').length,
        totalPresent: sessions.filter(s => s.status === 'present').length,
      };
    });

    // Aggregate day absences
    const totalDayAbsences = [0, 0, 0, 0, 0, 0, 0];
    subjectStats.forEach(s => {
      s.dayAbsences.forEach((count, i) => {
        totalDayAbsences[i] += count;
      });
    });

    // Find worst day
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let worstDayIndex = 0;
    let maxAbsences = 0;
    totalDayAbsences.forEach((count, i) => {
      if (count > maxAbsences) {
        maxAbsences = count;
        worstDayIndex = i;
      }
    });

    // Find most skipped subject
    const mostSkipped = subjectStats.reduce((prev, curr) => 
      curr.totalAbsences > (prev?.totalAbsences || 0) ? curr : prev
    , null);

    // Find subject with best attendance
    const bestAttendance = subjectStats.reduce((prev, curr) => 
      curr.metrics.currentPercent > (prev?.metrics?.currentPercent || 0) ? curr : prev
    , null);

    // Subjects at risk
    const atRisk = subjectStats.filter(s => s.metrics.currentPercent < (s.minPercent || 75));
    const warning = subjectStats.filter(s => 
      s.metrics.currentPercent >= (s.minPercent || 75) && 
      s.metrics.currentPercent < (s.minPercent || 75) + 5
    );

    // Calculate semester projection
    const totalRequired = subjectStats.reduce((sum, s) => sum + (s.plannedTotalClasses || 0), 0);
    const totalHeld = subjectStats.reduce((sum, s) => sum + (s.metrics.held || 0), 0);
    const totalAttended = subjectStats.reduce((sum, s) => sum + (s.metrics.attended || 0), 0);
    const currentRate = totalHeld > 0 ? totalAttended / totalHeld : 1;
    const projectedEnd = currentRate * 100;

    // Classes remaining
    const totalRemaining = totalRequired - totalHeld;

    return {
      subjectStats,
      worstDay: { day: days[worstDayIndex], count: maxAbsences },
      mostSkipped,
      bestAttendance,
      atRisk,
      warning,
      projectedEnd,
      totalRemaining,
      totalHeld,
      totalAttended,
      dayAbsences: totalDayAbsences,
    };
  }, [activeSubjects]);

  // Grade Insights
  const gradeInsights = useMemo(() => {
    const semesters = state.semesters || [];
    if (semesters.length === 0) return null;

    const pastSemesters = semesters.filter(s => s.isPast);
    const currentSem = semesters.find(s => !s.isPast && !s.isComplete);

    // Calculate cumulative CGPA trend
    let cumulativeCredits = 0;
    let cumulativeQP = 0;
    const cgpaTrend = pastSemesters.map(sem => {
      let semCredits = 0;
      let semQP = 0;
      (sem.courses || []).forEach(c => {
        const gp = c.finalGradePoint ?? 0;
        semCredits += c.creditHours;
        semQP += gp * c.creditHours;
      });
      
      cumulativeCredits += semCredits;
      cumulativeQP += semQP;
      
      return {
        name: sem.name,
        sgpa: semCredits > 0 ? semQP / semCredits : 0,
        cgpa: cumulativeCredits > 0 ? cumulativeQP / cumulativeCredits : 0,
      };
    });

    // Is CGPA improving?
    const isImproving = cgpaTrend.length >= 2 && 
      cgpaTrend[cgpaTrend.length - 1].cgpa > cgpaTrend[cgpaTrend.length - 2].cgpa;

    // Best and worst semesters
    const bestSem = cgpaTrend.reduce((prev, curr) => 
      curr.sgpa > (prev?.sgpa || 0) ? curr : prev
    , null);
    const worstSem = cgpaTrend.reduce((prev, curr) => 
      prev === null || curr.sgpa < prev.sgpa ? curr : prev
    , null);

    // Credits completed
    const totalCreditsCompleted = cumulativeCredits;
    const currentCGPA = cumulativeCredits > 0 ? cumulativeQP / cumulativeCredits : 0;

    return {
      cgpaTrend,
      isImproving,
      bestSem,
      worstSem,
      totalCreditsCompleted,
      currentCGPA,
      pastSemesterCount: pastSemesters.length,
    };
  }, [state.semesters]);

  // Generate tips
  const tips = useMemo(() => {
    const tips = [];
    
    if (attendanceInsights?.worstDay?.count > 3) {
      tips.push({
        icon: '📅',
        title: `${attendanceInsights.worstDay.day} Problem`,
        message: `You've missed ${attendanceInsights.worstDay.count} classes on ${attendanceInsights.worstDay.day}s. Try to schedule important things on other days.`,
        type: 'warning',
      });
    }
    
    if (attendanceInsights?.atRisk?.length > 0) {
      tips.push({
        icon: '🚨',
        title: 'Attendance Emergency',
        message: `${attendanceInsights.atRisk.length} subject(s) are below minimum attendance. Prioritize attending these classes!`,
        type: 'danger',
      });
    }
    
    if (attendanceInsights?.projectedEnd < 75) {
      tips.push({
        icon: '📉',
        title: 'Projected Shortfall',
        message: `At your current rate, you'll end at ${attendanceInsights.projectedEnd.toFixed(0)}% overall. You need to improve attendance.`,
        type: 'danger',
      });
    }
    
    if (gradeInsights?.isImproving) {
      tips.push({
        icon: '📈',
        title: 'CGPA Improving!',
        message: `Your CGPA has improved from the previous semester. Keep up the momentum!`,
        type: 'success',
      });
    }
    
    if (gradeInsights?.currentCGPA > 3.0) {
      tips.push({
        icon: '⭐',
        title: 'Great Standing',
        message: `Your CGPA of ${gradeInsights.currentCGPA.toFixed(2)} puts you in good standing. Maintain it!`,
        type: 'success',
      });
    }
    
    if (attendanceInsights?.bestAttendance) {
      tips.push({
        icon: '🏆',
        title: 'Best Attendance',
        message: `${attendanceInsights.bestAttendance.name} has your best attendance at ${attendanceInsights.bestAttendance.metrics.currentPercent.toFixed(0)}%`,
        type: 'info',
      });
    }
    
    return tips;
  }, [attendanceInsights, gradeInsights]);

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Smart Insights</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tips Section */}
        {tips.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>💡 Personalized Tips</Text>
            {tips.map((tip, index) => (
              <View 
                key={index} 
                style={[
                  styles.tipCard, 
                  { backgroundColor: theme.card },
                  tip.type === 'danger' && { borderLeftColor: '#ef4444' },
                  tip.type === 'warning' && { borderLeftColor: '#f59e0b' },
                  tip.type === 'success' && { borderLeftColor: '#10b981' },
                  tip.type === 'info' && { borderLeftColor: '#3b82f6' },
                ]}
              >
                <Text style={styles.tipIcon}>{tip.icon}</Text>
                <View style={styles.tipContent}>
                  <Text style={[styles.tipTitle, { color: theme.text }]}>{tip.title}</Text>
                  <Text style={[styles.tipMessage, { color: theme.textSecondary }]}>{tip.message}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Absence Pattern */}
        {attendanceInsights && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>📊 Absence Pattern by Day</Text>
            <View style={[styles.chartCard, { backgroundColor: theme.card }]}>
              <View style={styles.barChart}>
                {attendanceInsights.dayAbsences.map((count, index) => {
                  const maxCount = Math.max(...attendanceInsights.dayAbsences, 1);
                  const height = (count / maxCount) * 80;
                  return (
                    <View key={index} style={styles.barContainer}>
                      <Text style={[styles.barValue, { color: theme.textSecondary }]}>{count}</Text>
                      <View 
                        style={[
                          styles.bar, 
                          { 
                            height: Math.max(height, 4),
                            backgroundColor: count === Math.max(...attendanceInsights.dayAbsences) && count > 0 
                              ? '#ef4444' 
                              : theme.primary + '80'
                          }
                        ]} 
                      />
                      <Text style={[styles.barLabel, { color: theme.textSecondary }]}>{days[index]}</Text>
                    </View>
                  );
                })}
              </View>
              <Text style={[styles.chartHint, { color: theme.textSecondary }]}>
                {attendanceInsights.worstDay.count > 0 
                  ? `⚠️ You tend to miss more classes on ${attendanceInsights.worstDay.day}s`
                  : '✓ No clear pattern of absences'}
              </Text>
            </View>
          </View>
        )}

        {/* Subject Ranking */}
        {attendanceInsights && attendanceInsights.subjectStats.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>📈 Subject Attendance Ranking</Text>
            {attendanceInsights.subjectStats
              .sort((a, b) => b.metrics.currentPercent - a.metrics.currentPercent)
              .map((subject, index) => (
                <View key={subject.id} style={[styles.rankItem, { backgroundColor: theme.card }]}>
                  <View style={[
                    styles.rankBadge,
                    { backgroundColor: index === 0 ? '#fbbf24' : index === 1 ? '#94a3b8' : index === 2 ? '#cd7f32' : theme.bg }
                  ]}>
                    <Text style={[styles.rankNumber, { color: index < 3 ? '#fff' : theme.text }]}>
                      {index + 1}
                    </Text>
                  </View>
                  <View style={styles.rankInfo}>
                    <Text style={[styles.rankName, { color: theme.text }]}>{subject.name}</Text>
                    <View style={styles.rankProgressContainer}>
                      <View style={[styles.rankProgressBg, { backgroundColor: theme.bg }]}>
                        <View 
                          style={[
                            styles.rankProgress,
                            { 
                              width: `${Math.min(subject.metrics.currentPercent, 100)}%`,
                              backgroundColor: subject.metrics.currentPercent >= 75 ? '#10b981' : 
                                             subject.metrics.currentPercent >= 65 ? '#f59e0b' : '#ef4444'
                            }
                          ]} 
                        />
                      </View>
                      <Text style={[styles.rankPercent, { color: theme.textSecondary }]}>
                        {subject.metrics.currentPercent.toFixed(0)}%
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
          </View>
        )}

        {/* CGPA Trend */}
        {gradeInsights && gradeInsights.cgpaTrend.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>📚 CGPA Progress</Text>
            <View style={[styles.trendCard, { backgroundColor: theme.card }]}>
              <View style={styles.trendRow}>
                {gradeInsights.cgpaTrend.map((sem, index) => (
                  <View key={index} style={styles.trendItem}>
                    <View style={[styles.trendDot, { backgroundColor: theme.primary }]}>
                      <Text style={styles.trendValue}>{sem.cgpa.toFixed(2)}</Text>
                    </View>
                    <Text style={[styles.trendLabel, { color: theme.textSecondary }]} numberOfLines={1}>
                      {sem.name.replace('Semester ', 'Sem ')}
                    </Text>
                  </View>
                ))}
              </View>
              {gradeInsights.cgpaTrend.length > 1 && (
                <View style={[styles.trendLine, { backgroundColor: theme.primary + '30' }]} />
              )}
            </View>
            
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, { backgroundColor: theme.card }]}>
                <Text style={[styles.statCardValue, { color: theme.primary }]}>
                  {gradeInsights.currentCGPA.toFixed(2)}
                </Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Current CGPA</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.card }]}>
                <Text style={[styles.statCardValue, { color: '#10b981' }]}>
                  {gradeInsights.totalCreditsCompleted}
                </Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Credits Done</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.card }]}>
                <Text style={[styles.statCardValue, { color: '#f59e0b' }]}>
                  {gradeInsights.bestSem?.sgpa.toFixed(2) || '--'}
                </Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Best SGPA</Text>
              </View>
            </View>
          </View>
        )}

        {/* Projection */}
        {attendanceInsights && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>🔮 Semester Projection</Text>
            <View style={[styles.projectionCard, { backgroundColor: theme.card }]}>
              <View style={styles.projectionRow}>
                <View style={styles.projectionItem}>
                  <Text style={[styles.projectionValue, { 
                    color: attendanceInsights.projectedEnd >= 75 ? '#10b981' : '#ef4444' 
                  }]}>
                    {attendanceInsights.projectedEnd.toFixed(0)}%
                  </Text>
                  <Text style={[styles.projectionLabel, { color: theme.textSecondary }]}>
                    Projected End
                  </Text>
                </View>
                <View style={[styles.projectionDivider, { backgroundColor: theme.border }]} />
                <View style={styles.projectionItem}>
                  <Text style={[styles.projectionValue, { color: theme.primary }]}>
                    {attendanceInsights.totalRemaining}
                  </Text>
                  <Text style={[styles.projectionLabel, { color: theme.textSecondary }]}>
                    Classes Left
                  </Text>
                </View>
                <View style={[styles.projectionDivider, { backgroundColor: theme.border }]} />
                <View style={styles.projectionItem}>
                  <Text style={[styles.projectionValue, { color: theme.text }]}>
                    {attendanceInsights.totalHeld}
                  </Text>
                  <Text style={[styles.projectionLabel, { color: theme.textSecondary }]}>
                    Classes Held
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Empty State */}
        {!attendanceInsights && !gradeInsights && (
          <View style={[styles.emptyState, { backgroundColor: theme.card }]}>
            <Text style={{ fontSize: 48 }}>📊</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Data Yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Add subjects and track attendance to see insights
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
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  tipCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  tipIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  tipMessage: {
    fontSize: 13,
    lineHeight: 18,
  },
  chartCard: {
    padding: 16,
    borderRadius: 16,
  },
  barChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    paddingTop: 20,
  },
  barContainer: {
    alignItems: 'center',
    flex: 1,
  },
  barValue: {
    fontSize: 10,
    marginBottom: 4,
  },
  bar: {
    width: 24,
    borderRadius: 4,
  },
  barLabel: {
    fontSize: 10,
    marginTop: 6,
  },
  chartHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
  rankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  rankInfo: {
    flex: 1,
  },
  rankName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  rankProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rankProgressBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  rankProgress: {
    height: '100%',
    borderRadius: 3,
  },
  rankPercent: {
    fontSize: 12,
    fontWeight: '600',
    width: 35,
    textAlign: 'right',
  },
  trendCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  trendItem: {
    alignItems: 'center',
  },
  trendDot: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  trendValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  trendLabel: {
    fontSize: 10,
    marginTop: 6,
    maxWidth: 60,
    textAlign: 'center',
  },
  trendLine: {
    position: 'absolute',
    height: 2,
    left: 40,
    right: 40,
    top: '50%',
    zIndex: -1,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  statCardValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statCardLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  projectionCard: {
    padding: 16,
    borderRadius: 16,
  },
  projectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  projectionItem: {
    flex: 1,
    alignItems: 'center',
  },
  projectionValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  projectionLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  projectionDivider: {
    width: 1,
    height: 40,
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
  },
});
