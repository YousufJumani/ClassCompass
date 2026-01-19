import React from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, Switch, Alert } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';

export default function SettingsScreen({ navigation }) {
  const { theme, isDark, toggleTheme } = useTheme();
  const { resetSemester, exportData, subjects } = useSubjects();

  const activeCount = subjects.filter(s => !s.archived).length;
  const archivedCount = subjects.filter(s => s.archived).length;
  const totalSessions = subjects.reduce((sum, s) => sum + (s.sessions?.length || 0), 0);
  const totalLabSessions = subjects.reduce((sum, s) => sum + (s.labSessions?.length || 0), 0);

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={[styles.backText, { color: theme.primary }]}>← Back</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>APPEARANCE</Text>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <View style={styles.settingRow}>
            <View>
              <Text style={[styles.settingLabel, { color: theme.text }]}>Dark Mode</Text>
              <Text style={[styles.settingSubtext, { color: theme.textMuted }]}>
                {isDark ? 'Currently using dark theme' : 'Currently using light theme'}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.border, true: theme.primaryLight }}
              thumbColor={isDark ? theme.primary : theme.textMuted}
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>DATA</Text>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Pressable style={styles.settingRow} onPress={exportData}>
            <View>
              <Text style={[styles.settingLabel, { color: theme.text }]}>📤 Export Data</Text>
              <Text style={[styles.settingSubtext, { color: theme.textMuted }]}>
                Share as JSON backup
              </Text>
            </View>
            <Text style={[styles.arrow, { color: theme.textMuted }]}>→</Text>
          </Pressable>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <Pressable 
            style={styles.settingRow} 
            onPress={() => navigation.navigate('Archived')}
          >
            <View>
              <Text style={[styles.settingLabel, { color: theme.text }]}>🗄️ Archived Subjects</Text>
              <Text style={[styles.settingSubtext, { color: theme.textMuted }]}>
                {archivedCount} archived subject{archivedCount !== 1 ? 's' : ''}
              </Text>
            </View>
            <Text style={[styles.arrow, { color: theme.textMuted }]}>→</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>SEMESTER</Text>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Pressable 
            style={styles.settingRow} 
            onPress={() => resetSemester(true)}
          >
            <View>
              <Text style={[styles.settingLabel, { color: theme.warning }]}>🔄 Reset Attendance</Text>
              <Text style={[styles.settingSubtext, { color: theme.textMuted }]}>
                Clear all marks, keep subjects
              </Text>
            </View>
          </Pressable>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <Pressable 
            style={styles.settingRow} 
            onPress={() => resetSemester(false)}
          >
            <View>
              <Text style={[styles.settingLabel, { color: theme.danger }]}>🗑️ Delete All Data</Text>
              <Text style={[styles.settingSubtext, { color: theme.textMuted }]}>
                Remove everything and start fresh
              </Text>
            </View>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>STATISTICS</Text>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{activeCount}</Text>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>Active Subjects</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.success }]}>{totalSessions}</Text>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>Class Sessions</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.purple }]}>{totalLabSessions}</Text>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>Lab Sessions</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          Attendance Tracker v1.0
        </Text>
      </View>
    </ScrollView>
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
    fontSize: 28,
    fontWeight: '700',
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingSubtext: {
    fontSize: 13,
    marginTop: 2,
  },
  arrow: {
    fontSize: 18,
  },
  divider: {
    height: 1,
    marginLeft: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  footerText: {
    fontSize: 12,
  },
});
