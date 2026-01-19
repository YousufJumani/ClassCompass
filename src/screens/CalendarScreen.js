import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';

export default function CalendarScreen({ navigation }) {
  const { theme } = useTheme();
  const { subjects } = useSubjects();
  const [selectedDate, setSelectedDate] = useState(null);

  const activeSubjects = subjects.filter(s => !s.archived);

  // Build marked dates from all sessions
  const { markedDates, sessionsByDate } = useMemo(() => {
    const marks = {};
    const byDate = {};

    activeSubjects.forEach(subject => {
      // Class sessions
      (subject.sessions || []).forEach(session => {
        if (!session.date) return;
        const dateStr = session.date.split('T')[0];
        
        if (!byDate[dateStr]) byDate[dateStr] = [];
        byDate[dateStr].push({
          ...session,
          subjectName: subject.name,
          type: 'class',
        });

        if (!marks[dateStr]) {
          marks[dateStr] = { dots: [] };
        }

        const color = session.status === 'present' ? theme.success 
                    : session.status === 'absent' ? theme.danger 
                    : theme.textMuted;
        
        marks[dateStr].dots.push({ key: session.id, color });
      });

      // Lab sessions
      (subject.labSessions || []).forEach(session => {
        if (!session.date) return;
        const dateStr = session.date.split('T')[0];
        
        if (!byDate[dateStr]) byDate[dateStr] = [];
        byDate[dateStr].push({
          ...session,
          subjectName: subject.name,
          type: 'lab',
        });

        if (!marks[dateStr]) {
          marks[dateStr] = { dots: [] };
        }

        const color = session.status === 'present' ? theme.purple 
                    : session.status === 'absent' ? theme.warning 
                    : theme.textMuted;
        
        marks[dateStr].dots.push({ key: session.id, color });
      });
    });

    // Add selected date styling
    if (selectedDate && marks[selectedDate]) {
      marks[selectedDate].selected = true;
      marks[selectedDate].selectedColor = theme.primaryLight;
    } else if (selectedDate) {
      marks[selectedDate] = { selected: true, selectedColor: theme.primaryLight };
    }

    return { markedDates: marks, sessionsByDate: byDate };
  }, [activeSubjects, selectedDate, theme]);

  const selectedSessions = selectedDate ? (sessionsByDate[selectedDate] || []) : [];

  const calendarTheme = {
    backgroundColor: theme.card,
    calendarBackground: theme.card,
    textSectionTitleColor: theme.textSecondary,
    selectedDayBackgroundColor: theme.primary,
    selectedDayTextColor: '#fff',
    todayTextColor: theme.primary,
    dayTextColor: theme.text,
    textDisabledColor: theme.textMuted,
    dotColor: theme.primary,
    monthTextColor: theme.text,
    arrowColor: theme.primary,
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={[styles.backText, { color: theme.primary }]}>← Back</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Calendar View</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Tap a date to see attendance
        </Text>
      </View>

      <Calendar
        style={[styles.calendar, { backgroundColor: theme.card }]}
        theme={calendarTheme}
        markedDates={markedDates}
        markingType="multi-dot"
        onDayPress={(day) => setSelectedDate(day.dateString)}
      />

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Class Present</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.danger }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Class Absent</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.purple }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Lab Present</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.warning }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Lab Absent</Text>
        </View>
      </View>

      {selectedDate && (
        <View style={styles.sessionsContainer}>
          <Text style={[styles.sessionsTitle, { color: theme.text }]}>
            {new Date(selectedDate).toLocaleDateString('en-US', { 
              weekday: 'long', month: 'long', day: 'numeric' 
            })}
          </Text>
          
          {selectedSessions.length === 0 ? (
            <Text style={[styles.noSessions, { color: theme.textMuted }]}>
              No attendance recorded
            </Text>
          ) : (
            <ScrollView style={styles.sessionsList}>
              {selectedSessions.map((session, idx) => (
                <View 
                  key={session.id || idx} 
                  style={[styles.sessionItem, { backgroundColor: theme.card }]}
                >
                  <View style={styles.sessionInfo}>
                    <Text style={[styles.sessionSubject, { color: theme.text }]}>
                      {session.subjectName}
                    </Text>
                    <Text style={[styles.sessionType, { color: theme.textMuted }]}>
                      {session.type === 'lab' ? '🔬 Lab' : '📚 Class'}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: session.status === 'present' ? theme.successBg 
                                    : session.status === 'absent' ? theme.dangerBg 
                                    : theme.bgSecondary }
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: session.status === 'present' ? theme.success 
                            : session.status === 'absent' ? theme.danger 
                            : theme.textMuted }
                    ]}>
                      {session.status}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    fontSize: 16,
    fontWeight: '500',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  calendar: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    justifyContent: 'center',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
  },
  sessionsContainer: {
    flex: 1,
    padding: 16,
  },
  sessionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  noSessions: {
    textAlign: 'center',
    marginTop: 20,
  },
  sessionsList: {
    flex: 1,
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionSubject: {
    fontSize: 15,
    fontWeight: '500',
  },
  sessionType: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
