/**
 * NED University Grade System - Core Logic
 * Strict implementation matching official grading rules
 */

// =====================================================
// GRADE SCALE (HARD-CODED - DO NOT MODIFY)
// =====================================================
export const GRADE_SCALE = [
  { grade: 'A',  minPercent: 88, maxPercent: 100, gradePoint: 4.0 },
  { grade: 'A-', minPercent: 80, maxPercent: 87,  gradePoint: 3.7 },
  { grade: 'B+', minPercent: 75, maxPercent: 79,  gradePoint: 3.4 },
  { grade: 'B',  minPercent: 70, maxPercent: 74,  gradePoint: 3.0 },
  { grade: 'B-', minPercent: 67, maxPercent: 69,  gradePoint: 2.7 },
  { grade: 'C+', minPercent: 64, maxPercent: 66,  gradePoint: 2.4 },
  { grade: 'C',  minPercent: 60, maxPercent: 63,  gradePoint: 2.0 },
  { grade: 'C-', minPercent: 57, maxPercent: 59,  gradePoint: 1.7 },
  { grade: 'D+', minPercent: 54, maxPercent: 56,  gradePoint: 1.4 },
  { grade: 'D',  minPercent: 50, maxPercent: 53,  gradePoint: 1.0 },
  { grade: 'F',  minPercent: 0,  maxPercent: 49,  gradePoint: 0.0 },
];

// Grade options array for dropdowns/selectors
export const GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'];

// =====================================================
// GRADE UTILITIES
// =====================================================

/**
 * Get grade info from percentage
 * @param {number} percentage - Score percentage (0-100)
 * @returns {Object} Grade info { grade, gradePoint, minPercent, maxPercent }
 */
export function getGradeFromPercent(percentage) {
  if (percentage < 0) percentage = 0;
  if (percentage > 100) percentage = 100;
  
  const rounded = Math.round(percentage);
  
  for (const g of GRADE_SCALE) {
    if (rounded >= g.minPercent && rounded <= g.maxPercent) {
      return g;
    }
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1]; // F
}

/**
 * Get grade point from grade letter
 * @param {string} grade - Grade letter (A, A-, B+, etc.)
 * @returns {number} Grade point (0.0 - 4.0)
 */
export function getGradePoint(grade) {
  const found = GRADE_SCALE.find(g => g.grade === grade);
  return found ? found.gradePoint : 0.0;
}

/**
 * Get approximate percentage from grade (uses midpoint of range)
 * Used for past courses where only grade is known
 * @param {string} grade - Grade letter
 * @returns {number} Approximate percentage
 */
export function getPercentFromGrade(grade) {
  const found = GRADE_SCALE.find(g => g.grade === grade);
  if (found) {
    return (found.minPercent + found.maxPercent) / 2;
  }
  return 0;
}

/**
 * Get minimum percentage required for a specific grade
 * @param {string} targetGrade - Target grade letter
 * @returns {number} Minimum percentage required
 */
export function getMinPercentForGrade(targetGrade) {
  const found = GRADE_SCALE.find(g => g.grade === targetGrade);
  return found ? found.minPercent : 100;
}

// =====================================================
// COURSE MARK CALCULATIONS
// =====================================================

/**
 * Calculate total marks for a course based on credit hours
 * 
 * Rules:
 * - Theory: 100 marks (60 finals + 40 sessionals)
 * - If 4 credit hours: 1 credit is lab = 50 marks extra
 * - Total for 4CH = 150 marks
 * 
 * @param {number} creditHours - Course credit hours
 * @param {boolean} hasLab - Whether course has lab component
 * @returns {Object} { theoryTotal, labTotal, grandTotal }
 */
export function getCourseTotalMarks(creditHours, hasLab = false) {
  const theoryTotal = 100;
  // Lab is typically for 4 credit hour courses (1 credit = lab)
  const labTotal = hasLab ? 50 : 0;
  const grandTotal = theoryTotal + labTotal;
  
  return { theoryTotal, labTotal, grandTotal };
}

/**
 * Calculate current score and percentage for a course
 * 
 * @param {Object} course - Course object with marks
 * @returns {Object} Detailed score breakdown
 */
