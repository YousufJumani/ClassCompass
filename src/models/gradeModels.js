/**
 * Grade System Data Models
 * Type definitions and factory functions for the grade tracking system
 */

// =====================================================
// SEMESTER MODEL
// =====================================================

/**
 * Create a new semester
 * @param {Object} data - Semester data
 * @returns {Object} Semester object
 */
export function createSemester(data = {}) {
  return {
    id: data.id || generateId(),
    name: data.name || '', // e.g., "Fall 2024", "Spring 2025"
    year: data.year || new Date().getFullYear(),
    term: data.term || 'Fall', // 'Fall', 'Spring', 'Summer'
    startDate: data.startDate || null,
    endDate: data.endDate || null,
    courses: data.courses || [],
    isComplete: data.isComplete || false,
    isPast: data.isPast || false, // True for completed past semesters (simplified input)
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Create a simplified course for past semesters
 * Only requires: name, creditHours, grade
 * No detailed marks input needed
 * @param {Object} data - Course data
 * @returns {Object} Simplified course object for past semester
 */
export function createPastCourse(data = {}) {
  // Get grade point from grade letter
  const gradePointMap = {
    'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
    'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
  };
  
  const grade = data.grade || 'C';
  const gradePoint = gradePointMap[grade] || 0;
  
  return {
    id: data.id || generateId(),
    
    // Basic info
    courseCode: data.courseCode || '',
    name: data.name || '',
    creditHours: data.creditHours || 3,
    
    // Past course specific - store grade directly
    isPastCourse: true,
    finalGrade: grade,
    finalGradePoint: gradePoint,
    
    // Not needed for past courses but keep for compatibility
    hasLab: false,
    labCredits: 0,
    isRepeat: data.isRepeat || false,
    
    // All marks set to null (not applicable)
    midTotal: 0, quizTotal: 0, assignmentTotal: 0, finalTotal: 0,
    midMarks: null, quizMarks: null, assignmentMarks: null, finalMarks: null,
    midEntered: false, quizEntered: false, assignmentEntered: false, finalEntered: false,
    
    // Lab not applicable
    labFinalTotal: 0, labSubmissionTotal: 0, labAssignmentTotal: 0, labAttendanceTotal: 0,
    labFinalMarks: null, labSubmissionMarks: null, labAssignmentMarks: null, labAttendanceMarks: null,
    labFinalEntered: false, labSubmissionEntered: false, labAssignmentEntered: false, labAttendanceEntered: false,
    
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// =====================================================
// COURSE MODEL
// =====================================================

/**
 * Create a new course
 * @param {Object} data - Course data
 * @returns {Object} Course object
 */
export function createCourse(data = {}) {
  // Determine if course has lab based on credit hours
  const hasLab = data.hasLab !== undefined ? data.hasLab : (data.creditHours === 4);
  
  return {
    id: data.id || generateId(),
    
    // Basic info
    courseCode: data.courseCode || '', // e.g., "CS-101"
    name: data.name || '',
    creditHours: data.creditHours || 3,
    
    // Status flags
    isRegistered: data.isRegistered !== undefined ? data.isRegistered : true,
    isRepeat: data.isRepeat || false,
    previousGrade: data.previousGrade || null, // If repeated
    isBacklog: data.isBacklog || false, // If backlog course
    originalGrade: data.originalGrade || null, // Original grade for backlog/repeat
    targetGrade: data.targetGrade || null, // Target grade for backlog
    
    // Lab configuration
    hasLab: hasLab,
    labCredits: hasLab ? 1 : 0,
    
    // Theory marks configuration
    midTotal: data.midTotal || 20,
    quizTotal: data.quizTotal || 10,
    assignmentTotal: data.assignmentTotal || 10,
    finalTotal: data.finalTotal || 60,
    presentationTotal: data.presentationTotal || 0,
    projectTotal: data.projectTotal || 0,
    
    // Theory marks obtained
    midMarks: data.midMarks || null,
    quizMarks: data.quizMarks || null,
    assignmentMarks: data.assignmentMarks || null,
    finalMarks: data.finalMarks || null,
    presentationMarks: data.presentationMarks || null,
    projectMarks: data.projectMarks || null,
    
    // Entry flags (to track what's been entered)
    midEntered: data.midEntered || false,
    quizEntered: data.quizEntered || false,
    assignmentEntered: data.assignmentEntered || false,
    finalEntered: data.finalEntered || false,
    presentationEntered: data.presentationEntered || false,
    projectEntered: data.projectEntered || false,
    
    // Lab marks configuration
    labFinalTotal: hasLab ? (data.labFinalTotal || 25) : 0,
    labSubmissionTotal: hasLab ? (data.labSubmissionTotal || 15) : 0,
    labAssignmentTotal: hasLab ? (data.labAssignmentTotal || 5) : 0,
    labAttendanceTotal: hasLab ? (data.labAttendanceTotal || 5) : 0,
    
    // Lab marks obtained
    labFinalMarks: data.labFinalMarks || null,
    labSubmissionMarks: data.labSubmissionMarks || null,
    labAssignmentMarks: data.labAssignmentMarks || null,
    labAttendanceMarks: data.labAttendanceMarks || null,
    
    // Lab entry flags
    labFinalEntered: data.labFinalEntered || false,
    labSubmissionEntered: data.labSubmissionEntered || false,
    labAssignmentEntered: data.labAssignmentEntered || false,
    labAttendanceEntered: data.labAttendanceEntered || false,
    
    // Metadata
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// =====================================================
// TRANSCRIPT MODEL
// =====================================================

/**
 * Create a new transcript
 * @param {Object} data - Transcript data
 * @returns {Object} Transcript object
 */
export function createTranscript(data = {}) {
  return {
    id: data.id || generateId(),
    studentName: data.studentName || '',
    studentId: data.studentId || '',
    program: data.program || '', // e.g., "BS Computer Science"
    batch: data.batch || '', // e.g., "2022"
    semesters: data.semesters || [],
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// =====================================================
// CGPA TARGET MODEL
// =====================================================

/**
 * Create a CGPA target/goal
 * @param {Object} data - Target data
 * @returns {Object} Target object
 */
export function createCGPATarget(data = {}) {
  return {
    id: data.id || generateId(),
    name: data.name || 'My Target',
    targetCGPA: data.targetCGPA || 3.0,
    currentCGPA: data.currentCGPA || 0,
    completedCredits: data.completedCredits || 0,
    upcomingCredits: data.upcomingCredits || 0,
    deadline: data.deadline || null, // e.g., "Spring 2026"
    createdAt: data.createdAt || new Date().toISOString(),
  };
}

// =====================================================
// WHAT-IF SIMULATION MODEL
// =====================================================

/**
 * Create a what-if simulation scenario
 * @param {Object} data - Simulation data
 * @returns {Object} Simulation object
 */
export function createSimulation(data = {}) {
  return {
    id: data.id || generateId(),
    name: data.name || 'Simulation',
    baseCGPA: data.baseCGPA || 0,
    baseCredits: data.baseCredits || 0,
    hypotheticalCourses: data.hypotheticalCourses || [],
    createdAt: data.createdAt || new Date().toISOString(),
  };
}

/**
 * Create a hypothetical course for simulation
 * @param {Object} data - Course data
 * @returns {Object} Hypothetical course object
 */
export function createHypotheticalCourse(data = {}) {
  return {
    id: data.id || generateId(),
    name: data.name || '',
    creditHours: data.creditHours || 3,
    expectedGrade: data.expectedGrade || 'C',
  };
}

// =====================================================
// BACKLOG COURSE MODEL
// =====================================================

/**
 * Create a backlog/improvement course
 * Backlog = course that was failed (F grade) or needs improvement
 * When improved, the new grade replaces the old one in CGPA calculation
 * @param {Object} data - Backlog data
 * @returns {Object} Backlog course object
 */
export function createBacklogCourse(data = {}) {
  return {
    id: data.id || generateId(),
    
    // Link to original course (for proper matching)
    originalCourseId: data.originalCourseId || null, // ID of the course in the semester
    originalSemesterId: data.originalSemesterId || null, // Which semester it was in
    originalSemesterName: data.originalSemesterName || '', // e.g., "Fall 2023"
    
    // Course info (copied from original)
    courseName: data.courseName || '',
    courseCode: data.courseCode || '',
    creditHours: data.creditHours || 3,
    
    // Original grade info
    originalGrade: data.originalGrade || 'F', // The grade that needs improvement
    originalGradePoint: data.originalGradePoint || 0,
    
    // Improvement status
    isImproved: data.isImproved || false,
    newGrade: data.newGrade || null, // Grade after retaking (only counts if better)
    improvedInSemester: data.improvedInSemester || null, // Semester ID where improved
    
    notes: data.notes || '',
    
    // Timestamps
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// =====================================================
// ON-HOLD COURSE MODEL
// =====================================================

/**
 * Create an on-hold course
 * On-hold = course that needs to be taken but hasn't been registered yet
 * @param {Object} data - On-hold course data
 * @returns {Object} On-hold course object
 */
export function createOnHoldCourse(data = {}) {
  return {
    id: data.id || generateId(),
    
    // Course info
    courseName: data.courseName || '',
    courseCode: data.courseCode || '',
    creditHours: data.creditHours || 3,
    
    // Requirements
    hasLab: data.hasLab || false,
    prerequisites: data.prerequisites || [], // Course IDs or names
    
    // Planning
    plannedSemester: data.plannedSemester || '', // e.g., "Fall 2025"
    reason: data.reason || '', // Why it's on hold (e.g., "prerequisite not met", "not offered")
    priority: data.priority || 'normal', // 'high', 'normal', 'low'
    notes: data.notes || '',
    
    // Status
    isRegistered: false,
    registeredInSemester: data.registeredInSemester || null,
    
    // Timestamps
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// =====================================================
// REMINDER MODEL
// =====================================================

/**
 * Create a reminder for assignments, labs, etc.
 * @param {Object} data - Reminder data
 * @returns {Object} Reminder object
 */
export function createReminder(data = {}) {
  return {
    id: data.id || generateId(),
    
    // Link to course/semester (helps organize and auto-clear when semester completes)
    semesterId: data.semesterId || null,
    courseId: data.courseId || null,
    courseName: data.courseName || '', // For display purposes
    
    // Reminder details
    title: data.title || '',
    description: data.description || '',
    type: data.type || 'assignment', // 'assignment', 'lab', 'quiz', 'mid', 'final', 'presentation', 'project', 'other'
    
    // Timing
    dueDate: data.dueDate || null, // ISO string
    
    // Recurring settings
    isRecurring: data.isRecurring || false,
    recurringType: data.recurringType || 'weekly', // 'weekly', 'biweekly'
    recurringDay: data.recurringDay || null, // 0-6 (Sunday-Saturday)
    recurringEndDate: data.recurringEndDate || null, // When to stop recurring
    parentReminderId: data.parentReminderId || null, // If this was generated from a recurring reminder
    
    // Status
    isCompleted: data.isCompleted || false,
    isEnabled: data.isEnabled !== undefined ? data.isEnabled : true,
    completedAt: data.completedAt || null,
    
    // Priority
    priority: data.priority || 'normal', // 'high', 'normal', 'low'
    
    // Timestamps
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Reminder types with display names and colors
 */
export const REMINDER_TYPES = {
  assignment: { label: 'Assignment', color: '#4CAF50', icon: 'document-text' },
  lab: { label: 'Lab Submission', color: '#2196F3', icon: 'flask' },
  quiz: { label: 'Quiz', color: '#FF9800', icon: 'help-circle' },
  exam: { label: 'Exam', color: '#F44336', icon: 'school' },
  mid: { label: 'Midterm', color: '#F44336', icon: 'school' },
  final: { label: 'Final Exam', color: '#9C27B0', icon: 'ribbon' },
  presentation: { label: 'Presentation', color: '#00BCD4', icon: 'easel' },
  project: { label: 'Project', color: '#795548', icon: 'construct' },
  class: { label: 'Class', color: '#3B82F6', icon: 'time' },
  other: { label: 'Other', color: '#607D8B', icon: 'ellipsis-horizontal' },
};

// =====================================================
// VALIDATION FUNCTIONS
// =====================================================

/**
 * Validate course data
 * @param {Object} course - Course to validate
 * @returns {Object} { isValid, errors }
 */
export function validateCourse(course) {
  const errors = [];
  
  if (!course.name || course.name.trim() === '') {
    errors.push('Course name is required');
  }
  
  if (!course.creditHours || course.creditHours < 1 || course.creditHours > 6) {
    errors.push('Credit hours must be between 1 and 6');
  }
  
  // Validate marks don't exceed totals
  if (course.midMarks !== null && course.midMarks > course.midTotal) {
    errors.push('Mid marks cannot exceed total');
  }
  
  if (course.quizMarks !== null && course.quizMarks > course.quizTotal) {
    errors.push('Quiz marks cannot exceed total');
  }
  
  if (course.assignmentMarks !== null && course.assignmentMarks > course.assignmentTotal) {
    errors.push('Assignment marks cannot exceed total');
  }
  
  if (course.finalMarks !== null && course.finalMarks > course.finalTotal) {
    errors.push('Final marks cannot exceed total');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate semester data
 * @param {Object} semester - Semester to validate
 * @returns {Object} { isValid, errors }
 */
export function validateSemester(semester) {
  const errors = [];
  
  if (!semester.name || semester.name.trim() === '') {
    errors.push('Semester name is required');
  }
  
  if (!semester.term || !['Fall', 'Spring', 'Summer'].includes(semester.term)) {
    errors.push('Invalid term');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Generate unique ID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * Get semester display name
 * @param {Object} semester - Semester object
 * @returns {string} Display name
 */
export function getSemesterDisplayName(semester) {
  return semester.name || `${semester.term} ${semester.year}`;
}

/**
 * Get course display name
 * @param {Object} course - Course object
 * @returns {string} Display name
 */
export function getCourseDisplayName(course) {
  if (course.courseCode && course.name) {
    return `${course.courseCode} - ${course.name}`;
  }
  return course.name || course.courseCode || 'Unnamed Course';
}

/**
 * Get marks completion status
 * @param {Object} course - Course object
 * @returns {Object} Completion status
 */
export function getMarksCompletionStatus(course) {
  const theoryComponents = ['mid', 'quiz', 'assignment', 'final'];
  const labComponents = course.hasLab ? ['labFinal', 'labSubmission', 'labAssignment', 'labAttendance'] : [];
  
  const allComponents = [...theoryComponents, ...labComponents];
  const enteredComponents = allComponents.filter(c => course[`${c}Entered`]);
  
  return {
    total: allComponents.length,
    entered: enteredComponents.length,
    percentage: (enteredComponents.length / allComponents.length) * 100,
    isComplete: enteredComponents.length === allComponents.length,
    theoryComplete: theoryComponents.every(c => course[`${c}Entered`]),
    labComplete: labComponents.every(c => course[`${c}Entered`]),
  };
}

// =====================================================
// PRESET TEMPLATES
// =====================================================

/**
 * Common course templates for quick setup
 */
export const COURSE_TEMPLATES = {
  theory3ch: {
    creditHours: 3,
    hasLab: false,
    midTotal: 20,
    quizTotal: 10,
    assignmentTotal: 10,
    finalTotal: 60,
  },
  theoryWithLab4ch: {
    creditHours: 4,
    hasLab: true,
    midTotal: 20,
    quizTotal: 10,
    assignmentTotal: 10,
    finalTotal: 60,
    labFinalTotal: 25,
    labSubmissionTotal: 15,
    labAssignmentTotal: 5,
    labAttendanceTotal: 5,
  },
  theory2ch: {
    creditHours: 2,
    hasLab: false,
    midTotal: 20,
    quizTotal: 10,
    assignmentTotal: 10,
    finalTotal: 60,
  },
  labOnly1ch: {
    creditHours: 1,
    hasLab: true,
    midTotal: 0,
    quizTotal: 0,
    assignmentTotal: 0,
    finalTotal: 0,
    labFinalTotal: 25,
    labSubmissionTotal: 15,
    labAssignmentTotal: 5,
    labAttendanceTotal: 5,
  },
};

/**
 * Semester templates
 */
export const SEMESTER_TEMPLATES = {
  typical: {
    creditRange: [15, 18],
    courseCount: [5, 6],
  },
  light: {
    creditRange: [12, 14],
    courseCount: [4, 5],
  },
  heavy: {
    creditRange: [19, 21],
    courseCount: [6, 7],
  },
};
