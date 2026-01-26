/**
 * Grade System Store
 * React Context + AsyncStorage for local persistence
 */

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSemester, createCourse, createTranscript, createPastCourse, generateId } from '../models/gradeModels';
import { calculateCGPA, calculateSemesterGPA } from '../logic/gradeLogic';

const STORAGE_KEY = '@grade_system_data';

// =====================================================
// INITIAL STATE
// =====================================================

const initialState = {
  transcript: null,
  semesters: [],
  currentSemesterId: null,
  cgpaTargets: [],
  simulations: [],
  
  // Backlog courses - failed/low grade courses to retake
  backlogCourses: [],
  
  // On-hold courses - not yet registered but need to complete
  onHoldCourses: [],
  
  // Reminders for current semester
  reminders: [],
  
  isLoading: true,
  lastUpdated: null,
  
  // Computed values (updated on data change)
  computed: {
    cgpa: 0,
    totalCredits: 0,
    totalCourses: 0,
    semesterGPAs: {},
  },
};

// =====================================================
// ACTIONS
// =====================================================

const ActionTypes = {
  LOAD_DATA: 'LOAD_DATA',
  SET_LOADING: 'SET_LOADING',
  
  // Transcript
  SET_TRANSCRIPT: 'SET_TRANSCRIPT',
  
  // Semesters
  ADD_SEMESTER: 'ADD_SEMESTER',
  UPDATE_SEMESTER: 'UPDATE_SEMESTER',
  DELETE_SEMESTER: 'DELETE_SEMESTER',
  SET_CURRENT_SEMESTER: 'SET_CURRENT_SEMESTER',
  
  // Courses
  ADD_COURSE: 'ADD_COURSE',
  UPDATE_COURSE: 'UPDATE_COURSE',
  DELETE_COURSE: 'DELETE_COURSE',
  UPDATE_COURSE_MARKS: 'UPDATE_COURSE_MARKS',
  
  // Targets
  ADD_TARGET: 'ADD_TARGET',
  UPDATE_TARGET: 'UPDATE_TARGET',
  DELETE_TARGET: 'DELETE_TARGET',
  
  // Simulations
  SAVE_SIMULATION: 'SAVE_SIMULATION',
  DELETE_SIMULATION: 'DELETE_SIMULATION',
  
  // Backlog courses
  ADD_BACKLOG: 'ADD_BACKLOG',
  UPDATE_BACKLOG: 'UPDATE_BACKLOG',
  DELETE_BACKLOG: 'DELETE_BACKLOG',
  MARK_BACKLOG_IMPROVED: 'MARK_BACKLOG_IMPROVED',
  
  // On-hold courses
  ADD_ON_HOLD: 'ADD_ON_HOLD',
  UPDATE_ON_HOLD: 'UPDATE_ON_HOLD',
  DELETE_ON_HOLD: 'DELETE_ON_HOLD',
  REGISTER_ON_HOLD: 'REGISTER_ON_HOLD',
  
  // Reminders
  ADD_REMINDER: 'ADD_REMINDER',
  UPDATE_REMINDER: 'UPDATE_REMINDER',
  DELETE_REMINDER: 'DELETE_REMINDER',
  TOGGLE_REMINDER: 'TOGGLE_REMINDER',
  CLEAR_SEMESTER_REMINDERS: 'CLEAR_SEMESTER_REMINDERS',
  
  // Semester completion
  MARK_SEMESTER_COMPLETE: 'MARK_SEMESTER_COMPLETE',
  
  // Computed
  RECALCULATE: 'RECALCULATE',
};

// =====================================================
// REDUCER
// =====================================================

