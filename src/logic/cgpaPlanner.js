/**
 * CGPA Planning & Simulation Engine
 * 
 * A comprehensive system for:
 * - Future semester planning
 * - Grade replacement for repeated courses
 * - CGPA ceiling calculations
 * - Scenario simulation and sensitivity analysis
 * 
 * Core Rules:
 * 1. Repeated courses REPLACE original grade (no credit addition)
 * 2. New courses ADD both credits and quality points
 * 3. CGPA = total_quality_points / total_credits
 */

// =====================================================
// GRADE SCALE (Matching existing system)
// =====================================================
const GRADE_POINTS = {
  'A': 4.0,
  'A-': 3.7,
  'B+': 3.4,
  'B': 3.0,
  'B-': 2.7,
  'C+': 2.4,
  'C': 2.0,
  'C-': 1.7,
  'D+': 1.4,
  'D': 1.0,
  'F': 0.0,
};

export const GRADE_ORDER = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'];

/**
 * Get grade point from grade letter
 */
export function getGradePoint(grade) {
  return GRADE_POINTS[grade] ?? 0.0;
}

/**
 * Get grade from grade point (closest match)
 */
export function getGradeFromPoint(gp) {
  let closest = 'F';
  let minDiff = Infinity;
  for (const [grade, point] of Object.entries(GRADE_POINTS)) {
    const diff = Math.abs(point - gp);
    if (diff < minDiff) {
      minDiff = diff;
      closest = grade;
    }
  }
  return closest;
}

// =====================================================
// CORE CALCULATION FUNCTIONS
// =====================================================

/**
 * Calculate CGPA from academic state
 * 
 * @param {Object} state - Academic state
 * @param {number} state.totalCredits - Total credits earned
 * @param {number} state.totalQualityPoints - Total quality points
 * @returns {number} CGPA (0.0 - 4.0)
 */
export function calculateCGPA(totalCredits, totalQualityPoints) {
  if (totalCredits <= 0) return 0;
  return Math.round((totalQualityPoints / totalCredits) * 1000) / 1000;
}

/**
 * Build academic state from completed courses
 * 
 * @param {Array} courses - Array of course objects
 * @returns {Object} { totalCredits, totalQualityPoints, cgpa, courseMap }
 */
export function buildAcademicState(courses) {
  let totalCredits = 0;
  let totalQualityPoints = 0;
  const courseMap = new Map(); // courseId -> course details
  
  for (const course of courses) {
    const credits = course.creditHours || 0;
    const gradePoint = course.finalGradePoint ?? getGradePoint(course.finalGrade || course.grade || 'F');
    const qp = credits * gradePoint;
    
    totalCredits += credits;
    totalQualityPoints += qp;
    
    courseMap.set(course.id, {
      ...course,
      creditHours: credits,
      gradePoint,
      qualityPoints: qp,
    });
  }
  
  return {
    totalCredits,
    totalQualityPoints,
    cgpa: calculateCGPA(totalCredits, totalQualityPoints),
    courseMap,
  };
}

/**
 * Apply a repeated course (grade replacement)
 * - Removes old quality points
 * - Adds new quality points
 * - Credits stay the same
 * 
 * @param {Object} state - Current academic state
 * @param {Object} repeat - Repeated course info
 * @param {string} repeat.originalCourseId - ID of original course being replaced
 * @param {number} repeat.creditHours - Credit hours (should match original)
 * @param {string} repeat.newGrade - New grade achieved
 * @param {string} repeat.oldGrade - Original grade (for verification)
 * @returns {Object} Updated state with delta info
 */
export function applyGradeReplacement(state, repeat) {
  const { totalCredits, totalQualityPoints, cgpa, courseMap } = state;
  
  const oldCourse = courseMap.get(repeat.originalCourseId);
  const credits = repeat.creditHours || oldCourse?.creditHours || 0;
  const oldGP = oldCourse?.gradePoint ?? getGradePoint(repeat.oldGrade || 'F');
  const newGP = getGradePoint(repeat.newGrade);
  
  // Only beneficial if new grade is better
  if (newGP <= oldGP) {
    return {
      ...state,
      delta: 0,
      message: 'New grade is not better than original',
      improved: false,
    };
  }
  
  // Calculate delta: remove old QP, add new QP (credits unchanged)
  const oldQP = credits * oldGP;
  const newQP = credits * newGP;
  const deltaQP = newQP - oldQP;
  
  const newTotalQP = totalQualityPoints + deltaQP;
  const newCGPA = calculateCGPA(totalCredits, newTotalQP);
  
  return {
    totalCredits, // unchanged
    totalQualityPoints: newTotalQP,
    cgpa: newCGPA,
    courseMap,
    delta: newCGPA - cgpa,
    deltaQP,
    improved: true,
    details: {
      courseName: oldCourse?.name || 'Unknown Course',
      credits,
      oldGrade: getGradeFromPoint(oldGP),
      newGrade: repeat.newGrade,
      oldGP,
      newGP,
    },
  };
}