export function calculateCourseScore(course) {
  // Handle past courses with direct grade input
  if (course.isPastCourse) {
    return {
      sessionalObtained: 0,
      sessionalTotal: 0,
      finalObtained: 0,
      finalTotal: 0,
      theoryObtained: 0,
      theoryMax: 0,
      labObtained: 0,
      labMax: 0,
      totalObtained: 0,
      totalMax: 100,
      percentage: getPercentFromGrade(course.finalGrade),
      grade: course.finalGrade,
      gradePoint: course.finalGradePoint,
      remainingMarks: 0,
      qualityPoints: course.finalGradePoint * course.creditHours,
      isPastCourse: true,
    };
  }
  
  // Get course totals (for reference, but we'll calculate based on entered flags)
  const courseTotals = getCourseTotalMarks(
    course.creditHours, 
    course.hasLab
  );
  
  // For current/ongoing courses, only count marks that have been ENTERED
  // Unfilled marks are treated as "remaining" not as 0 obtained
  
  // Theory components - only count if entered
  const midMarks = course.midEntered ? (course.midMarks || 0) : 0;
  const midTotal = course.midTotal || 20;
  const midMax = course.midEntered ? midTotal : 0; // Don't count toward max if not entered
  
  const quizMarks = course.quizEntered ? (course.quizMarks || 0) : 0;
  const quizTotal = course.quizTotal || 10;
  const quizMax = course.quizEntered ? quizTotal : 0;
  
  const assignmentMarks = course.assignmentEntered ? (course.assignmentMarks || 0) : 0;
  const assignmentTotal = course.assignmentTotal || 10;
  const assignmentMax = course.assignmentEntered ? assignmentTotal : 0;
  
  const finalMarks = course.finalEntered ? (course.finalMarks || 0) : 0;
  const finalTotal = course.finalTotal || 60;
  const finalMax = course.finalEntered ? finalTotal : 0;
  
  // Additional sessional components
  const presentationMarks = course.presentationEntered ? (course.presentationMarks || 0) : 0;
  const presentationTotal = course.presentationTotal || 0;
  const presentationMax = course.presentationEntered ? presentationTotal : 0;
  
  const projectMarks = course.projectEntered ? (course.projectMarks || 0) : 0;
  const projectTotal = course.projectTotal || 0;
  const projectMax = course.projectEntered ? projectTotal : 0;
  
  // Lab components (if applicable)
  const labFinalMarks = course.labFinalEntered ? (course.labFinalMarks || 0) : 0;
  const labFinalTotal = course.labFinalTotal || 25;
  const labFinalMax = course.labFinalEntered ? labFinalTotal : 0;
  
  const labSubmissionMarks = course.labSubmissionEntered ? (course.labSubmissionMarks || 0) : 0;
  const labSubmissionTotal = course.labSubmissionTotal || 15;
  const labSubmissionMax = course.labSubmissionEntered ? labSubmissionTotal : 0;
  
  const labAssignmentMarks = course.labAssignmentEntered ? (course.labAssignmentMarks || 0) : 0;
  const labAssignmentTotal = course.labAssignmentTotal || 5;
  const labAssignmentMax = course.labAssignmentEntered ? labAssignmentTotal : 0;
  
  const labAttendanceMarks = course.labAttendanceEntered ? (course.labAttendanceMarks || 0) : 0;
  const labAttendanceTotal = course.labAttendanceTotal || 5;
  const labAttendanceMax = course.labAttendanceEntered ? labAttendanceTotal : 0;
  
  // Calculate obtained marks (only from entered components)
  const sessionalObtained = midMarks + quizMarks + assignmentMarks + presentationMarks + projectMarks;
  const sessionalTotal = midTotal + quizTotal + assignmentTotal + presentationTotal + projectTotal;
  const sessionalMax = midMax + quizMax + assignmentMax + presentationMax + projectMax;
  
  const theoryObtained = sessionalObtained + finalMarks;
  const theoryMax = sessionalMax + finalMax;
  const theoryTotal = sessionalTotal + finalTotal;
  
  let labObtained = 0;
  let labMax = 0;
  let labTotal = 0;
  
  if (course.hasLab) {
    labObtained = labFinalMarks + labSubmissionMarks + labAssignmentMarks + labAttendanceMarks;
    labMax = labFinalMax + labSubmissionMax + labAssignmentMax + labAttendanceMax;
    labTotal = labFinalTotal + labSubmissionTotal + labAssignmentTotal + labAttendanceTotal;
  }
  
  const totalObtained = theoryObtained + labObtained;
  const totalMaxEntered = theoryMax + labMax; // Marks from entered components only
  const totalMax = theoryTotal + labTotal; // Total possible marks for the course
  
  // Percentage based on TOTAL course marks (overall standing)
  // Overall percentage (marks obtained / total course marks)
  // This shows realistic overall standing
  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
  
  // Entered percentage (how well you did on components you've entered)
  // Used for determining current performance level on entered assessments
  const enteredPercentage = totalMaxEntered > 0 ? (totalObtained / totalMaxEntered) * 100 : 0;
  
  // For grade calculation:
  // - If all major components entered (final done), use overall percentage
  // - If still ongoing (final not done), use entered percentage for grade display
  //   since it reflects how you're currently doing
  const hasSignificantMarks = totalMaxEntered >= 20; // At least mid marks or equivalent
  const isCourseComplete = totalMaxEntered >= totalMax * 0.9; // 90% of marks entered
  
  // Use overall percentage for grade when course is mostly complete,
  // otherwise show "projected" grade based on current performance
  const gradePercentage = isCourseComplete ? percentage : enteredPercentage;
  const gradeInfo = getGradeFromPercent(gradePercentage);
  
  // Calculate max possible grade (if you get full marks on remaining)
  const maxPossibleMarks = totalObtained + (totalMax - totalMaxEntered);
  const maxPossiblePercentage = totalMax > 0 ? (maxPossibleMarks / totalMax) * 100 : 0;
  const maxPossibleGradeInfo = getGradeFromPercent(maxPossiblePercentage);
  
  return {
    // Theory breakdown
    sessionalObtained,
    sessionalTotal,
    finalObtained: finalMarks,
    finalTotal: finalTotal,
    theoryObtained,
    theoryMax: theoryTotal,
    
    // Lab breakdown
    labObtained,
    labMax: labTotal,
    
    // Totals
    totalObtained,
    totalMaxEntered, // Marks from entered components
    totalMax, // Total possible marks for course
    percentage, // Overall percentage (marks/total)
    enteredPercentage, // Percentage on entered components only
    
    // Grade (based on entered performance, realistic projection)
    grade: gradeInfo.grade,
    gradePoint: gradeInfo.gradePoint,
    
    // Max possible (if you ace the rest)
    maxPossibleGrade: maxPossibleGradeInfo.grade,
    maxPossibleGradePoint: maxPossibleGradeInfo.gradePoint,
    maxPossiblePercentage,
    
    // Course completion status
    isCourseComplete,
    hasSignificantMarks,
    
    // Remaining marks (marks not yet entered/available to earn)
    remainingMarks: totalMax - totalMaxEntered,
    
    // Quality points (for GPA calculation)
    qualityPoints: gradeInfo.gradePoint * course.creditHours,
  };
}