function gradeReducer(state, action) {
  switch (action.type) {
    case ActionTypes.LOAD_DATA:
      return {
        ...state,
        ...action.payload,
        isLoading: false,
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.SET_LOADING:
      return { ...state, isLoading: action.payload };
      
    case ActionTypes.SET_TRANSCRIPT:
      return {
        ...state,
        transcript: action.payload,
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.ADD_SEMESTER: {
      const newSemester = createSemester(action.payload);
      // If courses were provided (for past semesters), add them
      if (action.payload.courses && action.payload.courses.length > 0) {
        newSemester.courses = action.payload.courses.map(c => 
          c.isPastCourse ? createPastCourse(c) : createCourse(c)
        );
      }
      
      // Only set as current semester if it's NOT a past semester
      const shouldSetAsCurrent = !action.payload.isPast && !action.payload.isComplete;
      
      return {
        ...state,
        semesters: [...state.semesters, newSemester],
        currentSemesterId: shouldSetAsCurrent ? newSemester.id : state.currentSemesterId,
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.UPDATE_SEMESTER: {
      const { id, updates } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map(sem =>
          sem.id === id ? { ...sem, ...updates, updatedAt: new Date().toISOString() } : sem
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.DELETE_SEMESTER: {
      const newSemesters = state.semesters.filter(sem => sem.id !== action.payload);
      return {
        ...state,
        semesters: newSemesters,
        currentSemesterId: newSemesters.length > 0 ? newSemesters[newSemesters.length - 1].id : null,
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.SET_CURRENT_SEMESTER:
      return {
        ...state,
        currentSemesterId: action.payload,
      };
      
    case ActionTypes.ADD_COURSE: {
      const { semesterId, course, isPastCourse } = action.payload;
      const newCourse = isPastCourse ? createPastCourse(course) : createCourse(course);
      return {
        ...state,
        semesters: state.semesters.map(sem =>
          sem.id === semesterId
            ? { ...sem, courses: [...sem.courses, newCourse], updatedAt: new Date().toISOString() }
            : sem
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.UPDATE_COURSE: {
      const { semesterId, courseId, updates } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map(sem =>
          sem.id === semesterId
            ? {
                ...sem,
                courses: sem.courses.map(c =>
                  c.id === courseId ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
                ),
                updatedAt: new Date().toISOString(),
              }
            : sem
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.DELETE_COURSE: {
      const { semesterId, courseId } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map(sem =>
          sem.id === semesterId
            ? { ...sem, courses: sem.courses.filter(c => c.id !== courseId), updatedAt: new Date().toISOString() }
            : sem
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.UPDATE_COURSE_MARKS: {
      const { semesterId, courseId, marks } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map(sem =>
          sem.id === semesterId
            ? {
                ...sem,
                courses: sem.courses.map(c =>
                  c.id === courseId
                    ? {
                        ...c,
                        ...marks,
                        // Set entered flags for any marks that were provided
                        ...(marks.midMarks !== undefined && { midEntered: true }),
                        ...(marks.quizMarks !== undefined && { quizEntered: true }),
                        ...(marks.assignmentMarks !== undefined && { assignmentEntered: true }),
                        ...(marks.finalMarks !== undefined && { finalEntered: true }),
                        ...(marks.presentationMarks !== undefined && { presentationEntered: true }),
                        ...(marks.projectMarks !== undefined && { projectEntered: true }),
                        ...(marks.labFinalMarks !== undefined && { labFinalEntered: true }),
                        ...(marks.labSubmissionMarks !== undefined && { labSubmissionEntered: true }),
                        ...(marks.labAssignmentMarks !== undefined && { labAssignmentEntered: true }),
                        ...(marks.labAttendanceMarks !== undefined && { labAttendanceEntered: true }),
                        updatedAt: new Date().toISOString(),
                      }
                    : c
                ),
                updatedAt: new Date().toISOString(),
              }
            : sem
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.ADD_TARGET:
      return {
        ...state,
        cgpaTargets: [...state.cgpaTargets, action.payload],
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.UPDATE_TARGET: {
      const { id, updates } = action.payload;
      return {
        ...state,
        cgpaTargets: state.cgpaTargets.map(t =>
          t.id === id ? { ...t, ...updates } : t
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.DELETE_TARGET:
      return {
        ...state,
        cgpaTargets: state.cgpaTargets.filter(t => t.id !== action.payload),
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.SAVE_SIMULATION:
      return {
        ...state,
        simulations: [...state.simulations.filter(s => s.id !== action.payload.id), action.payload],
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.DELETE_SIMULATION:
      return {
        ...state,
        simulations: state.simulations.filter(s => s.id !== action.payload),
        lastUpdated: new Date().toISOString(),
      };
    
    // =====================================================
    // BACKLOG COURSES
    // =====================================================
    
    case ActionTypes.ADD_BACKLOG:
      return {
        ...state,
        backlogCourses: [...(state.backlogCourses || []), action.payload],
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.UPDATE_BACKLOG: {
      const { id, updates } = action.payload;
      return {
        ...state,
        backlogCourses: (state.backlogCourses || []).map(c =>
          c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    case ActionTypes.DELETE_BACKLOG:
      return {
        ...state,
        backlogCourses: (state.backlogCourses || []).filter(c => c.id !== action.payload),
        lastUpdated: new Date().toISOString(),
      };
    
    case ActionTypes.MARK_BACKLOG_IMPROVED: {
      const { backlogId, newGrade, semesterId } = action.payload;
      // Mark backlog as improved and update the original course
      return {
        ...state,
        backlogCourses: (state.backlogCourses || []).map(c =>
          c.id === backlogId 
            ? { ...c, isImproved: true, newGrade, improvedInSemester: semesterId, updatedAt: new Date().toISOString() }
            : c
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    // =====================================================
    // ON-HOLD COURSES
    // =====================================================
    
    case ActionTypes.ADD_ON_HOLD:
      return {
        ...state,
        onHoldCourses: [...(state.onHoldCourses || []), action.payload],
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.UPDATE_ON_HOLD: {
      const { id, updates } = action.payload;
      return {
        ...state,
        onHoldCourses: (state.onHoldCourses || []).map(c =>
          c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    case ActionTypes.DELETE_ON_HOLD:
      return {
        ...state,
        onHoldCourses: (state.onHoldCourses || []).filter(c => c.id !== action.payload),
        lastUpdated: new Date().toISOString(),
      };
    
    case ActionTypes.REGISTER_ON_HOLD: {
      // Move on-hold course to a semester
      const { onHoldId, semesterId } = action.payload;
      const course = (state.onHoldCourses || []).find(c => c.id === onHoldId);
      if (!course) return state;
      
      return {
        ...state,
        onHoldCourses: (state.onHoldCourses || []).filter(c => c.id !== onHoldId),
        semesters: state.semesters.map(sem =>
          sem.id === semesterId
            ? { 
                ...sem, 
                courses: [...sem.courses, createCourse({ 
                  id: generateId(),
                  name: course.courseName,
                  courseCode: course.courseCode || '',
                  creditHours: course.creditHours || 3,
                  hasLab: course.hasLab || false,
                  isRepeat: false,
                  isBacklog: false,
                })],
                updatedAt: new Date().toISOString(),
              }
            : sem
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    // =====================================================
    // REMINDERS
    // =====================================================
    
    case ActionTypes.ADD_REMINDER:
      return {
        ...state,
        reminders: [...(state.reminders || []), action.payload],
        lastUpdated: new Date().toISOString(),
      };
      
    case ActionTypes.UPDATE_REMINDER: {
      const { id, updates } = action.payload;
      return {
        ...state,
        reminders: (state.reminders || []).map(r =>
          r.id === id ? { ...r, ...updates } : r
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    case ActionTypes.DELETE_REMINDER:
      return {
        ...state,
        reminders: (state.reminders || []).filter(r => r.id !== action.payload),
        lastUpdated: new Date().toISOString(),
      };
    
    case ActionTypes.TOGGLE_REMINDER: {
      return {
        ...state,
        reminders: (state.reminders || []).map(r =>
          r.id === action.payload ? { ...r, isEnabled: !r.isEnabled } : r
        ),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    case ActionTypes.CLEAR_SEMESTER_REMINDERS: {
      return {
        ...state,
        reminders: (state.reminders || []).filter(r => r.semesterId !== action.payload),
        lastUpdated: new Date().toISOString(),
      };
    }
    
    // =====================================================
    // SEMESTER COMPLETION
    // =====================================================
    
    case ActionTypes.MARK_SEMESTER_COMPLETE: {
      const { semesterId, courseGrades } = action.payload;
      // Get the semester being completed
      const completingSemester = state.semesters.find(s => s.id === semesterId);
      
      // Find backlog course IDs in this semester
      const backlogCourseIdsInSemester = new Set();
      if (completingSemester?.courses) {
        completingSemester.courses.forEach(course => {
          if (course.isBacklog) {
            // Match by originalCourseId first, then by name
            if (course.originalCourseId) {
              (state.backlogCourses || []).forEach(backlog => {
                if (backlog.originalCourseId === course.originalCourseId) {
                  backlogCourseIdsInSemester.add(backlog.id);
                }
              });
            } else if (course.name) {
              // Fallback: match by course name directly
              (state.backlogCourses || []).forEach(backlog => {
                if (backlog.courseName === course.name) {
                  backlogCourseIdsInSemester.add(backlog.id);
                }
              });
            }
          }
        });
      }
      
      // Mark semester as past, convert courses to past courses with final grades
      return {
        ...state,
        semesters: state.semesters.map(sem => {
          if (sem.id !== semesterId) return sem;
          
          // Convert all courses to past courses with their final grades
          const completedCourses = sem.courses.map(course => {
            const finalGrade = courseGrades?.[course.id] || course.score?.grade || 'F';
            const gradePointMap = {
              'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
              'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
            };
            return {
              ...course,
              isPastCourse: true,
              finalGrade,
              finalGradePoint: gradePointMap[finalGrade] || 0,
            };
          });
          
          return {
            ...sem,
            isPast: true,
            isComplete: true,
            courses: completedCourses,
            completedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }),
        // Remove completed backlogs from registered backlogs
        backlogCourses: (state.backlogCourses || []).filter(b => !backlogCourseIdsInSemester.has(b.id)),
        // Clear reminders for this semester
        reminders: (state.reminders || []).filter(r => r.semesterId !== semesterId),
        lastUpdated: new Date().toISOString(),
      };
    }
      
    case ActionTypes.RECALCULATE: {
      // Calculate CGPA from ONLY past/completed semesters
      const pastSemesters = state.semesters.filter(s => s.isPast === true);
      const currentSemesters = state.semesters.filter(s => s.isPast !== true);
      
      // Official CGPA - only past semesters
      const cgpaResult = calculateCGPA(pastSemesters);
      
      // Projected CGPA - including current semesters (for preview only)
      const projectedCgpaResult = calculateCGPA(state.semesters, true);
      
      const semesterGPAs = {};
      
      for (const sem of state.semesters) {
        const gpaResult = calculateSemesterGPA(sem.courses || []);
        semesterGPAs[sem.id] = gpaResult;
      }
      
      // Calculate current semesters combined GPA
      let currentSemesterCredits = 0;
      let currentSemesterQP = 0;
      for (const sem of currentSemesters) {
        const gpa = semesterGPAs[sem.id];
        if (gpa) {
          currentSemesterCredits += gpa.totalCreditHours;
          currentSemesterQP += gpa.totalQualityPoints;
        }
      }
      const currentSemesterGPA = currentSemesterCredits > 0 
        ? currentSemesterQP / currentSemesterCredits 
        : 0;
      
      return {
        ...state,
        computed: {
          // Official CGPA (past semesters only)
          cgpa: cgpaResult.cgpa,
          totalCredits: cgpaResult.totalCreditHours,
          totalCourses: cgpaResult.totalCourses,
          totalQualityPoints: cgpaResult.totalQualityPoints,
          
          // Projected CGPA (including current - for reference)
          projectedCgpa: projectedCgpaResult.cgpa,
          projectedCredits: projectedCgpaResult.totalCreditHours,
          
          // Current semester(s) data
          currentSemesterGPA: Math.round(currentSemesterGPA * 100) / 100,
          currentSemesterCredits,
          
          semesterGPAs,
          cgpaDetails: cgpaResult,
          projectedCgpaDetails: projectedCgpaResult,
        },
      };
    }
      
    default:
      return state;
  }
}

// =====================================================
// CONTEXT
// =====================================================

const GradeContext = createContext(null);

export function GradeProvider({ children }) {
  const [state, dispatch] = useReducer(gradeReducer, initialState);
  
  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);
  
  // Save data on changes
  useEffect(() => {
    if (!state.isLoading && state.lastUpdated) {
      saveData(state);
      // Recalculate computed values
      dispatch({ type: ActionTypes.RECALCULATE });
    }
  }, [state.semesters, state.cgpaTargets, state.simulations, state.transcript, state.backlogCourses, state.onHoldCourses, state.reminders]);
  
  // Load from AsyncStorage
  async function loadData() {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        dispatch({ type: ActionTypes.LOAD_DATA, payload: data });
        // Recalculate after loading
        setTimeout(() => dispatch({ type: ActionTypes.RECALCULATE }), 100);
      } else {
        dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      }
    } catch (error) {
      console.error('Error loading grade data:', error);
      dispatch({ type: ActionTypes.SET_LOADING, payload: false });
    }
  }
  
  // Save to AsyncStorage
  async function saveData(data) {
    try {
      const toSave = {
        transcript: data.transcript,
        semesters: data.semesters,
        currentSemesterId: data.currentSemesterId,
        cgpaTargets: data.cgpaTargets,
        simulations: data.simulations,
        backlogCourses: data.backlogCourses,
        onHoldCourses: data.onHoldCourses,
        reminders: data.reminders,
      };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (error) {
      console.error('Error saving grade data:', error);
    }
  }
  
  // =====================================================
  // ACTION CREATORS
  // =====================================================
  
  const actions = {
    // Transcript
    setTranscript: (transcript) => {
      dispatch({ type: ActionTypes.SET_TRANSCRIPT, payload: createTranscript(transcript) });
    },
    
    // Semesters
    addSemester: (semesterData) => {
      dispatch({ type: ActionTypes.ADD_SEMESTER, payload: semesterData });
    },
    
    updateSemester: (id, updates) => {
      dispatch({ type: ActionTypes.UPDATE_SEMESTER, payload: { id, updates } });
    },
    
    deleteSemester: (id) => {
      dispatch({ type: ActionTypes.DELETE_SEMESTER, payload: id });
    },
    
    setCurrentSemester: (id) => {
      dispatch({ type: ActionTypes.SET_CURRENT_SEMESTER, payload: id });
    },
    
    // Courses
    addCourse: (semesterId, courseData, isPastCourse = false) => {
      dispatch({ type: ActionTypes.ADD_COURSE, payload: { semesterId, course: courseData, isPastCourse } });
    },
    
    updateCourse: (semesterId, courseId, updates) => {
      dispatch({ type: ActionTypes.UPDATE_COURSE, payload: { semesterId, courseId, updates } });
    },
    
    deleteCourse: (semesterId, courseId) => {
      dispatch({ type: ActionTypes.DELETE_COURSE, payload: { semesterId, courseId } });
    },
    
    updateCourseMarks: (semesterId, courseId, marks) => {
      dispatch({ type: ActionTypes.UPDATE_COURSE_MARKS, payload: { semesterId, courseId, marks } });
    },
    
    // Targets
    addTarget: (target) => {
      dispatch({ type: ActionTypes.ADD_TARGET, payload: target });
    },
    
    updateTarget: (id, updates) => {
      dispatch({ type: ActionTypes.UPDATE_TARGET, payload: { id, updates } });
    },
    
    deleteTarget: (id) => {
      dispatch({ type: ActionTypes.DELETE_TARGET, payload: id });
    },
    
    // Simulations
    saveSimulation: (simulation) => {
      dispatch({ type: ActionTypes.SAVE_SIMULATION, payload: simulation });
    },
    
    deleteSimulation: (id) => {
      dispatch({ type: ActionTypes.DELETE_SIMULATION, payload: id });
    },
    
    // Utility
    recalculate: () => {
      dispatch({ type: ActionTypes.RECALCULATE });
    },
    
    // Get current semester
    getCurrentSemester: () => {
      return state.semesters.find(s => s.id === state.currentSemesterId) || null;
    },
    
    // Get semester by ID
    getSemester: (id) => {
      return state.semesters.find(s => s.id === id) || null;
    },
    
    // Get course by ID
    getCourse: (semesterId, courseId) => {
      const semester = state.semesters.find(s => s.id === semesterId);
      if (!semester) return null;
      return semester.courses.find(c => c.id === courseId) || null;
    },
    
    // =====================================================
    // BACKLOG COURSES
    // =====================================================
    
    addBacklog: (backlogData) => {
      dispatch({ type: ActionTypes.ADD_BACKLOG, payload: backlogData });
    },
    
    updateBacklog: (id, updates) => {
      dispatch({ type: ActionTypes.UPDATE_BACKLOG, payload: { id, updates } });
    },
    
    deleteBacklog: (id) => {
      dispatch({ type: ActionTypes.DELETE_BACKLOG, payload: id });
    },
    
    markBacklogImproved: (backlogId, newGrade, semesterId) => {
      dispatch({ type: ActionTypes.MARK_BACKLOG_IMPROVED, payload: { backlogId, newGrade, semesterId } });
    },
    
    getBacklogCourses: () => {
      return state.backlogCourses || [];
    },
    
    getPendingBacklogs: () => {
      return (state.backlogCourses || []).filter(c => !c.isImproved);
    },
    
    getImprovedBacklogs: () => {
      return (state.backlogCourses || []).filter(c => c.isImproved);
    },
    
    // =====================================================
    // ON-HOLD COURSES
    // =====================================================
    
    addOnHold: (courseData) => {
      dispatch({ type: ActionTypes.ADD_ON_HOLD, payload: courseData });
    },
    
    updateOnHold: (id, updates) => {
      dispatch({ type: ActionTypes.UPDATE_ON_HOLD, payload: { id, updates } });
    },
    
    deleteOnHold: (id) => {
      dispatch({ type: ActionTypes.DELETE_ON_HOLD, payload: id });
    },
    
    registerOnHold: (onHoldId, semesterId) => {
      dispatch({ type: ActionTypes.REGISTER_ON_HOLD, payload: { onHoldId, semesterId } });
    },
    
    getOnHoldCourses: () => {
      return state.onHoldCourses || [];
    },
    
    // =====================================================
    // REMINDERS
    // =====================================================
    
    addReminder: (reminderData) => {
      dispatch({ type: ActionTypes.ADD_REMINDER, payload: reminderData });
    },
    
    updateReminder: (id, updates) => {
      dispatch({ type: ActionTypes.UPDATE_REMINDER, payload: { id, updates } });
    },
    
    deleteReminder: (id) => {
      dispatch({ type: ActionTypes.DELETE_REMINDER, payload: id });
    },
    
    toggleReminder: (id) => {
      dispatch({ type: ActionTypes.TOGGLE_REMINDER, payload: id });
    },
    
    clearSemesterReminders: (semesterId) => {
      dispatch({ type: ActionTypes.CLEAR_SEMESTER_REMINDERS, payload: semesterId });
    },
    
    getReminders: () => {
      return state.reminders || [];
    },
    
    getCourseReminders: (courseId) => {
      return (state.reminders || []).filter(r => r.courseId === courseId);
    },
    
    getSemesterReminders: (semesterId) => {
      return (state.reminders || []).filter(r => r.semesterId === semesterId);
    },
    
    getUpcomingReminders: (days = 7) => {
      const now = new Date();
      const futureDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      return (state.reminders || [])
        .filter(r => {
          const dueDate = new Date(r.dueDate);
          return dueDate >= now && dueDate <= futureDate && !r.isCompleted;
        })
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    },
    
    getOverdueReminders: () => {
      const now = new Date();
      return (state.reminders || [])
        .filter(r => new Date(r.dueDate) < now && !r.isCompleted)
        .sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
    },
    
    // =====================================================
    // SEMESTER COMPLETION
    // =====================================================
    
    markSemesterComplete: (semesterId, courseGrades = {}) => {
      dispatch({ type: ActionTypes.MARK_SEMESTER_COMPLETE, payload: { semesterId, courseGrades } });
    },
    
    // =====================================================
    // CGPA PROJECTION HELPERS
    // =====================================================
    
    // Get all courses from past semesters that can be improved (for backlog selection)
    getImprovableCourses: () => {
      const gradePointMap = {
        'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
        'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
      };
      
      const pastSemesters = state.semesters.filter(s => s.isPast);
      const existingBacklogIds = new Set((state.backlogCourses || []).map(b => b.originalCourseId));
      const totalCredits = state.computed?.totalCredits || 1;
      
      const courses = [];
      for (const sem of pastSemesters) {
        for (const course of sem.courses || []) {
          // Skip if already added as backlog
          if (existingBacklogIds.has(course.id)) continue;
          
          const grade = course.finalGrade || course.score?.grade || 'F';
          const gp = gradePointMap[grade] || 0;
          const ch = course.creditHours || 3;
          
          // Calculate potential improvement (if they get A)
          const maxGP = 4.0;
          const potentialGain = ((maxGP - gp) * ch) / totalCredits;
          
          courses.push({
            courseId: course.id,
            semesterId: sem.id,
            semesterName: sem.name,
            courseName: course.name,
            courseCode: course.courseCode || '',
            creditHours: ch,
            currentGrade: grade,
            currentGradePoint: gp,
            maxPotentialCGPAGain: Math.round(potentialGain * 1000) / 1000,
          });
        }
      }
      
      // Sort by potential gain (highest first)
      return courses.sort((a, b) => b.maxPotentialCGPAGain - a.maxPotentialCGPAGain);
    },
    
    calculateBacklogImprovementProjection: (backlogImprovements = []) => {
      // backlogImprovements: [{ backlogId, projectedGrade }]
      // Calculate what CGPA would be if we improved certain backlogs
      const gradePointMap = {
        'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
        'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
      };
      
      const pastSemesters = state.semesters.filter(s => s.isPast);
      let totalQP = 0;
      let totalCH = 0;
      
      // Create a map of backlog improvements by original course ID
      const improvementMap = {};
      for (const imp of backlogImprovements) {
        const backlog = (state.backlogCourses || []).find(b => b.id === imp.backlogId);
        if (backlog && backlog.originalCourseId) {
          const newGP = gradePointMap[imp.projectedGrade] || 0;
          const originalGP = backlog.originalGradePoint || gradePointMap[backlog.originalGrade] || 0;
          
          // Only count improvement if new grade is better than original
          if (newGP > originalGP) {
            improvementMap[backlog.originalCourseId] = {
              newGrade: imp.projectedGrade,
              newGP: newGP,
              creditHours: backlog.creditHours,
            };
          }
        }
      }
      
      // Calculate CGPA with improvements
      for (const sem of pastSemesters) {
        for (const course of sem.courses || []) {
          const ch = course.creditHours || 0;
          const improvement = improvementMap[course.id];
          
          if (improvement) {
            // Use improved grade (only if better)
            totalQP += improvement.newGP * ch;
          } else {
            // Use original grade
            const grade = course.finalGrade || course.score?.grade || 'F';
            const gp = course.finalGradePoint ?? gradePointMap[grade] ?? 0;
            totalQP += gp * ch;
          }
          totalCH += ch;
        }
      }
      
      const currentCGPA = state.computed?.cgpa || 0;
      const projectedCGPA = totalCH > 0 ? totalQP / totalCH : 0;
      
      return {
        currentCGPA: currentCGPA,
        projectedCGPA: Math.round(projectedCGPA * 100) / 100,
        improvement: Math.round((projectedCGPA - currentCGPA) * 100) / 100,
        totalCredits: totalCH,
      };
    },
    
    // Calculate CGPA projection for on-hold courses
    calculateOnHoldProjection: (onHoldProjections = []) => {
      // onHoldProjections: [{ onHoldId, expectedGrade }]
      const gradePointMap = {
        'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
        'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
      };
      
      const currentCGPA = state.computed?.cgpa || 0;
      const currentCredits = state.computed?.totalCredits || 0;
      const currentQP = currentCGPA * currentCredits;
      
      let additionalQP = 0;
      let additionalCH = 0;
      
      for (const proj of onHoldProjections) {
        const course = (state.onHoldCourses || []).find(c => c.id === proj.onHoldId);
        if (course && proj.expectedGrade) {
          const gp = gradePointMap[proj.expectedGrade] || 0;
          const ch = course.creditHours || 3;
          additionalQP += gp * ch;
          additionalCH += ch;
        }
      }
      
      const newTotalCredits = currentCredits + additionalCH;
      const newTotalQP = currentQP + additionalQP;
      const projectedCGPA = newTotalCredits > 0 ? newTotalQP / newTotalCredits : 0;
      
      return {
        currentCGPA: currentCGPA,
        currentCredits: currentCredits,
        additionalCredits: additionalCH,
        projectedCGPA: Math.round(projectedCGPA * 100) / 100,
        improvement: Math.round((projectedCGPA - currentCGPA) * 100) / 100,
      };
    },
    
    // Get best courses to improve (highest potential CGPA impact)
    getBacklogImprovementPriority: () => {
      const backlogs = (state.backlogCourses || []).filter(b => !b.isImproved);
      const gradePointMap = {
        'A': 4.0, 'A-': 3.7, 'B+': 3.4, 'B': 3.0, 'B-': 2.7,
        'C+': 2.4, 'C': 2.0, 'C-': 1.7, 'D+': 1.4, 'D': 1.0, 'F': 0.0
      };
      
      const totalCredits = state.computed?.totalCredits || 1;
      
      // Calculate potential impact for each backlog
      return backlogs.map(b => {
        const currentGP = gradePointMap[b.originalGrade] || 0;
        const maxGP = 4.0; // If they get A
        const creditHours = b.creditHours || 0;
        
        // Potential CGPA increase if they get A
        const potentialQPGain = (maxGP - currentGP) * creditHours;
        const potentialCGPAIncrease = potentialQPGain / totalCredits;
        
        return {
          ...b,
          currentGradePoint: currentGP,
          maxPotentialGPAIncrease: Math.round(potentialCGPAIncrease * 1000) / 1000,
          priorityScore: creditHours * (4.0 - currentGP), // Higher CH and lower current grade = higher priority
        };
      }).sort((a, b) => b.priorityScore - a.priorityScore);
    },
    
    // Clear all data
    clearAllData: async () => {
      await AsyncStorage.removeItem(STORAGE_KEY);
      dispatch({ type: ActionTypes.LOAD_DATA, payload: initialState });
    },
  };
  
  return (
    <GradeContext.Provider value={{ state, ...actions }}>
      {children}
    </GradeContext.Provider>
  );
}

// =====================================================
// HOOK
// =====================================================

export function useGrades() {
  const context = useContext(GradeContext);
  if (!context) {
    throw new Error('useGrades must be used within a GradeProvider');
  }
  return context;
}

export default GradeContext;
