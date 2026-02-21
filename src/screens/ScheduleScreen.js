import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';
import * as Notifications from 'expo-notifications';
import { computeSubjectMetrics } from '../logic/attendanceLogic';

const STORAGE_KEY = '@class_schedule';
const ACADEMIC_CALENDAR_KEY = '@academic_calendar';

const DAYS = [
  { key: 0, short: 'Sun', full: 'Sunday' },
  { key: 1, short: 'Mon', full: 'Monday' },
  { key: 2, short: 'Tue', full: 'Tuesday' },
  { key: 3, short: 'Wed', full: 'Wednesday' },
  { key: 4, short: 'Thu', full: 'Thursday' },
  { key: 5, short: 'Fri', full: 'Friday' },
  { key: 6, short: 'Sat', full: 'Saturday' },
];

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
  '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
];

// Color palette for subjects
const SUBJECT_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
  '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#06b6d4',
];

export default function ScheduleScreen({ navigation }) {
  const { subjects } = useSubjects();
  const { theme } = useTheme();
  const activeSubjects = subjects.filter(s => !s.archived);
  
  const [schedule, setSchedule] = useState([]);
  const [academicCalendar, setAcademicCalendar] = useState({
    midStart: null,
    midEnd: null,
    finalStart: null,
    finalEnd: null,
    holidays: [],
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState(1); // Monday default
  const [reminderMinutes, setReminderMinutes] = useState(30);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  
  // Form state for adding class
  const [formData, setFormData] = useState({
    subjectId: null,
    subjectName: '',
    day: 1,
    startTime: '09:00',
    endTime: '10:00',
    room: '',
    isLab: false,
  });

  // Load saved schedule
  useEffect(() => {
    loadSchedule();
    loadAcademicCalendar();
  }, []);

  const loadSchedule = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        setSchedule(data.classes || []);
        setReminderMinutes(data.reminderMinutes || 30);
        setNotificationsEnabled(data.notificationsEnabled !== false);
      }
    } catch (e) {
      console.log('Error loading schedule:', e);
    }
  };

  const loadAcademicCalendar = async () => {
    try {
      const saved = await AsyncStorage.getItem(ACADEMIC_CALENDAR_KEY);
      if (saved) {
        setAcademicCalendar(JSON.parse(saved));
      }
    } catch (e) {
      console.log('Error loading calendar:', e);
    }
  };

  const saveSchedule = async (newSchedule, newReminderMinutes, newNotificationsEnabled) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
        classes: newSchedule,
        reminderMinutes: newReminderMinutes,
        notificationsEnabled: newNotificationsEnabled,
      }));
    } catch (e) {
      console.log('Error saving schedule:', e);
    }
  };

  const saveAcademicCalendar = async (calendar) => {
    try {
      await AsyncStorage.setItem(ACADEMIC_CALENDAR_KEY, JSON.stringify(calendar));
      setAcademicCalendar(calendar);
    } catch (e) {
      console.log('Error saving calendar:', e);
    }
  };

  // Get classes for a specific day
  const getClassesForDay = (dayKey) => {
    return schedule
      .filter(c => c.day === dayKey)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  // Get subject color
  const getSubjectColor = (subjectId) => {
    const index = activeSubjects.findIndex(s => s.id === subjectId);
    return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
  };

  // Get attendance info for a subject
  const getAttendanceInfo = (subjectId) => {
    const subject = activeSubjects.find(s => s.id === subjectId);
    if (!subject) return null;
    
    const metrics = computeSubjectMetrics(subject);
    return {
      percentage: metrics.currentPercent,
      canMiss: metrics.canMiss,
      isAtRisk: metrics.currentPercent < (subject.minPercent || 75) + 5,
      isCritical: metrics.currentPercent < (subject.minPercent || 75),
    };
  };

  // Add new class to schedule
  const handleAddClass = () => {
    if (!formData.subjectId || !formData.startTime) return;
    
    const newClass = {
      id: Date.now().toString(),
      ...formData,
    };
    
    const newSchedule = [...schedule, newClass];
    setSchedule(newSchedule);
    saveSchedule(newSchedule, reminderMinutes, notificationsEnabled);
    setShowAddModal(false);
    
    // Schedule notification for this class
    if (notificationsEnabled) {
      scheduleClassNotification(newClass);
    }
    
    // Reset form
    setFormData({
      subjectId: null,
      subjectName: '',
      day: selectedDay,
      startTime: '09:00',
      endTime: '10:00',
      room: '',
      isLab: false,
    });
  };

  // Delete class from schedule
  const handleDeleteClass = (classId) => {
    const newSchedule = schedule.filter(c => c.id !== classId);
    setSchedule(newSchedule);
    saveSchedule(newSchedule, reminderMinutes, notificationsEnabled);
    cancelClassNotification(classId);
  };

  // Schedule notification for a class
  const scheduleClassNotification = async (classItem) => {
    try {
      const subject = activeSubjects.find(s => s.id === classItem.subjectId);
      const attendance = getAttendanceInfo(classItem.subjectId);
      
      // Get next occurrence of this day
      const now = new Date();
      const targetDay = classItem.day;
      const [hours, minutes] = classItem.startTime.split(':').map(Number);
      
      let nextClass = new Date(now);
      nextClass.setHours(hours, minutes, 0, 0);
      
      const currentDay = now.getDay();
      let daysUntil = targetDay - currentDay;
      if (daysUntil < 0 || (daysUntil === 0 && nextClass <= now)) {
        daysUntil += 7;
      }
      nextClass.setDate(nextClass.getDate() + daysUntil);
      
      // Subtract reminder time
      const notifyTime = new Date(nextClass.getTime() - reminderMinutes * 60 * 1000);
      
      if (notifyTime > now) {
        // Create message based on attendance
        let title = `📚 ${subject?.name || classItem.subjectName}`;
        let body = `Class in ${reminderMinutes} minutes`;
        
        if (classItem.room) {
          body += ` • Room ${classItem.room}`;
        }
        
        if (attendance?.isCritical) {
          title = `🚨 ${subject?.name || classItem.subjectName} - DON'T MISS!`;
          body = `Attendance: ${attendance.percentage.toFixed(1)}% (CRITICAL!) • ${body}`;
        } else if (attendance?.isAtRisk) {
          title = `⚠️ ${subject?.name || classItem.subjectName}`;
          body = `Can miss ${attendance.canMiss} more • ${body}`;
        }
        
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            data: { classId: classItem.id, subjectId: classItem.subjectId },
            sound: true,
          },
          trigger: {
            weekday: targetDay + 1, // Expo uses 1-7 (Sun=1)
            hour: notifyTime.getHours(),
            minute: notifyTime.getMinutes(),
            repeats: true,
          },
          identifier: `class_${classItem.id}`,
        });
      }
    } catch (e) {
      console.log('Error scheduling notification:', e);
    }
  };

  // Cancel notification for a class
  const cancelClassNotification = async (classId) => {
    try {
      await Notifications.cancelScheduledNotificationAsync(`class_${classId}`);
    } catch (e) {
      console.log('Error canceling notification:', e);
    }
  };

  // Reschedule all notifications (when settings change)
  const rescheduleAllNotifications = async () => {
    // Cancel all existing class notifications
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
      if (notif.identifier?.startsWith('class_')) {
        await Notifications.cancelScheduledNotificationAsync(notif.identifier);
      }
    }
    
    // Reschedule if enabled
    if (notificationsEnabled) {
      for (const classItem of schedule) {
        await scheduleClassNotification(classItem);
      }
    }
  };

  // Get today's classes
  const todayClasses = useMemo(() => {
    const today = new Date().getDay();
    return getClassesForDay(today);
  }, [schedule]);

  // Get upcoming class
  const upcomingClass = useMemo(() => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const today = now.getDay();
    
    // Check today's remaining classes
    const todayRemaining = todayClasses.filter(c => {
      const [h, m] = c.startTime.split(':').map(Number);
      return h * 60 + m > currentTime;
    });
    
    if (todayRemaining.length > 0) {
      return { ...todayRemaining[0], isToday: true };
    }
    
    // Check next days
    for (let i = 1; i <= 7; i++) {
      const checkDay = (today + i) % 7;
      const dayClasses = getClassesForDay(checkDay);
      if (dayClasses.length > 0) {
        return { ...dayClasses[0], daysUntil: i };
      }
    }
    
    return null;
  }, [schedule, todayClasses]);

  // Format time for display
  const formatTime = (time) => {
    const [h, m] = time.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Class Schedule</Text>
        <TouchableOpacity onPress={() => setShowCalendarModal(true)}>
          <Ionicons name="calendar" size={24} color={theme.primary} />
        </TouchableOpacity>
      </View>

      {/* Upcoming Class Card */}
      {upcomingClass && (
        <View style={[styles.upcomingCard, { backgroundColor: theme.primary }]}>
          <View style={styles.upcomingTop}>
            <Text style={styles.upcomingLabel}>
              {upcomingClass.isToday ? '⏰ NEXT CLASS TODAY' : `📅 NEXT CLASS IN ${upcomingClass.daysUntil} DAY${upcomingClass.daysUntil > 1 ? 'S' : ''}`}
            </Text>
            {(() => {
              const attendance = getAttendanceInfo(upcomingClass.subjectId);
              if (attendance?.isCritical) {
                return <View style={styles.criticalBadge}><Text style={styles.criticalText}>CRITICAL</Text></View>;
              }
              if (attendance?.isAtRisk) {
                return <View style={styles.warningBadge}><Text style={styles.warningText}>AT RISK</Text></View>;
              }
              return null;
            })()}
          </View>
          <Text style={styles.upcomingSubject}>{upcomingClass.subjectName}</Text>
          <View style={styles.upcomingDetails}>
            <Text style={styles.upcomingTime}>
              {formatTime(upcomingClass.startTime)} - {formatTime(upcomingClass.endTime)}
            </Text>
            {upcomingClass.room && (
              <Text style={styles.upcomingRoom}>📍 Room {upcomingClass.room}</Text>
            )}
          </View>
        </View>
      )}

      {/* Settings Bar */}
      <View style={[styles.settingsBar, { backgroundColor: theme.card }]}>
        <View style={styles.settingItem}>
          <Ionicons name="notifications" size={18} color={notificationsEnabled ? '#f59e0b' : theme.textSecondary} />
          <Text style={[styles.settingLabel, { color: theme.textSecondary }]}>Reminders</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={(val) => {
              setNotificationsEnabled(val);
              saveSchedule(schedule, reminderMinutes, val);
              rescheduleAllNotifications();
            }}
            trackColor={{ false: theme.border, true: '#f59e0b40' }}
            thumbColor={notificationsEnabled ? '#f59e0b' : '#ccc'}
          />
        </View>
        <View style={[styles.settingDivider, { backgroundColor: theme.border }]} />
        <TouchableOpacity 
          style={styles.settingItem}
          onPress={() => {
            // Cycle through options: 15, 30, 45, 60
            const options = [15, 30, 45, 60];
            const currentIndex = options.indexOf(reminderMinutes);
            const nextIndex = (currentIndex + 1) % options.length;
            const newMinutes = options[nextIndex];
            setReminderMinutes(newMinutes);
            saveSchedule(schedule, newMinutes, notificationsEnabled);
            rescheduleAllNotifications();
          }}
        >
          <Ionicons name="time" size={18} color={theme.primary} />
          <Text style={[styles.settingLabel, { color: theme.textSecondary }]}>{reminderMinutes} min before</Text>
          <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Day Tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        style={styles.dayTabs}
        contentContainerStyle={styles.dayTabsContent}
      >
        {DAYS.map(day => {
          const dayClasses = getClassesForDay(day.key);
          const isToday = new Date().getDay() === day.key;
          return (
            <TouchableOpacity
              key={day.key}
              style={[
                styles.dayTab,
                { borderColor: theme.border },
                selectedDay === day.key && { backgroundColor: theme.primary, borderColor: theme.primary },
                isToday && selectedDay !== day.key && { borderColor: theme.primary },
              ]}
              onPress={() => setSelectedDay(day.key)}
            >
              <Text style={[
                styles.dayTabText,
                { color: theme.textSecondary },
                selectedDay === day.key && { color: '#fff' },
                isToday && selectedDay !== day.key && { color: theme.primary },
              ]}>
                {day.short}
              </Text>
              {dayClasses.length > 0 && (
                <View style={[
                  styles.dayDot,
                  { backgroundColor: selectedDay === day.key ? '#fff' : theme.primary },
                ]} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Classes for Selected Day */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.dayHeader}>
          <Text style={[styles.dayTitle, { color: theme.text }]}>
            {DAYS.find(d => d.key === selectedDay)?.full}
          </Text>
          <Text style={[styles.classCount, { color: theme.textSecondary }]}>
            {getClassesForDay(selectedDay).length} class{getClassesForDay(selectedDay).length !== 1 ? 'es' : ''}
          </Text>
        </View>

        {getClassesForDay(selectedDay).length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="cafe-outline" size={48} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Classes</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {selectedDay === 0 || selectedDay === 6 ? 'Enjoy your weekend!' : 'Tap + to add a class'}
            </Text>
          </View>
        ) : (
          getClassesForDay(selectedDay).map((classItem, index) => {
            const attendance = getAttendanceInfo(classItem.subjectId);
            const color = getSubjectColor(classItem.subjectId);
            
            return (
              <View 
                key={classItem.id} 
                style={[styles.classCard, { backgroundColor: theme.card }]}
              >
                <View style={[styles.classAccent, { backgroundColor: color }]} />
                <View style={styles.classContent}>
                  <View style={styles.classTop}>
                    <View style={styles.classInfo}>
                      <Text style={[styles.className, { color: theme.text }]}>
                        {classItem.subjectName}
                        {classItem.isLab && <Text style={{ color: '#14b8a6' }}> (Lab)</Text>}
                      </Text>
                      <View style={styles.classTimeRow}>
                        <Ionicons name="time-outline" size={14} color={theme.textSecondary} />
                        <Text style={[styles.classTime, { color: theme.textSecondary }]}>
                          {formatTime(classItem.startTime)} - {formatTime(classItem.endTime)}
                        </Text>
                        {classItem.room && (
                          <>
                            <Text style={{ color: theme.textSecondary }}> • </Text>
                            <Ionicons name="location-outline" size={14} color={theme.textSecondary} />
                            <Text style={[styles.classRoom, { color: theme.textSecondary }]}>
                              {classItem.room}
                            </Text>
                          </>
                        )}
                      </View>
                    </View>
                    <TouchableOpacity 
                      onPress={() => handleDeleteClass(classItem.id)}
                      style={styles.deleteBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                  
                  {attendance && (
                    <View style={[
                      styles.attendanceBar,
                      { backgroundColor: attendance.isCritical ? '#ef444420' : attendance.isAtRisk ? '#f59e0b20' : '#10b98120' }
                    ]}>
                      <Text style={[
                        styles.attendanceText,
                        { color: attendance.isCritical ? '#ef4444' : attendance.isAtRisk ? '#f59e0b' : '#10b981' }
                      ]}>
                        {attendance.isCritical ? '🚨 ' : attendance.isAtRisk ? '⚠️ ' : '✓ '}
                        {attendance.percentage.toFixed(1)}% attendance
                        {!attendance.isCritical && ` • Can miss ${attendance.canMiss} more`}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
        
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => {
          setFormData({ ...formData, day: selectedDay });
          setShowAddModal(true);
        }}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add Class Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.bg }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add Class</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Subject Selection */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Subject *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectPicker}>
                {activeSubjects.map((subject, index) => (
                  <TouchableOpacity
                    key={subject.id}
                    style={[
                      styles.subjectChip,
                      { borderColor: SUBJECT_COLORS[index % SUBJECT_COLORS.length] },
                      formData.subjectId === subject.id && { 
                        backgroundColor: SUBJECT_COLORS[index % SUBJECT_COLORS.length],
                      }
                    ]}
                    onPress={() => setFormData({ 
                      ...formData, 
                      subjectId: subject.id, 
                      subjectName: subject.name 
                    })}
                  >
                    <Text style={[
                      styles.subjectChipText,
                      { color: SUBJECT_COLORS[index % SUBJECT_COLORS.length] },
                      formData.subjectId === subject.id && { color: '#fff' }
                    ]}>
                      {subject.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {activeSubjects.length === 0 && (
                <View style={[styles.noSubjectsWarning, { backgroundColor: '#f59e0b20' }]}>
                  <Ionicons name="warning" size={20} color="#f59e0b" />
                  <Text style={styles.noSubjectsText}>
                    Add subjects in Attendance Tracker first
                  </Text>
                </View>
              )}

              {/* Day Selection */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Day</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayPicker}>
                {DAYS.map(day => (
                  <TouchableOpacity
                    key={day.key}
                    style={[
                      styles.dayChip,
                      { borderColor: theme.border },
                      formData.day === day.key && { backgroundColor: theme.primary, borderColor: theme.primary }
                    ]}
                    onPress={() => setFormData({ ...formData, day: day.key })}
                  >
                    <Text style={[
                      styles.dayChipText,
                      { color: theme.textSecondary },
                      formData.day === day.key && { color: '#fff' }
                    ]}>
                      {day.short}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Time Selection */}
              <View style={styles.timeRow}>
                <View style={styles.timeCol}>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>Start Time</Text>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    style={[styles.timePicker, { backgroundColor: theme.card }]}
                  >
                    {TIME_SLOTS.map(time => (
                      <TouchableOpacity
                        key={`start_${time}`}
                        style={[
                          styles.timeChip,
                          formData.startTime === time && { backgroundColor: theme.primary }
                        ]}
                        onPress={() => setFormData({ ...formData, startTime: time })}
                      >
                        <Text style={[
                          styles.timeChipText,
                          { color: theme.textSecondary },
                          formData.startTime === time && { color: '#fff' }
                        ]}>
                          {formatTime(time)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              <View style={styles.timeRow}>
                <View style={styles.timeCol}>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>End Time</Text>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    style={[styles.timePicker, { backgroundColor: theme.card }]}
                  >
                    {TIME_SLOTS.map(time => (
                      <TouchableOpacity
                        key={`end_${time}`}
                        style={[
                          styles.timeChip,
                          formData.endTime === time && { backgroundColor: theme.primary }
                        ]}
                        onPress={() => setFormData({ ...formData, endTime: time })}
                      >
                        <Text style={[
                          styles.timeChipText,
                          { color: theme.textSecondary },
                          formData.endTime === time && { color: '#fff' }
                        ]}>
                          {formatTime(time)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              {/* Room */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Room/Location (optional)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., A-201, Lab 3"
                placeholderTextColor={theme.textSecondary}
                value={formData.room}
                onChangeText={(text) => setFormData({ ...formData, room: text })}
              />

              {/* Is Lab Toggle */}
              <View style={[styles.toggleRow, { backgroundColor: theme.card }]}>
                <View style={styles.toggleInfo}>
                  <Ionicons name="flask" size={20} color="#14b8a6" />
                  <Text style={[styles.toggleLabel, { color: theme.text }]}>This is a Lab Session</Text>
                </View>
                <Switch
                  value={formData.isLab}
                  onValueChange={(val) => setFormData({ ...formData, isLab: val })}
                  trackColor={{ false: theme.border, true: '#14b8a640' }}
                  thumbColor={formData.isLab ? '#14b8a6' : '#ccc'}
                />
              </View>
            </ScrollView>

            <TouchableOpacity 
              style={[
                styles.saveBtn, 
                { backgroundColor: theme.primary },
                !formData.subjectId && { opacity: 0.5 }
              ]} 
              onPress={handleAddClass}
              disabled={!formData.subjectId}
            >
              <Text style={styles.saveBtnText}>Add to Schedule</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Academic Calendar Modal */}
      <Modal visible={showCalendarModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.bg }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>📅 Academic Calendar</Text>
              <TouchableOpacity onPress={() => setShowCalendarModal(false)}>
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={[styles.calendarHint, { color: theme.textSecondary }]}>
                Set your exam weeks to get better reminder suggestions
              </Text>

              <View style={[styles.calendarSection, { backgroundColor: theme.card }]}>
                <View style={styles.calendarSectionHeader}>
                  <Ionicons name="school" size={20} color="#f59e0b" />
                  <Text style={[styles.calendarSectionTitle, { color: theme.text }]}>Mid-Term Week</Text>
                </View>
                <View style={styles.dateInputs}>
                  <TextInput
                    style={[styles.dateInput, { backgroundColor: theme.bg, color: theme.text }]}
                    placeholder="Start (e.g., Mar 15)"
                    placeholderTextColor={theme.textSecondary}
                    value={academicCalendar.midStart || ''}
                    onChangeText={(text) => {
                      const newCal = { ...academicCalendar, midStart: text };
                      saveAcademicCalendar(newCal);
                    }}
                  />
                  <Text style={{ color: theme.textSecondary }}>→</Text>
                  <TextInput
                    style={[styles.dateInput, { backgroundColor: theme.bg, color: theme.text }]}
                    placeholder="End (e.g., Mar 22)"
                    placeholderTextColor={theme.textSecondary}
                    value={academicCalendar.midEnd || ''}
                    onChangeText={(text) => {
                      const newCal = { ...academicCalendar, midEnd: text };
                      saveAcademicCalendar(newCal);
                    }}
                  />
                </View>
              </View>

              <View style={[styles.calendarSection, { backgroundColor: theme.card }]}>
                <View style={styles.calendarSectionHeader}>
                  <Ionicons name="ribbon" size={20} color="#9c27b0" />
                  <Text style={[styles.calendarSectionTitle, { color: theme.text }]}>Final Exams Week</Text>
                </View>
                <View style={styles.dateInputs}>
                  <TextInput
                    style={[styles.dateInput, { backgroundColor: theme.bg, color: theme.text }]}
                    placeholder="Start (e.g., Jun 1)"
                    placeholderTextColor={theme.textSecondary}
                    value={academicCalendar.finalStart || ''}
                    onChangeText={(text) => {
                      const newCal = { ...academicCalendar, finalStart: text };
                      saveAcademicCalendar(newCal);
                    }}
                  />
                  <Text style={{ color: theme.textSecondary }}>→</Text>
                  <TextInput
                    style={[styles.dateInput, { backgroundColor: theme.bg, color: theme.text }]}
                    placeholder="End (e.g., Jun 15)"
                    placeholderTextColor={theme.textSecondary}
                    value={academicCalendar.finalEnd || ''}
                    onChangeText={(text) => {
                      const newCal = { ...academicCalendar, finalEnd: text };
                      saveAcademicCalendar(newCal);
                    }}
                  />
                </View>
              </View>

              <View style={[styles.tipBox, { backgroundColor: '#10b98115' }]}>
                <Ionicons name="bulb" size={18} color="#10b981" />
                <Text style={[styles.tipText, { color: '#10b981' }]}>
                  Tip: Once set, smart suggestions will use these dates for accurate exam reminders!
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity 
              style={[styles.saveBtn, { backgroundColor: theme.primary }]} 
              onPress={() => setShowCalendarModal(false)}
            >
              <Text style={styles.saveBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  upcomingCard: {
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 16,
  },
  upcomingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  upcomingLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
  },
  criticalBadge: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  criticalText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  warningBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  warningText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  upcomingSubject: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  upcomingDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  upcomingTime: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '500',
  },
  upcomingRoom: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
  },
  settingsBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  settingItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingLabel: {
    fontSize: 12,
    flex: 1,
  },
  settingDivider: {
    width: 1,
    marginHorizontal: 12,
  },
  dayTabs: {
    maxHeight: 50,
    marginBottom: 8,
  },
  dayTabsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dayTab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 50,
  },
  dayTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  dayTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  classCount: {
    fontSize: 13,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  classCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
  },
  classAccent: {
    width: 4,
  },
  classContent: {
    flex: 1,
    padding: 14,
  },
  classTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  classInfo: {
    flex: 1,
  },
  className: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  classTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  classTime: {
    fontSize: 13,
  },
  classRoom: {
    fontSize: 13,
  },
  deleteBtn: {
    padding: 4,
  },
  attendanceBar: {
    marginTop: 10,
    padding: 8,
    borderRadius: 8,
  },
  attendanceText: {
    fontSize: 12,
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  subjectPicker: {
    flexDirection: 'row',
  },
  subjectChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    marginRight: 10,
  },
  subjectChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  noSubjectsWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 10,
    marginTop: 8,
  },
  noSubjectsText: {
    color: '#f59e0b',
    fontSize: 13,
    flex: 1,
  },
  dayPicker: {
    flexDirection: 'row',
  },
  dayChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 8,
  },
  dayChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  timeRow: {
    marginTop: 8,
  },
  timeCol: {
    flex: 1,
  },
  timePicker: {
    borderRadius: 10,
    padding: 8,
  },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 6,
  },
  timeChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  saveBtn: {
    margin: 20,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  calendarHint: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  calendarSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  calendarSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  calendarSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  dateInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateInput: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 10,
    marginTop: 8,
  },
  tipText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
});