// =====================================================
// GRADE SURVIVAL CALCULATOR
// =====================================================

/**
 * Calculate minimum marks needed in remaining assessments to achieve target grades
 * 
 * @param {Object} course - Course with current marks
 * @returns {Object} Survival analysis for each target grade
 */
export function calculateGradeSurvival(course) {
  // For past courses, return simple locked status
  if (course.isPastCourse) {
    const score = calculateCourseScore(course);
    return {
      currentScore: score,
      remainingComponents: [],
      marksAvailable: 0,
      targets: {},
      isPastCourse: true,
    };
  }
  
  const score = calculateCourseScore(course);
  const results = {};
  
  // Determine what marks are remaining (not yet entered)
  // If a field is not entered, those marks are still available to earn
  const remainingComponents = [];
  
  // Theory components - check what's NOT entered yet
  if (!course.midEntered) {
    remainingComponents.push({
      name: 'Mid Exam',
      key: 'mid',
      total: course.midTotal || 20,
    });
  }
  
  if (!course.quizEntered) {
    remainingComponents.push({
      name: 'Quizzes',
      key: 'quiz',
      total: course.quizTotal || 10,
    });
  }
  
  if (!course.assignmentEntered) {
    remainingComponents.push({
      name: 'Assignments',
      key: 'assignment',
      total: course.assignmentTotal || 10,
    });
  }
  
  if (!course.finalEntered) {
    remainingComponents.push({
      name: 'Final Exam',
      key: 'final',
      total: course.finalTotal || 60,
    });
  }
  
  // Lab components
  if (course.hasLab && !course.labFinalEntered) {
    remainingComponents.push({
      name: 'Lab Final',
      key: 'labFinal',
      total: course.labFinalTotal || 25,
    });
  }
  
  if (course.hasLab && !course.labSubmissionEntered) {
    remainingComponents.push({
      name: 'Lab Submissions',
      key: 'labSubmission',
      total: course.labSubmissionTotal || 15,
    });
  }
  
  if (course.hasLab && !course.labAssignmentEntered) {
    remainingComponents.push({
      name: 'Lab Assignments',
      key: 'labAssignment',
      total: course.labAssignmentTotal || 5,
    });
  }
  
  if (course.hasLab && !course.labAttendanceEntered) {
    remainingComponents.push({
      name: 'Lab Attendance',
      key: 'labAttendance',
      total: course.labAttendanceTotal || 5,
    });
  }
  
  // Calculate marks available
  const marksAvailable = remainingComponents.reduce((sum, c) => sum + c.total, 0);
  const currentObtained = score.totalObtained;
  const totalPossible = score.totalMax;
  
  // For each target grade, calculate what's needed
  const targetGrades = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'Pass'];
  
  for (const target of targetGrades) {
    const minPercent = target === 'Pass' ? 50 : getMinPercentForGrade(target);
    const marksNeededTotal = Math.ceil((minPercent / 100) * totalPossible);
    const marksNeededRemaining = marksNeededTotal - currentObtained;
    
    let status = 'possible';
    let percentageOfRemaining = 0;
    
    if (marksNeededRemaining <= 0) {
      status = 'guaranteed';
      percentageOfRemaining = 0;
    } else if (marksNeededRemaining > marksAvailable) {
      status = 'impossible';
      percentageOfRemaining = 100;
    } else {
      percentageOfRemaining = (marksNeededRemaining / marksAvailable) * 100;
      if (percentageOfRemaining > 90) {
        status = 'critical';
      } else if (percentageOfRemaining > 70) {
        status = 'difficult';
      }
    }
    
    results[target] = {
      minPercent,
      marksNeeded: Math.max(0, marksNeededRemaining),
      marksAvailable,
      percentageOfRemaining,
      status,
    };
  }
  
  return {
    currentScore: score,
    remainingComponents,
    marksAvailable,
    targets: results,
  };
}