/**
 * Apply a new course (adds credits and quality points)
 * 
 * @param {Object} state - Current academic state
 * @param {Object} course - New course
 * @param {number} course.creditHours - Credit hours
 * @param {string} course.grade - Grade achieved/expected
 * @returns {Object} Updated state
 */
export function applyNewCourse(state, course) {
  const { totalCredits, totalQualityPoints, cgpa } = state;
  
  const credits = course.creditHours || 0;
  const gradePoint = getGradePoint(course.grade);
  const qp = credits * gradePoint;
  
  const newTotalCredits = totalCredits + credits;
  const newTotalQP = totalQualityPoints + qp;
  const newCGPA = calculateCGPA(newTotalCredits, newTotalQP);
  
  return {
    totalCredits: newTotalCredits,
    totalQualityPoints: newTotalQP,
    cgpa: newCGPA,
    delta: newCGPA - cgpa,
  };
}

// =====================================================
// FUTURE SEMESTER PLANNING
// =====================================================

/**
 * Create a future semester plan
 * 
 * @param {Object} params
 * @param {string} params.name - Semester name
 * @param {Array} params.courses - Planned courses
 * @returns {Object} Semester plan object
 */
export function createFutureSemester(params) {
  const { name, courses = [] } = params;
  
  const totalCredits = courses.reduce((sum, c) => sum + (c.creditHours || 0), 0);
  
  return {
    id: `future_${Date.now()}`,
    name,
    isFuture: true,
    courses: courses.map((c, i) => ({
      id: `future_course_${Date.now()}_${i}`,
      name: c.name || `Course ${i + 1}`,
      creditHours: c.creditHours || 3,
      expectedGrade: c.expectedGrade || 'B',
      isRepeat: c.isRepeat || false,
      originalCourseId: c.originalCourseId || null,
      originalGrade: c.originalGrade || null,
    })),
    totalCredits,
  };
}

/**
 * Simulate CGPA after completing future semesters
 * 
 * @param {Object} params
 * @param {Object} params.currentState - Current academic state
 * @param {Array} params.futureSemesters - Array of future semester plans
 * @param {Array} params.repeatCourses - Courses being repeated (grade replacement)
 * @returns {Object} Simulation result
 */
export function simulateFutureCGPA(params) {
  const { currentState, futureSemesters = [], repeatCourses = [] } = params;
  
  let state = { ...currentState };
  const semesterResults = [];
  
  // First, apply all repeat courses (grade replacements)
  const repeatResults = [];
  for (const repeat of repeatCourses) {
    const result = applyGradeReplacement(state, repeat);
    if (result.improved) {
      state = result;
      repeatResults.push({
        ...repeat,
        delta: result.delta,
        newCGPA: result.cgpa,
        details: result.details,
      });
    }
  }
  
  // Then apply each future semester
  for (const semester of futureSemesters) {
    const semesterStartCGPA = state.cgpa;
    let semesterQP = 0;
    let semesterCredits = 0;
    
    for (const course of semester.courses) {
      if (course.isRepeat && course.originalCourseId) {
        // This is a repeat course in the future
        const result = applyGradeReplacement(state, {
          originalCourseId: course.originalCourseId,
          creditHours: course.creditHours,
          newGrade: course.expectedGrade,
          oldGrade: course.originalGrade,
        });
        if (result.improved) {
          state = result;
        }
      } else {
        // New course - adds credits and QP
        const result = applyNewCourse(state, {
          creditHours: course.creditHours,
          grade: course.expectedGrade,
        });
        state = result;
        semesterCredits += course.creditHours;
        semesterQP += course.creditHours * getGradePoint(course.expectedGrade);
      }
    }
    
    const semesterGPA = semesterCredits > 0 ? semesterQP / semesterCredits : 0;
    
    semesterResults.push({
      name: semester.name,
      courses: semester.courses.length,
      credits: semesterCredits,
      semesterGPA: Math.round(semesterGPA * 100) / 100,
      cumulativeCGPA: state.cgpa,
      cgpaChange: state.cgpa - semesterStartCGPA,
    });
  }
  
  return {
    initialCGPA: currentState.cgpa,
    initialCredits: currentState.totalCredits,
    finalCGPA: state.cgpa,
    finalCredits: state.totalCredits,
    totalCGPAChange: state.cgpa - currentState.cgpa,
    repeatResults,
    semesterResults,
    state,
  };
}

