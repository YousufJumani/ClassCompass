import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSubjects } from '../store/subjectsStore';
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { computeSubjectMetrics } from '../logic/attendanceLogic';

const SCHEDULE_KEY = '@class_schedule';

export default function TodayScreen({ navigation }) {
  const { subjects } = useSubjects();
  const { state } = useGrades();
  const { theme } = useTheme();
  const [schedule, setSchedule] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [greeting, setGreeting] = useState('');

  const activeSubjects = subjects.filter(s => !s.archived);
  const reminders = state.reminders || [];

  // Set greeting based on time
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  // Load schedule
  useEffect(() => {
    loadSchedule();
  }, []);

  const loadSchedule = async () => {
    try {
      const saved = await AsyncStorage.getItem(SCHEDULE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        setSchedule(data.classes || []);
      }
    } catch (e) {}
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSchedule();
    setRefreshing(false);
  };

  // Today's date info
  const today = new Date();
  const dayOfWeek = today.getDay();
  const dateString = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // Today's classes
  const todayClasses = useMemo(() => {
    return schedule
      .filter(c => c.day === dayOfWeek)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [schedule, dayOfWeek]);

  // Next class
  const nextClass = useMemo(() => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    const remaining = todayClasses.filter(c => {
      const [h, m] = c.startTime.split(':').map(Number);
      return h * 60 + m > currentTime;
    });
    
    return remaining[0] || null;
  }, [todayClasses]);

  // Subjects at risk
  const atRiskSubjects = useMemo(() => {
    return activeSubjects
      .map(s => {
        const metrics = computeSubjectMetrics(s);
        return { ...s, metrics };
      })
      .filter(s => s.metrics.currentPercent < (s.minPercent || 75) + 5)
      .sort((a, b) => a.metrics.currentPercent - b.metrics.currentPercent);
  }, [activeSubjects]);

  // Upcoming deadlines (next 7 days)
  const upcomingDeadlines = useMemo(() => {
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return reminders
      .filter(r => {
        if (r.isCompleted) return false;
        const dueDate = new Date(r.dueDate);
        return dueDate >= now && dueDate <= weekFromNow;
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);
  }, [reminders]);

  // Overall stats
  const overallStats = useMemo(() => {
    if (activeSubjects.length === 0) return null;
    
    let totalPresent = 0;
    let totalClasses = 0;
    let criticalCount = 0;
    let warningCount = 0;
    
    activeSubjects.forEach(s => {
      const metrics = computeSubjectMetrics(s);
      totalPresent += metrics.attended || 0;
      totalClasses += metrics.held || 0;
      
      if (metrics.currentPercent < (s.minPercent || 75)) criticalCount++;
      else if (metrics.currentPercent < (s.minPercent || 75) + 5) warningCount++;
    });
    
    return {
      percentage: totalClasses > 0 ? (totalPresent / totalClasses) * 100 : 100,
      totalPresent,
      totalClasses,
      criticalCount,
      warningCount,
    };
  }, [activeSubjects]);

  // Current semester GPA
  const currentGPA = useMemo(() => {
    const currentSem = (state.semesters || []).find(s => !s.isPast && !s.isComplete);
    if (!currentSem) return null;
    
    let totalQP = 0;
    let totalCredits = 0;
    
    (currentSem.courses || []).forEach(c => {
      if (c.finalGradePoint !== undefined) {
        totalQP += c.finalGradePoint * c.creditHours;
        totalCredits += c.creditHours;
      }
    });
    
    return totalCredits > 0 ? totalQP / totalCredits : null;
  }, [state.semesters]);

  const formatTime = (time) => {
    const [h, m] = time.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
  };

  const getDaysUntil = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.ceil((date - now) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return `${diff} days`;
  };

  const getAttendanceColor = (pct) => {
    if (pct >= 75) return '#10b981';
    if (pct >= 65) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: theme.textSecondary }]}>{greeting} 👋</Text>
          <Text style={[styles.date, { color: theme.text }]}>{dateString}</Text>
        </View>

        {/* Quick Stats Row */}
        {overallStats && (
          <View style={[styles.statsRow, { backgroundColor: theme.card }]}>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: getAttendanceColor(overallStats.percentage) }]}>
                {overallStats.percentage.toFixed(0)}%
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Attendance</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {currentGPA ? currentGPA.toFixed(2) : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Sem GPA</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: overallStats.criticalCount > 0 ? '#ef4444' : '#10b981' }]}>
                {overallStats.criticalCount > 0 ? overallStats.criticalCount : '✓'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {overallStats.criticalCount > 0 ? 'At Risk' : 'All Safe'}
              </Text>
            </View>
          </View>
        )}

        {/* Next Class Card */}
        {nextClass && (
          <TouchableOpacity 
            style={[styles.nextClassCard, { backgroundColor: theme.primary }]}
            onPress={() => navigation.navigate('Attendance', { screen: 'Schedule' })}
          >
            <View style={styles.nextClassHeader}>
              <Text style={styles.nextClassLabel}>⏰ NEXT CLASS</Text>
              <Text style={styles.nextClassTime}>{formatTime(nextClass.startTime)}</Text>
            </View>
            <Text style={styles.nextClassName}>{nextClass.subjectName}</Text>
            {nextClass.room && (
              <Text style={styles.nextClassRoom}>📍 Room {nextClass.room}</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>📚 Today's Classes</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Attendance', { screen: 'Schedule' })}>
              <Text style={[styles.sectionLink, { color: theme.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          
          {todayClasses.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
              <Text style={{ fontSize: 32 }}>🎉</Text>
              <Text style={[styles.emptyText, { color: theme.text }]}>No classes today!</Text>
            </View>
          ) : (
            todayClasses.map((classItem, index) => {
              const subject = activeSubjects.find(s => s.id === classItem.subjectId);
              const metrics = subject ? computeSubjectMetrics(subject) : null;
              const isPast = (() => {
                const now = new Date();
                const [h, m] = classItem.endTime.split(':').map(Number);
                return now.getHours() * 60 + now.getMinutes() > h * 60 + m;
              })();
              
              return (
                <View 
                  key={classItem.id} 
                  style={[
                    styles.classItem, 
                    { backgroundColor: theme.card },
                    isPast && { opacity: 0.5 }
                  ]}
                >
                  <View style={styles.classTime}>
                    <Text style={[styles.classTimeText, { color: theme.primary }]}>
                      {formatTime(classItem.startTime)}
                    </Text>
                  </View>
                  <View style={styles.classInfo}>
                    <Text style={[styles.classSubject, { color: theme.text }]}>
                      {classItem.subjectName}
                      {isPast && ' ✓'}
                    </Text>
                    <Text style={[styles.classDetails, { color: theme.textSecondary }]}>
                      {classItem.room ? `Room ${classItem.room} • ` : ''}
                      {metrics ? `${metrics.currentPercent.toFixed(0)}% attendance` : ''}
                    </Text>
                  </View>
                  {metrics && metrics.currentPercent < (subject?.minPercent || 75) && (
                    <View style={[styles.warningBadge, { backgroundColor: '#ef444420' }]}>
                      <Text style={{ color: '#ef4444', fontSize: 10, fontWeight: '700' }}>!</Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        {/* At Risk Subjects */}
        {atRiskSubjects.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>⚠️ Attendance Alerts</Text>
            {atRiskSubjects.slice(0, 3).map((subject, index) => (
              <TouchableOpacity
                key={subject.id}
                style={[styles.alertCard, { backgroundColor: theme.card }]}
                onPress={() => navigation.navigate('Attendance', { 
                  screen: 'SubjectDetail', 
                  params: { subjectId: subject.id } 
                })}
              >
                <View style={[
                  styles.alertIndicator, 
                  { backgroundColor: subject.metrics.currentPercent < (subject.minPercent || 75) ? '#ef4444' : '#f59e0b' }
                ]} />
                <View style={styles.alertContent}>
                  <Text style={[styles.alertTitle, { color: theme.text }]}>{subject.name}</Text>
                  <Text style={[styles.alertSubtitle, { color: theme.textSecondary }]}>
                    {subject.metrics.currentPercent.toFixed(1)}% • 
                    {subject.metrics.currentPercent < (subject.minPercent || 75)
                      ? ` Need ${subject.metrics.mustAttend} to recover`
                      : ` Can miss ${subject.metrics.canMiss} more`}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Upcoming Deadlines */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>📅 Upcoming Deadlines</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Grades', { screen: 'Reminders' })}>
              <Text style={[styles.sectionLink, { color: theme.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          
          {upcomingDeadlines.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
              <Text style={{ fontSize: 32 }}>✨</Text>
              <Text style={[styles.emptyText, { color: theme.text }]}>No upcoming deadlines!</Text>
            </View>
          ) : (
            upcomingDeadlines.map((reminder, index) => (
              <View key={reminder.id} style={[styles.deadlineItem, { backgroundColor: theme.card }]}>
                <View style={[styles.deadlineDot, { 
                  backgroundColor: reminder.priority === 'high' ? '#ef4444' : 
                                   reminder.priority === 'normal' ? '#3b82f6' : '#6b7280' 
                }]} />
                <View style={styles.deadlineContent}>
                  <Text style={[styles.deadlineTitle, { color: theme.text }]}>{reminder.title}</Text>
                  <Text style={[styles.deadlineSubtitle, { color: theme.textSecondary }]}>
                    {reminder.courseName ? `${reminder.courseName} • ` : ''}{getDaysUntil(reminder.dueDate)}
                  </Text>
                </View>
                <Text style={[styles.deadlineDate, { color: theme.primary }]}>
                  {new Date(reminder.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>⚡ Quick Actions</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity 
              style={[styles.quickAction, { backgroundColor: theme.card }]}
              onPress={() => navigation.navigate('Attendance')}
            >
              <Text style={styles.quickActionIcon}>📝</Text>
              <Text style={[styles.quickActionText, { color: theme.text }]}>Mark{'\n'}Attendance</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.quickAction, { backgroundColor: theme.card }]}
              onPress={() => navigation.navigate('Grades', { screen: 'Reminders' })}
            >
              <Text style={styles.quickActionIcon}>➕</Text>
              <Text style={[styles.quickActionText, { color: theme.text }]}>Add{'\n'}Reminder</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.quickAction, { backgroundColor: theme.card }]}
              onPress={() => navigation.navigate('Grades', { screen: 'FinalCalculator' })}
            >
              <Text style={styles.quickActionIcon}>🎯</Text>
              <Text style={[styles.quickActionText, { color: theme.text }]}>Grade{'\n'}Calculator</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.quickAction, { backgroundColor: theme.card }]}
              onPress={() => navigation.navigate('Grades', { screen: 'Insights' })}
            >
              <Text style={styles.quickActionIcon}>💡</Text>
              <Text style={[styles.quickActionText, { color: theme.text }]}>Smart{'\n'}Insights</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  greeting: {
    fontSize: 14,
    fontWeight: '500',
  },
  date: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    marginHorizontal: 8,
  },
  nextClassCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  nextClassHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nextClassLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
  },
  nextClassTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  nextClassName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  nextClassRoom: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  section: {
    padding: 16,
    paddingTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    marginTop: 8,
  },
  classItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  classTime: {
    width: 70,
  },
  classTimeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  classInfo: {
    flex: 1,
  },
  classSubject: {
    fontSize: 15,
    fontWeight: '600',
  },
  classDetails: {
    fontSize: 12,
    marginTop: 2,
  },
  warningBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  alertIndicator: {
    width: 4,
    height: 36,
    borderRadius: 2,
    marginRight: 12,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  alertSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  deadlineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  deadlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  deadlineContent: {
    flex: 1,
  },
  deadlineTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  deadlineSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  deadlineDate: {
    fontSize: 12,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickAction: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  quickActionIcon: {
    fontSize: 24,
  },
  quickActionText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
