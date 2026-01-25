import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useTheme } from '../store/themeStore';

// Helper to get color based on percentage
const getColor = (pct, isDark) => {
  if (pct >= 75) return { 
    main: isDark ? '#4ade80' : '#22c55e', 
    bg: isDark ? '#14532d' : '#dcfce7', 
    text: isDark ? '#86efac' : '#16a34a' 
  };
  if (pct >= 65) return { 
    main: isDark ? '#fbbf24' : '#f59e0b', 
    bg: isDark ? '#78350f' : '#fef3c7', 
    text: isDark ? '#fcd34d' : '#d97706' 
  };
  return { 
    main: isDark ? '#f87171' : '#ef4444', 
    bg: isDark ? '#7f1d1d' : '#fee2e2', 
    text: isDark ? '#fca5a5' : '#dc2626' 
  };
};

export default function SubjectCard({ subject, metrics, labMetrics, onPress }) {
  const { theme, isDark } = useTheme();
  
  const { 
    currentPercent, 
    effectiveTotal, 
    attendedWeight, 
    classesRemaining,
    canMissCount,
    needToAttendCount
  } = metrics;

  const attended = Math.round(attendedWeight);
  const total = Math.round(effectiveTotal);
  const colors = getColor(currentPercent, isDark);
  const showLabWarning = labMetrics && !labMetrics.isLabEligible;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { backgroundColor: theme.card }, pressed && styles.cardPressed]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: colors.main }]}>
          <Text style={styles.avatarText}>{subject.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>{subject.name}</Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>{subject.creditHours || 3} CH {subject.hasLab ? '• Lab' : ''}</Text>
        </View>
        {showLabWarning && (
          <View style={styles.labWarningDot} />
        )}
      </View>

      {/* Main Stats Row */}
      <View style={styles.mainRow}>
        <View style={styles.pctSection}>
          <Text style={[styles.pctValue, { color: colors.main }]}>{currentPercent.toFixed(0)}</Text>
          <Text style={[styles.pctSymbol, { color: colors.main }]}>%</Text>
        </View>
        
        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={[styles.progressText, { color: theme.text }]}>{attended} / {total}</Text>
            <Text style={[styles.progressSubtext, { color: theme.textMuted }]}>{classesRemaining} left</Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.progressFill, { width: `${Math.min(currentPercent, 100)}%`, backgroundColor: colors.main }]} />
            <View style={[styles.marker, { left: '65%', backgroundColor: theme.textMuted }]} />
            <View style={[styles.marker, styles.markerStrong, { left: '75%', backgroundColor: theme.textSecondary }]} />
          </View>
        </View>
      </View>

      {/* Quick Stats Pills */}
      <View style={styles.quickStats}>
        {canMissCount > 0 ? (
          <View style={[styles.statPill, { backgroundColor: colors.bg }]}>
            <Text style={[styles.statPillText, { color: colors.text }]}>{canMissCount} can skip</Text>
          </View>
        ) : needToAttendCount > 0 ? (
          <View style={[styles.statPill, { backgroundColor: isDark ? '#7f1d1d' : '#fee2e2' }]}>
            <Text style={[styles.statPillText, { color: isDark ? '#fca5a5' : '#dc2626' }]}>{needToAttendCount} must attend</Text>
          </View>
        ) : (
          <View style={[styles.statPill, { backgroundColor: theme.bgSecondary }]}>
            <Text style={[styles.statPillText, { color: theme.textSecondary }]}>On track</Text>
          </View>
        )}
        
        {subject.hasLab && labMetrics && (
          <View style={[styles.statPill, { backgroundColor: labMetrics.labMissesRemaining > 0 ? theme.purpleBg : (isDark ? '#7f1d1d' : '#fee2e2') }]}>
            <Text style={[styles.statPillText, { color: labMetrics.labMissesRemaining > 0 ? theme.purple : (isDark ? '#fca5a5' : '#dc2626') }]}>
              Lab: {labMetrics.labMissesRemaining} left
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.95,
    transform: [{ scale: 0.98 }],
  },
  
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  meta: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  labWarningDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#f59e0b',
  },
  
  // Main Row
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  pctSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginRight: 16,
  },
  pctValue: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -2,
    lineHeight: 40,
  },
  pctSymbol: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  progressSection: {
    flex: 1,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  progressSubtext: {
    fontSize: 12,
    color: '#94a3b8',
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    position: 'relative',
    overflow: 'visible',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  marker: {
    position: 'absolute',
    top: -2,
    width: 2,
    height: 10,
    backgroundColor: '#cbd5e1',
    borderRadius: 1,
    marginLeft: -1,
  },
  markerStrong: {
    backgroundColor: '#94a3b8',
    height: 12,
    top: -3,
  },
  
  // Quick Stats
  quickStats: {
    flexDirection: 'row',
    gap: 8,
  },
  statPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