// =====================================================
// CGPA CEILING & SCENARIO ANALYSIS
// =====================================================

/**
 * Calculate maximum possible CGPA
 * Assumes A grade in all remaining courses
 * 
 * @param {Object} params
 * @param {Object} params.currentState - Current academic state
 * @param {number} params.remainingCredits - Credits left to complete
 * @param {Array} params.repeatableCourses - Courses that can be repeated for grade improvement
 * @returns {Object} Maximum CGPA analysis
 */
export function calculateCGPACeiling(params) {
  const { currentState, remainingCredits = 0, repeatableCourses = [] } = params;
  
  let state = { ...currentState };
  
  // First, assume A in all repeatable courses
  let potentialRepeatGain = 0;
  for (const course of repeatableCourses) {
    const credits = course.creditHours || 0;
    const currentGP = getGradePoint(course.grade || course.finalGrade || 'F');
    const maxGP = 4.0; // A grade
    
    if (maxGP > currentGP) {
      const deltaQP = (maxGP - currentGP) * credits;
      potentialRepeatGain += deltaQP;
    }
  }
  
  // Apply repeat gains (credits unchanged)
  const afterRepeatsQP = state.totalQualityPoints + potentialRepeatGain;
  const afterRepeatsCGPA = calculateCGPA(state.totalCredits, afterRepeatsQP);
  
  // Then add remaining credits with A grade
  const newCredits = state.totalCredits + remainingCredits;
  const newQP = afterRepeatsQP + (remainingCredits * 4.0);
  const maxCGPA = calculateCGPA(newCredits, newQP);
  
  return {
    currentCGPA: currentState.cgpa,
    currentCredits: currentState.totalCredits,
    ceilingAfterRepeats: afterRepeatsCGPA,
    repeatGainPotential: afterRepeatsCGPA - currentState.cgpa,
    maxPossibleCGPA: maxCGPA,
    maxGainFromNew: maxCGPA - afterRepeatsCGPA,
    totalPotentialGain: maxCGPA - currentState.cgpa,
    breakdown: {
      repeatableCoursesCount: repeatableCourses.length,
      repeatQPGain: potentialRepeatGain,
      remainingCredits,
      remainingQP: remainingCredits * 4.0,
    },
  };
}

/**
 * Calculate CGPA under different average grade assumptions
 * 
 * @param {Object} params
 * @param {Object} params.currentState - Current academic state
 * @param {number} params.remainingCredits - Credits left to complete
 * @returns {Object} Scenario analysis for each grade level
 */
export function calculateCGPAScenarios(params) {
  const { currentState, remainingCredits = 0 } = params;
  
  const scenarios = {};
  const newTotalCredits = currentState.totalCredits + remainingCredits;
  
  for (const grade of GRADE_ORDER) {
    const gp = getGradePoint(grade);
    const additionalQP = remainingCredits * gp;
    const newTotalQP = currentState.totalQualityPoints + additionalQP;
    const projectedCGPA = calculateCGPA(newTotalCredits, newTotalQP);
    
    scenarios[grade] = {
      averageGrade: grade,
      averageGP: gp,
      additionalQP,
      projectedCGPA,
      cgpaChange: projectedCGPA - currentState.cgpa,
    };
  }
  
  return {
    currentCGPA: currentState.cgpa,
    currentCredits: currentState.totalCredits,
    remainingCredits,
    scenarios,
  };
}

/**
 * Calculate minimum average GPA needed to reach target CGPA
 * 
 * @param {Object} params
 * @param {Object} params.currentState - Current academic state
 * @param {number} params.remainingCredits - Credits left to complete
 * @param {number} params.targetCGPA - Target CGPA to achieve
 * @returns {Object} Required performance analysis
 */