// =====================================================
// RISK CLASSIFICATION
// =====================================================

/**
 * Classify course risk level based on current standing
 * 
 * @param {Object} course - Course object
 * @returns {Object} Risk classification { level, reason, color }
 */
export function classifyCourseRisk(course) {
  // For past courses, always return safe/locked status
  if (course.isPastCourse) {
    return {
      level: 'LOCKED',
      reason: 'Final grade recorded',
      color: '#16a34a', // Green
      emoji: '✓',
    };
  }
  
  const survival = calculateGradeSurvival(course);
  const score = survival.currentScore;
  
  // Check pass status
  const passTarget = survival.targets['Pass'];
  
  if (passTarget.status === 'impossible') {
    return {
      level: 'FAILED',
      reason: 'Cannot achieve passing marks',
      color: '#7f1d1d', // Dark red
      emoji: '💀',
    };
  }
  
  if (passTarget.status === 'critical') {
    return {
      level: 'CRITICAL',
      reason: `Need ${passTarget.marksNeeded}/${passTarget.marksAvailable} (${passTarget.percentageOfRemaining.toFixed(0)}%) to pass`,
      color: '#ef4444', // Red
      emoji: '🔴',
    };
  }
  
  if (passTarget.status === 'difficult') {
    return {
      level: 'AT_RISK',
      reason: `Need ${passTarget.percentageOfRemaining.toFixed(0)}% of remaining marks to pass`,
      color: '#f59e0b', // Orange
      emoji: '🟡',
    };
  }
  
  // Check if C grade is achievable
  const cTarget = survival.targets['C'];
  if (cTarget.status === 'impossible' || cTarget.status === 'critical') {
    return {
      level: 'SENSITIVE',
      reason: 'C grade at risk - may affect CGPA',
      color: '#f59e0b', // Orange
      emoji: '🟡',
    };
  }
  
  // Safe
  return {
    level: 'SAFE',
    reason: 'On track for good grade',
    color: '#10b981', // Green
    emoji: '🟢',
  };
}

