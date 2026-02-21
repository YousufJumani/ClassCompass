/**
 * Smart Reminder System
 * 
 * Features:
 * 1. Attendance-aware reminders - Urgent if attendance is at risk
 * 2. Class schedule integration - Remind before classes
 * 3. Adaptive timing - Multiple reminders for important items
 * 4. Smart suggestions - Auto-detect exam patterns
 * 5. Quick actions from notifications
 */

import * as Notifications from 'expo-notifications';

// Notification configuration
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    priority: Notifications.AndroidNotificationPriority.HIGH,
  }),
});

/**
 * Smart notification timing based on reminder type and urgency
 */
export const NOTIFICATION_TIMINGS = {
  assignment: [
    { daysBefore: 1, hourOfDay: 9, label: '1 day before at 9 AM' },
    { daysBefore: 0, hourOfDay: 18, label: 'Same day at 6 PM' },
  ],
  exam: [
    { daysBefore: 7, hourOfDay: 9, label: '1 week before' },
    { daysBefore: 3, hourOfDay: 9, label: '3 days before' },
    { daysBefore: 1, hourOfDay: 9, label: '1 day before' },
    { daysBefore: 0, hourOfDay: 6, label: 'Exam day morning' },
  ],
  quiz: [
    { daysBefore: 2, hourOfDay: 20, label: '2 days before (evening)' },
    { daysBefore: 1, hourOfDay: 9, label: '1 day before' },
  ],
  project: [
    { daysBefore: 7, hourOfDay: 9, label: '1 week before' },
    { daysBefore: 3, hourOfDay: 9, label: '3 days before' },
    { daysBefore: 1, hourOfDay: 9, label: '1 day before' },
  ],
  presentation: [
    { daysBefore: 3, hourOfDay: 9, label: '3 days before' },
    { daysBefore: 1, hourOfDay: 20, label: 'Night before' },
    { daysBefore: 0, hourOfDay: 7, label: 'Presentation day' },
  ],
  class: [
    { minutesBefore: 30, label: '30 mins before class' },
    { minutesBefore: 15, label: '15 mins before (critical)' },
  ],
  other: [
    { daysBefore: 1, hourOfDay: 9, label: '1 day before' },
  ],
};

/**
 * Get urgency level based on attendance percentage
 */
export function getAttendanceUrgency(percentage, minRequired = 80) {
  const buffer = percentage - minRequired;
  
  if (buffer < 0) return { level: 'critical', label: 'BELOW MINIMUM', color: '#dc3545' };
  if (buffer < 3) return { level: 'danger', label: 'At Risk', color: '#fd7e14' };
  if (buffer < 5) return { level: 'warning', label: 'Low Buffer', color: '#ffc107' };
  if (buffer < 10) return { level: 'caution', label: 'Watch Out', color: '#17a2b8' };
  return { level: 'safe', label: 'Safe', color: '#28a745' };
}

/**
 * Generate smart class reminders based on attendance data
 */
export function generateClassReminders(subject, settings = {}) {
  const {
    reminderTime = 30, // minutes before class
    criticalThreshold = 3, // extra reminder if buffer < this
  } = settings;
  
  const reminders = [];
  
  if (!subject || !subject.sessions) return reminders;
  
  // Calculate current attendance
  const totalClasses = subject.plannedTotalClasses || 0;
  const attended = subject.sessions.filter(s => s.status === 'present').length;
  const missed = subject.sessions.filter(s => s.status === 'absent').length;
  const held = attended + missed;
  const percentage = held > 0 ? (attended / held) * 100 : 100;
  
  const urgency = getAttendanceUrgency(percentage, subject.minPercent || 80);
  
  // If at risk, add more aggressive reminders
  if (urgency.level === 'critical' || urgency.level === 'danger') {
    reminders.push({
      type: 'attendance_alert',
      title: `⚠️ ${subject.name} - Attendance Critical!`,
      body: `Currently at ${percentage.toFixed(1)}%. Every class counts!`,
      urgency: urgency.level,
      timing: [
        { minutesBefore: 60, label: '1 hour before' },
        { minutesBefore: 30, label: '30 mins before' },
        { minutesBefore: 15, label: 'Last call!' },
      ],
    });
  } else if (urgency.level === 'warning' || urgency.level === 'caution') {
    reminders.push({
      type: 'attendance_warning',
      title: `📊 ${subject.name} - Don't Skip!`,
      body: `Buffer: ${(percentage - (subject.minPercent || 80)).toFixed(1)}%. Keep it safe!`,
      urgency: urgency.level,
      timing: [
        { minutesBefore: 30, label: '30 mins before' },
      ],
    });
  }
  
  return reminders;
}

/**
 * Schedule smart notifications for a reminder
 */