export function calculateRequiredGPA(params) {
  const { currentState, remainingCredits, targetCGPA } = params;
  
  if (remainingCredits <= 0) {
    return {
      possible: false,
      reason: 'No remaining credits to improve CGPA',
      currentCGPA: currentState.cgpa,
      targetCGPA,
    };
  }
  
  // Formula: targetCGPA = (currentQP + newQP) / (currentCredits + newCredits)
  // Solve for newQP: newQP = targetCGPA * (currentCredits + newCredits) - currentQP
  // Required GPA = newQP / newCredits
  
  const totalCreditsNeeded = currentState.totalCredits + remainingCredits;
  const totalQPNeeded = targetCGPA * totalCreditsNeeded;
  const additionalQPNeeded = totalQPNeeded - currentState.totalQualityPoints;
  const requiredGPA = additionalQPNeeded / remainingCredits;
  
  // Check if achievable
  const isAchievable = requiredGPA <= 4.0;
  const closestGrade = getGradeFromPoint(requiredGPA);
  
  // If not achievable with max GPA, calculate max possible CGPA
  let maxAchievableCGPA = null;
  if (!isAchievable) {
    const maxQP = currentState.totalQualityPoints + (remainingCredits * 4.0);
    maxAchievableCGPA = calculateCGPA(totalCreditsNeeded, maxQP);
  }
  
  return {
    currentCGPA: currentState.cgpa,
    targetCGPA,
    remainingCredits,
    requiredGPA: Math.round(requiredGPA * 1000) / 1000,
    requiredGrade: closestGrade,
    isAchievable,
    maxAchievableCGPA,
    message: isAchievable 
      ? `Need average of ${requiredGPA.toFixed(2)} GPA (${closestGrade} or better) in remaining ${remainingCredits} credits`
      : `Target ${targetCGPA.toFixed(2)} is not achievable. Maximum possible: ${maxAchievableCGPA?.toFixed(3)}`,
  };
}

// =====================================================
// SENSITIVITY ANALYSIS
// =====================================================

/**
 * Analyze how CGPA changes when a course grade changes
 * 
 * @param {Object} params
 * @param {Object} params.currentState - Current academic state
 * @param {number} params.courseCredits - Credit hours of the course
 * @param {string} params.fromGrade - Original grade
 * @param {string} params.toGrade - New grade
 * @param {boolean} params.isNewCourse - Whether this is a future course or existing
 * @returns {Object} Sensitivity analysis
 */
export function analyzeGradeSensitivity(params) {
  const { currentState, courseCredits, fromGrade, toGrade, isNewCourse = true } = params;
  
  const fromGP = getGradePoint(fromGrade);
  const toGP = getGradePoint(toGrade);
  const gpDiff = toGP - fromGP;
  const qpDiff = gpDiff * courseCredits;
  
  let newCGPA;
  let newCredits = currentState.totalCredits;
  let newQP = currentState.totalQualityPoints;
  
  if (isNewCourse) {
    // For new course: calculate CGPA with both grade options
    const cgpaWithFrom = calculateCGPA(
      currentState.totalCredits + courseCredits,
      currentState.totalQualityPoints + (fromGP * courseCredits)
    );
    const cgpaWithTo = calculateCGPA(
      currentState.totalCredits + courseCredits,
      currentState.totalQualityPoints + (toGP * courseCredits)
    );
    
    return {
      courseCredits,
      fromGrade,
      toGrade,
      cgpaWithFromGrade: cgpaWithFrom,
      cgpaWithToGrade: cgpaWithTo,
      cgpaDifference: cgpaWithTo - cgpaWithFrom,
      impact: Math.abs(cgpaWithTo - cgpaWithFrom) >= 0.01 ? 'Significant' : 'Minor',
    };
  } else {
    // For existing course: grade replacement scenario
    newQP = currentState.totalQualityPoints + qpDiff;
    newCGPA = calculateCGPA(newCredits, newQP);
    
    return {
      courseCredits,
      fromGrade,
      toGrade,
      originalCGPA: currentState.cgpa,
      newCGPA,
      cgpaDifference: newCGPA - currentState.cgpa,
      impact: Math.abs(newCGPA - currentState.cgpa) >= 0.01 ? 'Significant' : 'Minor',
    };
  }
}

/**
 * Generate sensitivity table for all grade combinations
 * 
 * @param {Object} params
 * @param {Object} params.currentState - Current academic state  
 * @param {number} params.courseCredits - Credit hours to analyze
 * @returns {Object} Full sensitivity matrix
 */
export function generateSensitivityMatrix(params) {
  const { currentState, courseCredits } = params;
  
  const matrix = {};
  
  for (const grade of GRADE_ORDER) {
    const cgpa = calculateCGPA(
      currentState.totalCredits + courseCredits,
      currentState.totalQualityPoints + (getGradePoint(grade) * courseCredits)
    );
    matrix[grade] = {
      grade,
      gradePoint: getGradePoint(grade),
      projectedCGPA: cgpa,
      change: cgpa - currentState.cgpa,
    };
  }
  
  return {
    currentCGPA: currentState.cgpa,
    courseCredits,
    matrix,
  };
}