// =====================================================
// GPA / CGPA CALCULATIONS
// =====================================================

/**
 * Calculate semester GPA
 * 
 * Rules:
 * - Only registered courses count
 * - Repeated courses: only latest attempt counts
 * - GPA = Sum(Quality Points) / Sum(Credit Hours)
 * 
 * @param {Array} courses - Array of courses in semester
 * @returns {Object} GPA calculation details
 */
export function calculateSemesterGPA(courses) {
  // Filter out unregistered courses
  const registeredCourses = courses.filter(c => c.isRegistered !== false);
  
  // Handle repeated courses - only count latest attempt
  const courseMap = new Map();
  for (const course of registeredCourses) {
    const key = course.courseCode || course.id;
    if (!courseMap.has(key) || course.isRepeat) {
      courseMap.set(key, course);
    }
  }
  
  const activeCourses = Array.from(courseMap.values());
  
  let totalQualityPoints = 0;
  let totalCreditHours = 0;
  let courseDetails = [];
  
  for (const course of activeCourses) {
    const score = calculateCourseScore(course);
    
    totalQualityPoints += score.qualityPoints;
    totalCreditHours += course.creditHours;
    
    courseDetails.push({
      ...course,
      ...score,
    });
  }
  
  const gpa = totalCreditHours > 0 ? totalQualityPoints / totalCreditHours : 0;
  
  return {
    gpa: Math.round(gpa * 100) / 100, // Round to 2 decimal places
    totalQualityPoints,
    totalCreditHours,
    courseCount: activeCourses.length,
    courseDetails,
  };
}

/**
 * Calculate cumulative GPA (CGPA) across all semesters
 * 
 * Rules:
 * - ONLY includes completed/past semesters (isPast === true)
 * - Current semesters are excluded from CGPA (theoretical/incomplete)
 * - Repeated courses: old attempt excluded (marked R)
 * - Failed courses: count with 0 grade points
 * - Unregistered courses: excluded entirely
 * 
 * @param {Array} semesters - Array of semester objects
 * @param {boolean} includeCurrentSemesters - If true, includes current semesters (for projections)
 * @returns {Object} CGPA calculation details
 */
export function calculateCGPA(semesters, includeCurrentSemesters = false) {
  // Filter to only past/completed semesters unless explicitly including current
  const eligibleSemesters = includeCurrentSemesters 
    ? semesters 
    : semesters.filter(s => s.isPast === true);
  
  // Collect all courses across semesters
  const allCourses = [];
  const repeatedCourses = new Set();
  
  // First pass: identify repeated courses (scan chronologically)
  for (const semester of eligibleSemesters) {
    for (const course of (semester.courses || [])) {
      if (course.isRegistered === false) continue;
      
      const key = course.courseCode || course.name;
      if (course.isRepeat) {
        repeatedCourses.add(key);
      }
    }
  }
  
  // Second pass: collect active courses
  let totalQualityPoints = 0;
  let totalCreditHours = 0;
  const semesterDetails = [];
  
  // Process in reverse to handle repeats (latest attempt wins)
  const courseLatestAttempt = new Map();
  
  for (let i = eligibleSemesters.length - 1; i >= 0; i--) {
    const semester = eligibleSemesters[i];
    for (const course of (semester.courses || [])) {
      if (course.isRegistered === false) continue;
      
      const key = course.courseCode || course.name;
      if (!courseLatestAttempt.has(key)) {
        courseLatestAttempt.set(key, { ...course, semesterIndex: i });
      }
    }
  }
  
  // Now calculate using only latest attempts
  for (const semester of eligibleSemesters) {
    const semesterCourses = [];
    
    for (const course of (semester.courses || [])) {
      if (course.isRegistered === false) continue;
      
      const key = course.courseCode || course.name;
      const latestAttempt = courseLatestAttempt.get(key);
      
      // Check if this is the latest attempt
      const isLatest = latestAttempt && 
        latestAttempt.id === course.id;
      
      const score = calculateCourseScore(course);
      
      if (isLatest) {
        totalQualityPoints += score.qualityPoints;
        totalCreditHours += course.creditHours;
      }
      
      semesterCourses.push({
        ...course,
        ...score,
        isExcluded: !isLatest,
        excludedReason: !isLatest ? 'Repeated - old attempt' : null,
      });
    }
    
    semesterDetails.push({
      ...semester,
      courses: semesterCourses,
      semesterGPA: calculateSemesterGPA(semester.courses || []),
    });
  }
  
  const cgpa = totalCreditHours > 0 ? totalQualityPoints / totalCreditHours : 0;
  
  return {
    cgpa: Math.round(cgpa * 100) / 100,
    totalQualityPoints,
    totalCreditHours,
    semesterDetails,
    totalCourses: courseLatestAttempt.size,
  };
}

