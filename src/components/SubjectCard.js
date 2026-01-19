import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';

function ProgressBar({ percent, color }) {
  return (
    <View style={styles.progressContainer}>
      <View style={[styles.progressBar, { width: `${Math.min(percent, 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export default function SubjectCard({ subject, metrics, labMetrics, onPress }) {
  const { currentPercent, isEligible, canMissCount, needToAttendCount, effectiveTotal, attendedWeight, totalPlannedClasses } = metrics;

  let statusColor = '#10b981';
  let statusBg = '#d1fae5';
  let statusText = 'On Track';
  
  if (!isEligible) {
    statusColor = '#ef4444';
    statusBg = '#fee2e2';
    statusText = 'Below 75%';
  } else if (canMissCount <= 1) {
    statusColor = '#f59e0b';
    statusBg = '#fef3c7';
    statusText = 'At Risk';
  }

  const attended = Math.round(attendedWeight);
  const total = Math.round(effectiveTotal);
  const showLabWarning = labMetrics && !labMetrics.isLabEligible;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.topRow}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>{subject.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={1}>{subject.name}</Text>
            {subject.hasLab && (
              <View style={[styles.labBadge, showLabWarning && { backgroundColor: '#fef3c7' }]}>
                <Text style={[styles.labBadgeText, showLabWarning && { color: '#f59e0b' }]}>🔬</Text>
              </View>
            )}
          </View>
          <Text style={styles.classCount}>{attended}/{total} classes • {subject.creditHours || 3} credits</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
        </View>
      </View>

      <View style={styles.percentRow}>
        <Text style={styles.percentLabel}>Attendance</Text>
        <Text style={[styles.percentValue, { color: statusColor }]}>{currentPercent.toFixed(1)}%</Text>
      </View>
      <ProgressBar percent={currentPercent} color={statusColor} />

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: canMissCount > 0 ? '#10b981' : '#ef4444' }]}>✓ {canMissCount}</Text>
          <Text style={styles.statLabel}>Can miss</Text>
        </View>
        {needToAttendCount > 0 && (
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#ef4444' }]}>⚠ {needToAttendCount}</Text>
            <Text style={styles.statLabel}>Must attend</Text>
          </View>
        )}
        <View style={styles.statItem}>
          <Text style={styles.statValue}>📅 {totalPlannedClasses - total}</Text>
          <Text style={styles.statLabel}>Remaining</Text>
        </View>
      </View>

      {subject.hasLab && labMetrics && (
        <View style={[styles.labRow, showLabWarning && { backgroundColor: '#fef3c7', marginHorizontal: -18, paddingHorizontal: 18, marginBottom: -18, paddingBottom: 18, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }]}>
          <View style={styles.labInfo}>
            <Text style={styles.labLabel}>🔬 Lab Status</Text>
            <Text style={styles.labAttendance}>{labMetrics.labAttended}/{labMetrics.labTotal} attended</Text>
          </View>
          <View style={styles.labMissesBox}>
            <Text style={[styles.labMissesValue, { color: labMetrics.labMissesRemaining > 0 ? '#10b981' : '#ef4444' }]}>
              {labMetrics.labMissesRemaining}
            </Text>
            <Text style={styles.labMissesLabel}>misses left</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  titleSection: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    color: '#1e293b',
    fontSize: 17,
    fontWeight: '600',
    flexShrink: 1,
  },
  labBadge: {
    backgroundColor: '#f3e8ff',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labBadgeText: {
    fontSize: 12,
    color: '#7c3aed',
  },
  classCount: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  percentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  percentLabel: {
    color: '#64748b',
    fontSize: 13,
  },
  percentValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  progressContainer: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  labRow: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labInfo: {
    flex: 1,
  },
  labLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 2,
  },
  labAttendance: {
    fontSize: 12,
    color: '#94a3b8',
  },
  labMissesBox: {
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  labMissesValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  labMissesLabel: {
    fontSize: 10,
    color: '#94a3b8',
  },
});