// =====================================================
// COMPREHENSIVE PLANNING SIMULATION
// =====================================================

/**
 * Run a complete academic planning simulation
 * 
 * @param {Object} params
 * @param {Array} params.completedCourses - All completed courses
 * @param {Array} params.repeatCourses - Courses to repeat (grade replacement)
 * @param {Array} params.futureSemesters - Planned future semesters
 * @param {number} params.totalDegreeCredits - Total credits required for degree
 * @param {number} params.targetCGPA - Target CGPA (optional)
 * @returns {Object} Complete simulation results
 */
export function runFullSimulation(params) {
  const {
    completedCourses = [],
    repeatCourses = [],
    futureSemesters = [],
    totalDegreeCredits = 136,
    targetCGPA = null,
  } = params;
  
  // Build initial state from completed courses
  const initialState = buildAcademicState(completedCourses);
  
  // Calculate remaining credits
  const futureNewCredits = futureSemesters.reduce((sum, sem) => {
    return sum + sem.courses
      .filter(c => !c.isRepeat)
      .reduce((s, c) => s + (c.creditHours || 0), 0);
  }, 0);
  
  const remainingCredits = Math.max(0, totalDegreeCredits - initialState.totalCredits - futureNewCredits);
  
  // Run future simulation
  const futureSimulation = simulateFutureCGPA({
    currentState: initialState,
    futureSemesters,
    repeatCourses,
  });
  
  // Calculate ceiling (assuming A in all remaining)
  const repeatableCourses = completedCourses.filter(c => {
    const gp = c.finalGradePoint ?? getGradePoint(c.finalGrade || c.grade || 'F');
    return gp < 4.0; // Can improve if not already A
  });
  
  const ceiling = calculateCGPACeiling({
    currentState: futureSimulation.state,
    remainingCredits,
    repeatableCourses: [], // Only count courses not already being repeated
  });
  
  // Calculate scenarios for remaining credits
  const scenarios = calculateCGPAScenarios({
    currentState: futureSimulation.state,
    remainingCredits,
  });
  
  // Calculate required GPA for target (if specified)
  let targetAnalysis = null;
  if (targetCGPA) {
    targetAnalysis = calculateRequiredGPA({
      currentState: futureSimulation.state,
      remainingCredits,
      targetCGPA,
    });
  }
  
  return {
    // Current state
    initial: {
      cgpa: initialState.cgpa,
      credits: initialState.totalCredits,
      courses: completedCourses.length,
    },
    
    // After planned semesters
    afterPlanned: {
      cgpa: futureSimulation.finalCGPA,
      credits: futureSimulation.finalCredits,
      cgpaChange: futureSimulation.totalCGPAChange,
    },
    
    // Semester breakdown
    semesterResults: futureSimulation.semesterResults,
    
    // Grade replacement results
    repeatResults: futureSimulation.repeatResults,
    
    // Remaining to complete
    remaining: {
      credits: remainingCredits,
      toComplete: totalDegreeCredits - futureSimulation.finalCredits,
    },
    
    // Ceiling analysis
    ceiling: {
      maxPossibleCGPA: ceiling.maxPossibleCGPA,
      potentialGain: ceiling.totalPotentialGain,
    },
    
    // Scenarios for remaining credits
    scenarios: scenarios.scenarios,
    
    // Target analysis
    targetAnalysis,
    
    // Summary
    summary: {
      currentCGPA: initialState.cgpa,
      projectedCGPA: futureSimulation.finalCGPA,
      maxPossibleCGPA: ceiling.maxPossibleCGPA,
      creditsCompleted: initialState.totalCredits,
      creditsPlanned: futureNewCredits,
      creditsRemaining: remainingCredits,
      totalDegreeCredits,
    },
  };
}

// =====================================================
// EXPORT EVERYTHING
// =====================================================

export default {
  getGradePoint,
  getGradeFromPoint,
  calculateCGPA,
  buildAcademicState,
  applyGradeReplacement,
  applyNewCourse,
  createFutureSemester,
  simulateFutureCGPA,
  calculateCGPACeiling,
  calculateCGPAScenarios,
  calculateRequiredGPA,
  analyzeGradeSensitivity,
  generateSensitivityMatrix,
  runFullSimulation,
  GRADE_POINTS,
  GRADE_ORDER,
};