// =====================================================
// CGPA TARGET SOLVER
// =====================================================

/**
 * Calculate required GPA to achieve target CGPA
 * 
 * Formula:
 * Required GPA = (Target CGPA × Total Credits - Current CGPA × Completed Credits) / Upcoming Credits
 * 
 * @param {Object} params - Calculation parameters
 * @returns {Object} Target analysis
 */
export function calculateRequiredGPA(params) {
  const {
    currentCGPA,
    completedCredits,
    upcomingCredits,
    targetCGPA,
  } = params;
  
  const totalCredits = completedCredits + upcomingCredits;
  const currentQualityPoints = currentCGPA * completedCredits;
  const targetQualityPoints = targetCGPA * totalCredits;
  const neededQualityPoints = targetQualityPoints - currentQualityPoints;
  const requiredGPA = neededQualityPoints / upcomingCredits;
  
  let status = 'possible';
  let difficulty = 'moderate';
  let message = '';
  
  if (requiredGPA > 4.0) {
    status = 'impossible';
    difficulty = 'impossible';
    message = `Required GPA (${requiredGPA.toFixed(2)}) exceeds maximum 4.0. Target is mathematically impossible.`;
  } else if (requiredGPA < 0) {
    status = 'guaranteed';
    difficulty = 'easy';
    message = `Target already achieved! You can get any grades and still meet this CGPA.`;
  } else if (requiredGPA >= 3.7) {
    difficulty = 'very_hard';
    message = `Need near-perfect performance (A/A- in all courses)`;
  } else if (requiredGPA >= 3.0) {
    difficulty = 'hard';
    message = `Need strong performance (mostly B+ or better)`;
  } else if (requiredGPA >= 2.0) {
    difficulty = 'moderate';
    message = `Achievable with consistent effort (C or better in all courses)`;
  } else {
    difficulty = 'easy';
    message = `Easily achievable with passing grades`;
  }
  
  return {
    requiredGPA: Math.round(requiredGPA * 100) / 100,
    currentCGPA,
    targetCGPA,
    completedCredits,
    upcomingCredits,
    totalCredits,
    currentQualityPoints,
    neededQualityPoints,
    status,
    difficulty,
    message,
  };
}

/**
 * Multi-semester CGPA planning
 * 
 * @param {Object} params - Planning parameters
 * @returns {Array} Semester-by-semester plan
 */
export function planCGPAPath(params) {
  const {
    currentCGPA,
    completedCredits,
    targetCGPA,
    remainingSemesters, // Array of { credits: number }
  } = params;
  
  const plans = [];
  let runningCredits = completedCredits;
  let runningQP = currentCGPA * completedCredits;
  
  // Calculate what's needed each semester
  const totalRemainingCredits = remainingSemesters.reduce((sum, s) => sum + s.credits, 0);
  const totalCredits = completedCredits + totalRemainingCredits;
  const targetQP = targetCGPA * totalCredits;
  const neededQP = targetQP - runningQP;
  
  // Distribute evenly (can be customized)
  const avgRequiredGPA = neededQP / totalRemainingCredits;
  
  for (let i = 0; i < remainingSemesters.length; i++) {
    const sem = remainingSemesters[i];
    const semCredits = sem.credits;
    
    // Calculate for this semester
    const totalAfterSem = runningCredits + semCredits;
    const neededForTarget = targetCGPA * totalAfterSem - runningQP;
    const semGPANeeded = neededForTarget / semCredits;
    
    // Calculate with even distribution
    const evenGPA = avgRequiredGPA;
    const semQP = evenGPA * semCredits;
    
    plans.push({
      semester: i + 1,
      semesterName: sem.name || `Semester ${i + 1}`,
      credits: semCredits,
      requiredGPA: Math.round(semGPANeeded * 100) / 100,
      suggestedGPA: Math.round(evenGPA * 100) / 100,
      isPossible: semGPANeeded <= 4.0,
      runningCredits: totalAfterSem,
      projectedCGPA: Math.round(((runningQP + semQP) / totalAfterSem) * 100) / 100,
    });
    
    runningCredits = totalAfterSem;
    runningQP += semQP;
  }
  
  return {
    currentCGPA,
    targetCGPA,
    completedCredits,
    totalRemainingCredits,
    averageRequiredGPA: Math.round(avgRequiredGPA * 100) / 100,
    isPossible: avgRequiredGPA <= 4.0,
    semesterPlans: plans,
  };
}

