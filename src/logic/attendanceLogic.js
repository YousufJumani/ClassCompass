const clamp = (v, min = 0) => (v < min ? min : v);

const WEEKS_PER_SEMESTER = 14;
const LAB_WEEKS = 13; // First week has no lab

export function computeSubjectMetrics(subject) {
  const minPercent = subject.minPercent ?? 75;
  const T = minPercent / 100;
  const sessions = (subject.sessions ?? []).filter(s => !s.isUndone);

  // Calculate total planned classes based on credit hours
  const creditHours = subject.creditHours ?? 3;
  const totalPlannedClasses = subject.plannedTotalClasses ?? (creditHours * WEEKS_PER_SEMESTER);

  let effectiveTotal = 0;
  let attendedWeight = 0;

  sessions.forEach(s => {
    if (s.status === 'cancelled') return;
    const w = s.weight ?? 1;
    effectiveTotal += w;
    if (s.status === 'present') attendedWeight += w;
  });

  let currentPercent = 100;
  let isEligible = true;

  if (effectiveTotal > 0) {
    currentPercent = (attendedWeight / effectiveTotal) * 100;
    isEligible = currentPercent >= minPercent;
  }

  // Calculate how many classes can still be missed based on total planned
  const classesRemaining = totalPlannedClasses - effectiveTotal;
  
  // Forward-looking calculation: how many can you miss from remaining classes
  let canMissCount = 0;
  if (totalPlannedClasses > 0) {
    // To maintain 75%: attended >= 0.75 * total
    // If we attend X more and miss Y more: (attended + X) >= 0.75 * (effective + X + Y)
    // Assuming we attend all remaining except Y: (attended + remaining - Y) >= 0.75 * totalPlanned
    // Y <= attended + remaining - 0.75 * totalPlanned
    const maxMisses = attendedWeight + classesRemaining - (T * totalPlannedClasses);
    canMissCount = Math.max(0, Math.floor(maxMisses));
  }

  let needToAttendCount = 0;
  if (!isEligible && totalPlannedClasses > 0) {
    // Need: (attended + X) / totalPlanned >= T
    // X >= T * totalPlanned - attended
    const needed = Math.ceil(T * totalPlannedClasses - attendedWeight);
    needToAttendCount = Math.max(0, needed);
  }

  const sorted = [...sessions].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  let presentStreak = 0;
  let absentStreak = 0;
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const s = sorted[i];
    if (s.status === 'present') {
      if (absentStreak > 0) break;
      presentStreak += 1;
    } else if (s.status === 'absent') {
      if (presentStreak > 0) break;
      absentStreak += 1;
    } else {
      break;
    }
  }

  return {
    effectiveTotal,
    attendedWeight,
    currentPercent,
    isEligible,
    canMissCount,
    needToAttendCount,
    presentStreak,
    absentStreak,
    totalPlannedClasses,
    classesRemaining,
  };
}

export function computeLabMetrics(subject) {
  if (!subject.hasLab) {
    return null;
  }

  const labSessions = (subject.labSessions ?? []).filter(s => !s.isUndone);
  const maxLabMisses = subject.maxLabMisses ?? 3;
  const totalLabSessions = LAB_WEEKS;

  let labAttended = 0;
  let labMissed = 0;
  let labCancelled = 0;

  labSessions.forEach(s => {
    if (s.status === 'present') labAttended++;
    else if (s.status === 'absent') labMissed++;
    else if (s.status === 'cancelled') labCancelled++;
  });

  const effectiveLabTotal = labAttended + labMissed;
  const labPercent = effectiveLabTotal > 0 ? (labAttended / effectiveLabTotal) * 100 : 100;
  
  const labMissesRemaining = Math.max(0, maxLabMisses - labMissed);
  const isLabEligible = labMissed <= maxLabMisses;
  const labRemaining = totalLabSessions - effectiveLabTotal;

  return {
    labAttended,
    labMissed,
    labCancelled,
    effectiveLabTotal,
    labPercent,
    labMissesRemaining,
    isLabEligible,
    maxLabMisses,
    labTotal: totalLabSessions,
    labRemaining,
  };
}

export function simulateMissNextClass(subject) {
  const base = computeSubjectMetrics(subject);
  const minPercent = subject.minPercent ?? 75;
  const T = minPercent / 100;

  const simEffective = base.effectiveTotal + 1;
  const simAttended = base.attendedWeight;
  const simPercent = simEffective > 0 ? (simAttended / simEffective) * 100 : 100;
  const isSimEligible = simPercent >= minPercent;

  // Recalculate can miss after missing one more
  const classesRemaining = base.totalPlannedClasses - simEffective;
  let simCanMissCount = 0;
  if (base.totalPlannedClasses > 0) {
    const maxMisses = simAttended + classesRemaining - (T * base.totalPlannedClasses);
    simCanMissCount = Math.max(0, Math.floor(maxMisses));
  }

  let simNeedToAttendCount = 0;
  if (!isSimEligible && base.totalPlannedClasses > 0) {
    const needed = Math.ceil(T * base.totalPlannedClasses - simAttended);
    simNeedToAttendCount = Math.max(0, needed);
  }

  return {
    ...base,
    simPercent,
    simCanMissCount,
    simNeedToAttendCount,
    isSimEligible,
  };
}

export function simulateMissNextLab(subject) {
  const base = computeLabMetrics(subject);
  if (!base) return null;

  const labSimMissed = base.labMissed + 1;
  const labSimMissesRemaining = Math.max(0, base.maxLabMisses - labSimMissed);
  const isLabSimEligible = labSimMissed <= base.maxLabMisses;

  return {
    ...base,
    labSimMissed,
    labSimMissesRemaining,
    isLabSimEligible,
  };
}