export async function scheduleSmartNotifications(reminder, options = {}) {
  const {
    enableMultiple = true, // Enable multiple reminders per item
    attendanceData = null, // Subject attendance for context
    customTimings = null, // Override default timings
  } = options;
  
  const scheduledIds = [];
  
  try {
    // Get timings based on reminder type
    const timings = customTimings || NOTIFICATION_TIMINGS[reminder.type] || NOTIFICATION_TIMINGS.other;
    const dueDate = new Date(reminder.dueDate);
    const now = new Date();
    
    // Determine notification content based on urgency
    let urgencyPrefix = '';
    let extraBody = '';
    
    if (attendanceData) {
      const urgency = getAttendanceUrgency(attendanceData.percentage, attendanceData.minRequired);
      if (urgency.level === 'critical' || urgency.level === 'danger') {
        urgencyPrefix = '🚨 ';
        extraBody = ` | Attendance: ${attendanceData.percentage.toFixed(1)}%`;
      }
    }
    
    // Schedule each timing
    for (const timing of timings) {
      let triggerDate;
      
      if (timing.daysBefore !== undefined) {
        triggerDate = new Date(dueDate);
        triggerDate.setDate(triggerDate.getDate() - timing.daysBefore);
        triggerDate.setHours(timing.hourOfDay, 0, 0, 0);
      } else if (timing.minutesBefore !== undefined) {
        triggerDate = new Date(dueDate);
        triggerDate.setMinutes(triggerDate.getMinutes() - timing.minutesBefore);
      }
      
      // Only schedule if in the future
      if (triggerDate > now) {
        const notificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: urgencyPrefix + reminder.title,
            body: (reminder.courseName ? `${reminder.courseName}: ` : '') + 
                  (timing.label || 'Reminder') + extraBody,
            data: { 
              reminderId: reminder.id,
              type: reminder.type,
              timing: timing.label,
            },
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
          },
          trigger: triggerDate,
        });
        
        scheduledIds.push({
          id: notificationId,
          triggerDate: triggerDate.toISOString(),
          timing: timing.label,
        });
        
        // Only schedule first one if multiple disabled
        if (!enableMultiple) break;
      }
    }
    
    return { success: true, scheduledIds };
  } catch (error) {
    console.error('Smart notification scheduling error:', error);
    return { success: false, error: error.message, scheduledIds };
  }
}

/**
 * Schedule class reminder with attendance context
 */
export async function scheduleClassReminder(subject, classTime, dayOfWeek) {
  if (!subject) return { success: false, error: 'No subject provided' };
  
  const reminders = generateClassReminders(subject);
  const scheduledIds = [];
  
  try {
    for (const reminder of reminders) {
      // Calculate next occurrence of this day/time
      const now = new Date();
      const targetDate = getNextDayOccurrence(dayOfWeek, classTime);
      
      for (const timing of reminder.timing) {
        const triggerDate = new Date(targetDate);
        triggerDate.setMinutes(triggerDate.getMinutes() - timing.minutesBefore);
        
        if (triggerDate > now) {
          const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
              title: reminder.title,
              body: reminder.body + '\n' + timing.label,
              data: {
                subjectId: subject.id,
                type: 'class_reminder',
                urgency: reminder.urgency,
              },
              sound: true,
              priority: Notifications.AndroidNotificationPriority.HIGH,
              categoryIdentifier: 'attendance',
            },
            trigger: triggerDate,
          });
          
          scheduledIds.push({
            id: notificationId,
            triggerDate: triggerDate.toISOString(),
          });
        }
      }
    }
    
    return { success: true, scheduledIds };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Get next occurrence of a specific day and time
 */
function getNextDayOccurrence(dayOfWeek, timeString = '09:00') {
  const now = new Date();
  const [hours, minutes] = timeString.split(':').map(Number);
  
  const result = new Date(now);
  result.setHours(hours, minutes, 0, 0);
  
  const currentDay = now.getDay();
  let daysUntil = dayOfWeek - currentDay;
  
  if (daysUntil < 0 || (daysUntil === 0 && result <= now)) {
    daysUntil += 7;
  }
  
  result.setDate(result.getDate() + daysUntil);
  return result;
}

/**
 * Auto-suggest reminders based on semester patterns and academic calendar
 */
