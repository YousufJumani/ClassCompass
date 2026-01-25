import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View, Pressable } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';
import { computeSubjectMetrics } from '../logic/attendanceLogic';

export default function HistoryScreen({ route, navigation }) {
  const { subjectId } = route.params;
  const { subjects, updateSubject } = useSubjects();
  const { theme, isDark } = useTheme();
  const subject = subjects.find(s => s.id === subjectId);
  const [activeTab, setActiveTab] = useState('class');

  const classSessionsWithPercent = useMemo(() => {
    if (!subject) return [];
    const baseSessions = (subject.sessions ?? []).filter(s => !s.isUndone);
    const sorted = [...baseSessions].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    let accSubject = { ...subject, sessions: [] };

    return sorted.map(s => {
      accSubject = { ...accSubject, sessions: [...accSubject.sessions, s] };
      const metrics = computeSubjectMetrics(accSubject);
      return { ...s, percentAfter: metrics.currentPercent, type: 'class' };
    }).reverse();
  }, [subject]);

  const labSessions = useMemo(() => {
    if (!subject || !subject.hasLab) return [];
    const baseSessions = (subject.labSessions ?? []).filter(s => !s.isUndone);
    return [...baseSessions]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .map((s, index, arr) => {
        const sessionsUpToHere = arr.slice(index).reverse();
        const attended = sessionsUpToHere.filter(ss => ss.status === 'present').length;
        const total = sessionsUpToHere.filter(ss => ss.status !== 'cancelled').length;
        return { ...s, labCountAfter: `${attended}/${total}`, type: 'lab' };
      });
  }, [subject]);

  const handleChangeClassStatus = (sessionId, newStatus) => {
    const now = new Date().toISOString();
    const updated = {
      ...subject,
      sessions: subject.sessions.map(s =>
        s.id === sessionId ? { ...s, status: newStatus, updatedAt: now } : s
      ),
    };
    updateSubject(updated);
  };

  const handleChangeLabStatus = (sessionId, newStatus) => {
    const now = new Date().toISOString();
    const updated = {
      ...subject,
      labSessions: (subject.labSessions || []).map(s =>
        s.id === sessionId ? { ...s, status: newStatus, updatedAt: now } : s
      ),
    };
    updateSubject(updated);
  };

  if (!subject) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>Subject not found.</Text>
      </View>
    );
  }

  const renderClassItem = ({ item, index }) => {
    const date = item.date ? new Date(item.date) : null;
    const label = date ? date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Unknown';
    
    let statusColor = theme.success;
    let statusBg = isDark ? '#0a2818' : '#d1fae5';
    let statusIcon = '✓';
    
    if (item.status === 'absent') {
      statusColor = theme.danger;
      statusBg = isDark ? '#2a0a0d' : '#fee2e2';
      statusIcon = '✗';
    } else if (item.status === 'cancelled') {
      statusColor = theme.textMuted;
      statusBg = isDark ? '#1a1a1a' : '#f1f5f9';
      statusIcon = '−';
    }

    return (
      <View style={[styles.row, { backgroundColor: theme.card }]}>
        <View style={styles.timeline}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          {index < classSessionsWithPercent.length - 1 && <View style={[styles.line, { backgroundColor: theme.border }]} />}
        </View>
        <View style={styles.rowContent}>
          <View style={styles.rowHeader}>
            <Text style={[styles.date, { color: theme.text }]}>{label}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusIcon, { color: statusColor }]}>{statusIcon}</Text>
              <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
            </View>
          </View>
          <Text style={[styles.percentText, { color: theme.textSecondary }]}>Attendance after: {item.percentAfter.toFixed(1)}%</Text>
          <View style={styles.actionRow}>
            <Pressable 
              style={[styles.actionButton, { borderColor: theme.border }, item.status === 'present' && { backgroundColor: theme.successBg, borderColor: theme.success }]}
              onPress={() => handleChangeClassStatus(item.id, 'present')}
            >
              <Text style={[styles.actionText, { color: item.status === 'present' ? theme.success : theme.textMuted }]}>Present</Text>
            </Pressable>
            <Pressable 
              style={[styles.actionButton, { borderColor: theme.border }, item.status === 'absent' && { backgroundColor: theme.dangerBg, borderColor: theme.danger }]}
              onPress={() => handleChangeClassStatus(item.id, 'absent')}
            >
              <Text style={[styles.actionText, { color: item.status === 'absent' ? theme.danger : theme.textMuted }]}>Absent</Text>
            </Pressable>
            <Pressable 
              style={[styles.actionButton, { borderColor: theme.border }, item.status === 'cancelled' && { backgroundColor: theme.bgSecondary, borderColor: theme.textMuted }]}
              onPress={() => handleChangeClassStatus(item.id, 'cancelled')}
            >
              <Text style={[styles.actionText, { color: item.status === 'cancelled' ? theme.textSecondary : theme.textMuted }]}>Cancelled</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  const renderLabItem = ({ item, index }) => {
    const date = item.date ? new Date(item.date) : null;
    const label = date ? date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Unknown';
    
    let statusColor = theme.success;
    let statusBg = isDark ? '#0a2a1f' : '#d1fae5';
    let statusIcon = '✓';
    
    if (item.status === 'absent') {
      statusColor = theme.danger;
      statusBg = isDark ? '#2a0a0d' : '#fee2e2';
      statusIcon = '✗';
    } else if (item.status === 'cancelled') {
      statusColor = theme.textMuted;
      statusBg = isDark ? '#1a1a1a' : '#f1f5f9';
      statusIcon = '−';
    }

    return (
      <View style={[styles.row, { backgroundColor: theme.card }]}>
        <View style={styles.timeline}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          {index < labSessions.length - 1 && <View style={[styles.line, { backgroundColor: theme.border }]} />}
        </View>
        <View style={[styles.rowContent, { borderLeftWidth: 3, borderLeftColor: '#7c3aed' }]}>
          <View style={styles.rowHeader}>
            <View>
              <Text style={styles.labBadgeSmall}>🔬 LAB</Text>
              <Text style={[styles.date, { color: theme.text }]}>{label}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusIcon, { color: statusColor }]}>{statusIcon}</Text>
              <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
            </View>
          </View>
          <Text style={[styles.percentText, { color: theme.textSecondary }]}>Labs attended: {item.labCountAfter}</Text>
          <View style={styles.actionRow}>
            <Pressable 
              style={[styles.actionButton, { borderColor: theme.border }, item.status === 'present' && { backgroundColor: theme.successBg, borderColor: theme.success }]}
              onPress={() => handleChangeLabStatus(item.id, 'present')}
            >
              <Text style={[styles.actionText, { color: item.status === 'present' ? theme.success : theme.textMuted }]}>Present</Text>
            </Pressable>
            <Pressable 
              style={[styles.actionButton, { borderColor: theme.border }, item.status === 'absent' && { backgroundColor: theme.dangerBg, borderColor: theme.danger }]}
              onPress={() => handleChangeLabStatus(item.id, 'absent')}
            >
              <Text style={[styles.actionText, { color: item.status === 'absent' ? theme.danger : theme.textMuted }]}>Absent</Text>
            </Pressable>
            <Pressable 
              style={[styles.actionButton, { borderColor: theme.border }, item.status === 'cancelled' && { backgroundColor: theme.bgSecondary, borderColor: theme.textMuted }]}
              onPress={() => handleChangeLabStatus(item.id, 'cancelled')}
            >
              <Text style={[styles.actionText, { color: item.status === 'cancelled' ? theme.textSecondary : theme.textMuted }]}>Cancelled</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  const EmptyState = ({ isLab }) => (
    <View style={[styles.emptyContainer, { backgroundColor: theme.card }]}>
      <Text style={styles.emptyEmoji}>{isLab ? '🔬' : '📝'}</Text>
      <Text style={[styles.emptyText, { color: theme.text }]}>No {isLab ? 'lab' : 'class'} attendance recorded yet</Text>
      <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>Start marking attendance to see history</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={[styles.backText, { color: theme.primary }]}>← Back</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>{subject.name}</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Attendance History</Text>
      </View>

      {subject.hasLab && (
        <View style={[styles.tabBar, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
          <Pressable 
            style={[styles.tab, { borderBottomColor: 'transparent' }, activeTab === 'class' && { borderBottomColor: theme.primary }]} 
            onPress={() => setActiveTab('class')}
          >
            <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'class' && { color: theme.primary }]}>
              📚 Classes ({classSessionsWithPercent.length})
            </Text>
          </Pressable>
          <Pressable 
            style={[styles.tab, { borderBottomColor: 'transparent' }, activeTab === 'lab' && { borderBottomColor: theme.primary }]} 
            onPress={() => setActiveTab('lab')}
          >
            <Text style={[styles.tabText, { color: theme.textMuted }, activeTab === 'lab' && { color: theme.primary }]}>
              🔬 Labs ({labSessions.length})
            </Text>
          </Pressable>
        </View>
      )}
      
      {activeTab === 'class' ? (
        <FlatList
          contentContainerStyle={styles.listContent}
          data={classSessionsWithPercent}
          keyExtractor={item => item.id}
          renderItem={renderClassItem}
          ListEmptyComponent={<EmptyState isLab={false} />}
        />
      ) : (
        <FlatList
          contentContainerStyle={styles.listContent}
          data={labSessions}
          keyExtractor={item => item.id}
          renderItem={renderLabItem}
          ListEmptyComponent={<EmptyState isLab={true} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    color: '#6366f1',
    fontSize: 16,
    fontWeight: '500',
  },
  title: {
    color: '#1e293b',
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#6366f1',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  row: {
    flexDirection: 'row',
  },
  timeline: {
    width: 30,
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 4,
  },
  rowContent: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  date: {
    color: '#1e293b',
    fontSize: 15,
    fontWeight: '600',
  },
  labBadgeSmall: {
    fontSize: 10,
    fontWeight: '600',
    color: '#7c3aed',
    marginBottom: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 4,
  },
  statusIcon: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  percentText: {
    color: '#64748b',
    fontSize: 13,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  actionActive: {
    backgroundColor: '#6366f1',
  },
  actionText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748b',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    color: '#1e293b',
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 4,
  },
  errorText: {
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 40,
  },
});