// =====================================================
// WHAT-IF SIMULATION
// =====================================================

/**
 * Simulate CGPA with hypothetical grades
 * 
 * @param {Object} params - Simulation parameters
 * @returns {Object} Simulation results
 */
export function simulateCGPA(params) {
  const {
    currentCGPA,
    completedCredits,
    hypotheticalCourses, // Array of { creditHours, expectedGrade }
  } = params;
  
  let simQP = currentCGPA * completedCredits;
  let simCredits = completedCredits;
  
  const courseResults = [];
  
  for (const course of hypotheticalCourses) {
    const gradePoint = getGradePoint(course.expectedGrade);
    const qp = gradePoint * course.creditHours;
    
    simQP += qp;
    simCredits += course.creditHours;
    
    courseResults.push({
      ...course,
      gradePoint,
      qualityPoints: qp,
    });
  }
  
  const simulatedCGPA = simCredits > 0 ? simQP / simCredits : 0;
  
  // Calculate scenarios
  const bestCase = simulateScenario(currentCGPA, completedCredits, hypotheticalCourses, 'A');
  const worstCase = simulateScenario(currentCGPA, completedCredits, hypotheticalCourses, 'F');
  const realisticCase = simulatedCGPA;
  
  return {
    simulatedCGPA: Math.round(simulatedCGPA * 100) / 100,
    cgpaChange: Math.round((simulatedCGPA - currentCGPA) * 100) / 100,
    courseResults,
    scenarios: {
      best: Math.round(bestCase * 100) / 100,
      worst: Math.round(worstCase * 100) / 100,
      realistic: Math.round(realisticCase * 100) / 100,
    },
  };
}

function simulateScenario(currentCGPA, completedCredits, courses, grade) {
  let simQP = currentCGPA * completedCredits;
  let simCredits = completedCredits;
  const gradePoint = getGradePoint(grade);
  
  for (const course of courses) {
    simQP += gradePoint * course.creditHours;
    simCredits += course.creditHours;
  }
  
  return simCredits > 0 ? simQP / simCredits : 0;
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Format GPA/CGPA for display
 */
export function formatGPA(gpa) {
  return gpa.toFixed(2);
}

/**
 * Get grade color for UI
 */
export function getGradeColor(grade) {
  const colors = {
    'A': '#10b981',
    'A-': '#10b981',
    'B+': '#22c55e',
    'B': '#84cc16',
    'B-': '#a3e635',
    'C+': '#facc15',
    'C': '#fbbf24',
    'C-': '#f59e0b',
    'D+': '#fb923c',
    'D': '#f97316',
    'F': '#ef4444',
  };
  return colors[grade] || '#94a3b8';
}

/**
 * Get CGPA status and color
 */
export function getCGPAStatus(cgpa) {
  if (cgpa >= 3.7) return { status: 'Excellent', color: '#10b981', emoji: '🌟' };
  if (cgpa >= 3.0) return { status: 'Good', color: '#22c55e', emoji: '👍' };
  if (cgpa >= 2.5) return { status: 'Satisfactory', color: '#facc15', emoji: '📊' };
  if (cgpa >= 2.0) return { status: 'Below Average', color: '#f59e0b', emoji: '⚠️' };
  if (cgpa >= 1.0) return { status: 'Poor', color: '#f97316', emoji: '🚨' };
  return { status: 'Critical', color: '#ef4444', emoji: '💀' };
}