export function suggestReminders(semesters, existingReminders = [], academicCalendar = null) {
  const suggestions = [];
  const existingTitles = new Set(existingReminders.map(r => r.title.toLowerCase()));
  
  for (const semester of semesters) {
    if (semester.isPast) continue;
    
    for (const course of semester.courses || []) {
      // Suggest mid-term exam if not already exists
      const midTermTitle = `${course.name} - Mid Term`;
      if (!existingTitles.has(midTermTitle.toLowerCase())) {
        const midDate = academicCalendar?.midStart 
          ? parseCalendarDate(academicCalendar.midStart)
          : suggestMidTermDate();
        
        if (midDate && midDate > new Date()) {
          suggestions.push({
            type: 'exam',
            title: midTermTitle,
            courseName: course.name,
            courseId: course.id,
            semesterId: semester.id,
            suggestedDue: midDate,
            reason: academicCalendar?.midStart 
              ? `From your calendar: ${academicCalendar.midStart}` 
              : 'Mid-terms usually around week 8',
            priority: 'high',
          });
        }
      }
      
      // Suggest final exam
      const finalTitle = `${course.name} - Final Exam`;
      if (!existingTitles.has(finalTitle.toLowerCase())) {
        const finalDate = academicCalendar?.finalStart 
          ? parseCalendarDate(academicCalendar.finalStart)
          : suggestFinalDate();
        
        if (finalDate && finalDate > new Date()) {
          suggestions.push({
            type: 'exam',
            title: finalTitle,
            courseName: course.name,
            courseId: course.id,
            semesterId: semester.id,
            suggestedDue: finalDate,
            reason: academicCalendar?.finalStart 
              ? `From your calendar: ${academicCalendar.finalStart}` 
              : 'Finals usually in last 2 weeks',
            priority: 'high',
          });
        }
      }
      
      // For lab courses, suggest lab exams
      if (course.hasLab || course.labCredits > 0) {
        const labExamTitle = `${course.name} - Lab Exam`;
        if (!existingTitles.has(labExamTitle.toLowerCase())) {
          const labDate = academicCalendar?.finalStart 
            ? parseCalendarDate(academicCalendar.finalStart)
            : suggestFinalDate();
          
          if (labDate && labDate > new Date()) {
            // Lab exams are usually a few days before finals
            labDate.setDate(labDate.getDate() - 3);
            
            suggestions.push({
              type: 'exam',
              title: labExamTitle,
              courseName: course.name,
              courseId: course.id,
              semesterId: semester.id,
              suggestedDue: labDate,
              reason: 'Lab exams before finals',
              priority: 'normal',
            });
          }
        }
      }
    }
  }
  
  return suggestions;
}

/**
 * Parse calendar date string (e.g., "Mar 15", "June 1, 2026")
 */
function parseCalendarDate(dateStr) {
  if (!dateStr) return null;
  
  try {
    const now = new Date();
    const year = now.getFullYear();
    
    // Try parsing with current year
    let date = new Date(`${dateStr} ${year}`);
    
    // If invalid, try next year
    if (isNaN(date.getTime())) {
      date = new Date(`${dateStr} ${year + 1}`);
    }
    
    // If still invalid, try as-is
    if (isNaN(date.getTime())) {
      date = new Date(dateStr);
    }
    
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

/**
 * Suggest mid-term date (roughly week 8 of semester)
 */
function suggestMidTermDate() {
  const now = new Date();
  const semesterStart = new Date(now.getFullYear(), now.getMonth() <= 6 ? 1 : 8, 1); // Feb or Sep
  const midTermDate = new Date(semesterStart);
  midTermDate.setDate(midTermDate.getDate() + 56); // ~8 weeks
  
  if (midTermDate < now) {
    midTermDate.setDate(now.getDate() + 30); // Default to 1 month out
  }
  
  return midTermDate;
}

/**
 * Suggest final exam date (roughly week 16 of semester)
 */
function suggestFinalDate() {
  const now = new Date();
  const semesterStart = new Date(now.getFullYear(), now.getMonth() <= 6 ? 1 : 8, 1);
  const finalDate = new Date(semesterStart);
  finalDate.setDate(finalDate.getDate() + 112); // ~16 weeks
  
  if (finalDate < now) {
    finalDate.setDate(now.getDate() + 60); // Default to 2 months out
  }
  
  return finalDate;
}

/**
 * Cancel all notifications for a reminder
 */
export async function cancelReminderNotifications(reminderId) {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    
    for (const notification of scheduled) {
      if (notification.content.data?.reminderId === reminderId) {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Get all scheduled notifications with details
 */
export async function getScheduledNotifications() {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    
    return scheduled.map(n => ({
      id: n.identifier,
      title: n.content.title,
      body: n.content.body,
      trigger: n.trigger,
      data: n.content.data,
    }));
  } catch (error) {
    return [];
  }
}

/**
 * Request and check notification permissions
 */
export async function checkNotificationPermissions() {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      return { granted: status === 'granted', status };
    }
    
    return { granted: true, status: existingStatus };
  } catch (error) {
    return { granted: false, error: error.message };
  }
}

/**
 * Setup notification categories for quick actions
 */
export async function setupNotificationCategories() {
  try {
    await Notifications.setNotificationCategoryAsync('attendance', [
      {
        identifier: 'mark_present',
        buttonTitle: '✓ Attended',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'snooze',
        buttonTitle: '⏰ Snooze 10m',
        options: { opensAppToForeground: false },
      },
    ]);
    
    await Notifications.setNotificationCategoryAsync('reminder', [
      {
        identifier: 'complete',
        buttonTitle: '✓ Done',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'snooze_hour',
        buttonTitle: '⏰ 1 Hour',
        options: { opensAppToForeground: false },
      },
    ]);
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export default {
  NOTIFICATION_TIMINGS,
  getAttendanceUrgency,
  generateClassReminders,
  scheduleSmartNotifications,
  scheduleClassReminder,
  suggestReminders,
  cancelReminderNotifications,
  getScheduledNotifications,
  checkNotificationPermissions,
  setupNotificationCategories,
};
