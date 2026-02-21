import React, { useState, useMemo, useEffect } from 'react';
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
import { useGrades } from '../store/gradeStore';
import { useTheme } from '../store/themeStore';
import { createReminder, REMINDER_TYPES } from '../models/gradeModels';
import CustomDialog from '../components/CustomDialog';
import * as Notifications from 'expo-notifications';
import {
  NOTIFICATION_TIMINGS,
  scheduleSmartNotifications,
  suggestReminders,
  getScheduledNotifications,
  setupNotificationCategories,
} from '../logic/smartReminders';

const ACADEMIC_CALENDAR_KEY = '@academic_calendar';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const DAYS_OF_WEEK = [
  { key: 0, label: 'Sun', full: 'Sunday' },
  { key: 1, label: 'Mon', full: 'Monday' },
  { key: 2, label: 'Tue', full: 'Tuesday' },
  { key: 3, label: 'Wed', full: 'Wednesday' },
  { key: 4, label: 'Thu', full: 'Thursday' },
  { key: 5, label: 'Fri', full: 'Friday' },
  { key: 6, label: 'Sat', full: 'Saturday' },
];

// Simple date selector component
function SimpleDatePicker({ value, onChange, theme }) {
  const [showPicker, setShowPicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(value || new Date());
  
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear + 1];
  
  const handleConfirm = () => {
    onChange(selectedDate);
    setShowPicker(false);
  };
  
  return (
    <>
      <TouchableOpacity
        style={[datePickerStyles.button, { backgroundColor: theme.primary + '15' }]}
        onPress={() => setShowPicker(true)}
      >
        <Ionicons name='calendar-outline' size={20} color={theme.primary} />
        <Text style={[datePickerStyles.buttonText, { color: theme.primary }]}>
          {value.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </Text>
      </TouchableOpacity>
      
      <Modal visible={showPicker} transparent animationType='fade'>
        <View style={datePickerStyles.overlay}>
          <View style={[datePickerStyles.content, { backgroundColor: theme.bg }]}>
            <Text style={[datePickerStyles.title, { color: theme.text }]}>Select Due Date</Text>
            
            <View style={datePickerStyles.pickerRow}>
              {/* Month */}
              <ScrollView style={[datePickerStyles.pickerCol, { backgroundColor: theme.card }]} showsVerticalScrollIndicator={false}>
                {months.map((month, index) => (
                  <TouchableOpacity
                    key={month}
                    style={[
                      datePickerStyles.pickerItem,
                      selectedDate.getMonth() === index && [datePickerStyles.pickerItemActive, { backgroundColor: theme.primary }],
                    ]}
                    onPress={() => {
                      const newDate = new Date(selectedDate);
                      newDate.setMonth(index);
                      setSelectedDate(newDate);
                    }}
                  >
                    <Text style={[
                      datePickerStyles.pickerText,
                      { color: theme.textSecondary },
                      selectedDate.getMonth() === index && datePickerStyles.pickerTextActive,
                    ]}>
                      {month.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              {/* Day */}
              <ScrollView style={[datePickerStyles.pickerCol, { backgroundColor: theme.card }]} showsVerticalScrollIndicator={false}>
                {days.map(day => (
                  <TouchableOpacity
                    key={day}
                    style={[
                      datePickerStyles.pickerItem,
                      selectedDate.getDate() === day && [datePickerStyles.pickerItemActive, { backgroundColor: theme.primary }],
                    ]}
                    onPress={() => {
                      const newDate = new Date(selectedDate);
                      newDate.setDate(day);
                      setSelectedDate(newDate);
                    }}
                  >
                    <Text style={[
                      datePickerStyles.pickerText,
                      { color: theme.textSecondary },
                      selectedDate.getDate() === day && datePickerStyles.pickerTextActive,
                    ]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              {/* Year */}
              <ScrollView style={[datePickerStyles.pickerCol, { backgroundColor: theme.card }]} showsVerticalScrollIndicator={false}>
                {years.map(year => (
                  <TouchableOpacity
                    key={year}
                    style={[
                      datePickerStyles.pickerItem,
                      selectedDate.getFullYear() === year && [datePickerStyles.pickerItemActive, { backgroundColor: theme.primary }],
                    ]}
                    onPress={() => {
                      const newDate = new Date(selectedDate);
                      newDate.setFullYear(year);
                      setSelectedDate(newDate);
                    }}
                  >
                    <Text style={[
                      datePickerStyles.pickerText,
                      { color: theme.textSecondary },
                      selectedDate.getFullYear() === year && datePickerStyles.pickerTextActive,
                    ]}>
                      {year}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            
            <View style={datePickerStyles.buttons}>
              <TouchableOpacity 
                style={[datePickerStyles.cancelBtn, { backgroundColor: theme.card }]}
                onPress={() => setShowPicker(false)}
              >
                <Text style={[datePickerStyles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[datePickerStyles.confirmBtn, { backgroundColor: theme.primary }]}
                onPress={handleConfirm}
              >
                <Text style={datePickerStyles.confirmText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const datePickerStyles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 8,
    gap: 10,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    borderRadius: 16,
    padding: 20,
    width: '85%',
    maxHeight: '70%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  pickerRow: {
    flexDirection: 'row',
    height: 200,
    gap: 8,
  },
  pickerCol: {
    flex: 1,
    borderRadius: 8,
  },
  pickerItem: {
    padding: 10,
    alignItems: 'center',
  },
  pickerItemActive: {
    borderRadius: 6,
    marginHorizontal: 4,
  },
  pickerText: {
    fontSize: 14,
  },
  pickerTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelText: {
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default function RemindersScreen({ navigation }) {
  const { state, addReminder, updateReminder, deleteReminder } = useGrades();
  const { theme } = useTheme();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState(null);
  const [filter, setFilter] = useState('all');
  const [notificationPermission, setNotificationPermission] = useState(false);
  
  // Dialog states
  const [errorDialog, setErrorDialog] = useState({ visible: false, message: '' });
  const [deleteDialog, setDeleteDialog] = useState({ visible: false, reminder: null });
  const [infoDialog, setInfoDialog] = useState({ visible: false, title: '', message: '' });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [scheduledNotifs, setScheduledNotifs] = useState([]);
  const [academicCalendar, setAcademicCalendar] = useState(null);
  
  const reminders = state.reminders || [];
  
  // Load academic calendar
  useEffect(() => {
    AsyncStorage.getItem(ACADEMIC_CALENDAR_KEY)
      .then(saved => {
        if (saved) setAcademicCalendar(JSON.parse(saved));
      })
      .catch(() => {});
  }, []);
  
  // Smart suggestions using academic calendar
  const suggestions = useMemo(() => {
    return suggestReminders(state.semesters || [], reminders, academicCalendar);
  }, [state.semesters, reminders, academicCalendar]);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'assignment',
    dueDate: new Date(),
    semesterId: null,
    courseId: null,
    courseName: '',
    priority: 'normal',
    isRecurring: false,
    recurringType: 'weekly',
    recurringDay: 1, // Monday
    enableNotification: true,
  });
  
  const currentSemesters = (state.semesters || []).filter(s => !s.isPast);
  
  // Request notification permissions and setup on mount
  useEffect(() => {
    const init = async () => {
      await requestNotificationPermission();
      await setupNotificationCategories();
      const notifs = await getScheduledNotifications();
      setScheduledNotifs(notifs);
    };
    init();
  }, []);
  
  const requestNotificationPermission = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      setNotificationPermission(status === 'granted');
    } catch (error) {
      console.log('Notification permission error:', error);
    }
  };
  
  // Schedule SMART notifications for a reminder
  const scheduleNotification = async (reminder) => {
    if (!notificationPermission || !reminder.enableNotification) return;
    
    try {
      // Use smart notifications - multiple timings based on type
      const result = await scheduleSmartNotifications(reminder, {
        enableMultiple: true, // Schedule all timing notifications
      });
      
      if (result.scheduledIds.length > 0) {
        const notifs = await getScheduledNotifications();
        setScheduledNotifs(notifs);
        
        // Show confirmation with timing info
        const timings = result.scheduledIds.map(s => s.timing).join(', ');
        setInfoDialog({
          visible: true,
          title: '🔔 Smart Reminders Set',
          message: `${result.scheduledIds.length} notification(s) scheduled:\n${timings}`,
        });
      }
    } catch (error) {
      console.log('Notification scheduling error:', error);
    }
  };
  
  // Get all courses from current semesters
  const currentCourses = useMemo(() => {
    const courses = [];
    for (const sem of currentSemesters) {
      for (const course of sem.courses || []) {
        courses.push({
          ...course,
          semesterId: sem.id,
          semesterName: sem.name,
        });
      }
    }
    return courses;
  }, [currentSemesters]);
  
  // Filter reminders
  const filteredReminders = useMemo(() => {
    const now = new Date();
    let filtered = [...reminders];
    
    switch (filter) {
      case 'upcoming':
        filtered = filtered.filter(r => new Date(r.dueDate) >= now && !r.isCompleted);
        break;
      case 'overdue':
        filtered = filtered.filter(r => new Date(r.dueDate) < now && !r.isCompleted);
        break;
      case 'completed':
        filtered = filtered.filter(r => r.isCompleted);
        break;
      default:
        filtered = filtered.filter(r => !r.isCompleted);
    }
    
    return filtered.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [reminders, filter]);
  
  const overdueCount = useMemo(() => {
    const now = new Date();
    return reminders.filter(r => new Date(r.dueDate) < now && !r.isCompleted).length;
  }, [reminders]);
  
  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'assignment',
      dueDate: new Date(),
      semesterId: null,
      courseId: null,
      courseName: '',
      priority: 'normal',
      isRecurring: false,
      recurringType: 'weekly',
      recurringDay: 1,
      enableNotification: true,
    });
    setSelectedReminder(null);
  };
  
  const handleSave = async () => {
    if (!formData.title.trim()) {
      setErrorDialog({ visible: true, message: 'Title is required' });
      return;
    }
    
    let dueDate = formData.dueDate;
    
    // For recurring reminders, calculate the next occurrence
    if (formData.isRecurring && formData.recurringType === 'weekly') {
      const today = new Date();
      const targetDay = formData.recurringDay;
      const currentDay = today.getDay();
      let daysUntilTarget = targetDay - currentDay;
      if (daysUntilTarget <= 0) daysUntilTarget += 7;
      
      dueDate = new Date(today);
      dueDate.setDate(today.getDate() + daysUntilTarget);
    }
    
    const reminderData = createReminder({
      ...formData,
      dueDate: dueDate.toISOString(),
    });
    
    if (selectedReminder) {
      updateReminder(selectedReminder.id, reminderData);
    } else {
      addReminder(reminderData);
      await scheduleNotification(reminderData);
    }
    
    setShowAddModal(false);
    resetForm();
  };
  
  const handleEdit = (reminder) => {
    setSelectedReminder(reminder);
    setFormData({
      title: reminder.title,
      description: reminder.description || '',
      type: reminder.type,
      dueDate: new Date(reminder.dueDate),
      semesterId: reminder.semesterId,
      courseId: reminder.courseId,
      courseName: reminder.courseName || '',
      priority: reminder.priority || 'normal',
      isRecurring: reminder.isRecurring || false,
      recurringType: reminder.recurringType || 'weekly',
      recurringDay: reminder.recurringDay || 1,
      enableNotification: reminder.enableNotification !== false,
    });
    setShowAddModal(true);
  };
  
  const handleComplete = async (reminder) => {
    const wasCompleted = reminder.isCompleted;
    
    updateReminder(reminder.id, {
      isCompleted: !wasCompleted,
      completedAt: !wasCompleted ? new Date().toISOString() : null,
    });
    
    // If this is a recurring reminder being completed, create next occurrence
    if (!wasCompleted && reminder.isRecurring && reminder.recurringType === 'weekly') {
      const nextDue = new Date(reminder.dueDate);
      nextDue.setDate(nextDue.getDate() + 7);
      
      const nextReminder = createReminder({
        ...reminder,
        id: undefined, // Generate new ID
        dueDate: nextDue.toISOString(),
        isCompleted: false,
        completedAt: null,
        parentReminderId: reminder.id,
      });
      
      addReminder(nextReminder);
      await scheduleNotification(nextReminder);
      
      setInfoDialog({ 
        visible: true, 
        title: 'Recurring Reminder', 
        message: 'Next occurrence scheduled for ' + nextDue.toLocaleDateString() 
      });
    }
  };
  
  const handleDelete = (reminder) => {
    setDeleteDialog({ visible: true, reminder });
  };

  const confirmDelete = () => {
    if (deleteDialog.reminder) {
      deleteReminder(deleteDialog.reminder.id);
    }
    setDeleteDialog({ visible: false, reminder: null });
  };
  
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (date.toDateString() === now.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  
  const getDaysLeft = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.ceil((date - now) / (1000 * 60 * 60 * 24));
    return diff;
  };
  
  const getTypeIcon = (type) => {
    // Use REMINDER_TYPES object if available, fallback to defaults
    if (REMINDER_TYPES[type]) {
      return REMINDER_TYPES[type].icon;
    }
    // Fallback icons for any legacy types
    const icons = {
      assignment: 'document-text',
      exam: 'school',
      quiz: 'help-circle',
      project: 'folder',
      lab: 'flask',
      other: 'ellipsis-horizontal-circle',
    };
    return icons[type] || 'document';
  };
  
  const getTypeColor = (type) => {
    if (REMINDER_TYPES[type]) {
      return REMINDER_TYPES[type].color;
    }
    return '#607D8B';
  };
  
  const getPriorityColor = (priority) => {
    const colors = { high: '#ef4444', normal: '#3b82f6', low: '#6b7280' };
    return colors[priority] || '#3b82f6';
  };

  const renderReminderCard = (reminder) => {
    const daysLeft = getDaysLeft(reminder.dueDate);
    const isOverdue = daysLeft < 0 && !reminder.isCompleted;
    const isDueToday = daysLeft === 0;
    
    return (
      <View 
        key={reminder.id} 
        style={[
          styles.reminderCard, 
          { backgroundColor: theme.card },
          isOverdue && styles.overdueCard,
        ]}
      >
        <View style={styles.cardTop}>
          <TouchableOpacity
            style={[
              styles.checkbox,
              { borderColor: theme.primary },
              reminder.isCompleted && { backgroundColor: theme.primary }
            ]}
            onPress={() => handleComplete(reminder)}
          >
            {reminder.isCompleted && (
              <Ionicons name='checkmark' size={16} color='#fff' />
            )}
          </TouchableOpacity>
          
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <Text style={[
                styles.reminderTitle, 
                { color: theme.text },
                reminder.isCompleted && styles.completedText
              ]}>
                {reminder.title}
              </Text>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => handleEdit(reminder)}>
                  <Ionicons name='pencil' size={18} color={theme.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(reminder)}>
                  <Ionicons name='trash-outline' size={18} color='#ef4444' />
                </TouchableOpacity>
              </View>
            </View>
            
            <View style={styles.cardMeta}>
              <View style={[styles.typeBadge, { backgroundColor: theme.primary + '15' }]}>
                <Ionicons name={getTypeIcon(reminder.type)} size={12} color={theme.primary} />
                <Text style={[styles.typeText, { color: theme.primary }]}>
                  {reminder.type.charAt(0).toUpperCase() + reminder.type.slice(1)}
                </Text>
              </View>
              
              {reminder.courseName && (
                <Text style={[styles.courseText, { color: theme.textSecondary }]}>
                  {reminder.courseName}
                </Text>
              )}
              
              {reminder.isRecurring && (
                <View style={[styles.recurringBadge, { backgroundColor: '#10b98120' }]}>
                  <Ionicons name='repeat' size={12} color='#10b981' />
                  <Text style={styles.recurringText}>Weekly</Text>
                </View>
              )}
            </View>
          </View>
        </View>
        
        <View style={[styles.cardBottom, { borderTopColor: theme.border }]}>
          <View style={styles.dateInfo}>
            <Ionicons 
              name='calendar' 
              size={14} 
              color={isOverdue ? '#ef4444' : isDueToday ? '#f59e0b' : theme.textSecondary} 
            />
            <Text style={[
              styles.dateText,
              { color: isOverdue ? '#ef4444' : isDueToday ? '#f59e0b' : theme.textSecondary }
            ]}>
              {formatDate(reminder.dueDate)}
            </Text>
          </View>
          
          {!reminder.isCompleted && (
            <Text style={[
              styles.daysLeft,
              { color: isOverdue ? '#ef4444' : isDueToday ? '#f59e0b' : '#10b981' }
            ]}>
              {isOverdue 
                ? Math.abs(daysLeft) + ' day' + (Math.abs(daysLeft) !== 1 ? 's' : '') + ' overdue'
                : isDueToday 
                  ? 'Due today!'
                  : daysLeft + ' day' + (daysLeft !== 1 ? 's' : '') + ' left'
              }
            </Text>
          )}
          
          {reminder.isCompleted && (
            <Text style={[styles.completedLabel, { color: '#10b981' }]}>Completed</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['bottom']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name='arrow-back' size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Reminders</Text>
        <View style={{ width: 32 }} />
      </View>
      
      {/* Stats */}
      <View style={[styles.stats, { backgroundColor: theme.card }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.text }]}>{reminders.filter(r => !r.isCompleted).length}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Active</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#ef4444' }]}>{overdueCount}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Overdue</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#10b981' }]}>{reminders.filter(r => r.isCompleted).length}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Done</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#f59e0b' }]}>{scheduledNotifs.length}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Scheduled</Text>
        </View>
      </View>
      
      {/* Smart Suggestions Banner */}
      {suggestions.length > 0 && (
        <TouchableOpacity
          style={[styles.suggestionBanner, { backgroundColor: '#10b98115', borderColor: '#10b981' }]}
          onPress={() => setShowSuggestions(true)}
        >
          <View style={styles.suggestionBannerLeft}>
            <Ionicons name='bulb' size={20} color='#10b981' />
            <Text style={[styles.suggestionBannerText, { color: '#10b981' }]}>
              💡 {suggestions.length} Smart Suggestion{suggestions.length > 1 ? 's' : ''}
              {academicCalendar?.midStart ? ' (Calendar)' : ''}
            </Text>
          </View>
          <Ionicons name='chevron-forward' size={18} color='#10b981' />
        </TouchableOpacity>
      )}
      
      {/* Calendar Setup Hint */}
      {!academicCalendar?.midStart && suggestions.length === 0 && (
        <TouchableOpacity
          style={[styles.calendarHintBanner, { backgroundColor: '#3b82f615', borderColor: '#3b82f6' }]}
          onPress={() => navigation.navigate('Schedule')}
        >
          <Ionicons name='calendar' size={18} color='#3b82f6' />
          <Text style={[styles.calendarHintText, { color: '#3b82f6' }]}>
            📅 Set up your class schedule for smarter reminders
          </Text>
          <Ionicons name='arrow-forward' size={16} color='#3b82f6' />
        </TouchableOpacity>
      )}
      
      {/* Filter Tabs */}
      <View style={styles.filterTabs}>
        {[
          { key: 'all', label: 'Active' },
          { key: 'upcoming', label: 'Upcoming' },
          { key: 'overdue', label: 'Overdue' },
          { key: 'completed', label: 'Completed' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.filterTab,
              { borderColor: theme.border },
              filter === tab.key && { backgroundColor: theme.primary, borderColor: theme.primary }
            ]}
            onPress={() => setFilter(tab.key)}
          >
            <Text style={[
              styles.filterTabText,
              { color: theme.textSecondary },
              filter === tab.key && { color: '#fff' }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {/* Reminders List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {filteredReminders.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name='notifications-off-outline' size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Reminders</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {filter === 'all' ? 'Add reminders to track your deadlines' : 'No ' + filter + ' reminders'}
            </Text>
          </View>
        ) : (
          filteredReminders.map(renderReminderCard)
        )}
        
        <View style={{ height: 100 }} />
      </ScrollView>
      
      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => {
          resetForm();
          setShowAddModal(true);
        }}
      >
        <Ionicons name='add' size={28} color='#fff' />
      </TouchableOpacity>
      
      {/* Add/Edit Modal */}
      <Modal visible={showAddModal} animationType='slide' transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.bg }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {selectedReminder ? 'Edit Reminder' : 'New Reminder'}
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name='close' size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              {/* Title */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Title *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={formData.title}
                onChangeText={(text) => setFormData({...formData, title: text})}
                placeholder='e.g., Submit Lab Report'
                placeholderTextColor={theme.textSecondary}
              />
              
              {/* Type */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Type</Text>
              <View style={styles.typeSelector}>
                {Object.keys(REMINDER_TYPES).map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeBtn,
                      { backgroundColor: theme.card, borderColor: theme.border },
                      formData.type === type && { backgroundColor: REMINDER_TYPES[type].color, borderColor: REMINDER_TYPES[type].color }
                    ]}
                    onPress={() => setFormData({...formData, type})}
                  >
                    <Ionicons 
                      name={REMINDER_TYPES[type].icon} 
                      size={16} 
                      color={formData.type === type ? '#fff' : theme.textSecondary} 
                    />
                    <Text style={[
                      styles.typeBtnText,
                      { color: theme.textSecondary },
                      formData.type === type && { color: '#fff' }
                    ]}>
                      {REMINDER_TYPES[type].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Link to Course (Optional) */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Link to Course (Optional)</Text>
              <Text style={[styles.inputHint, { color: theme.textSecondary }]}>
                Associate this reminder with a specific course
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.coursePicker}>
                <TouchableOpacity
                  style={[
                    styles.courseChip,
                    { backgroundColor: theme.card, borderColor: theme.border },
                    !formData.courseId && { backgroundColor: theme.primary, borderColor: theme.primary }
                  ]}
                  onPress={() => setFormData({...formData, courseId: null, courseName: '', semesterId: null})}
                >
                  <Text style={[
                    styles.courseChipText,
                    { color: theme.textSecondary },
                    !formData.courseId && { color: '#fff' }
                  ]}>None</Text>
                </TouchableOpacity>
                {currentCourses.map(course => (
                  <TouchableOpacity
                    key={course.id}
                    style={[
                      styles.courseChip,
                      { backgroundColor: theme.card, borderColor: theme.border },
                      formData.courseId === course.id && { backgroundColor: theme.primary, borderColor: theme.primary }
                    ]}
                    onPress={() => setFormData({
                      ...formData,
                      courseId: course.id,
                      courseName: course.name,
                      semesterId: course.semesterId,
                    })}
                  >
                    <Text style={[
                      styles.courseChipText,
                      { color: theme.textSecondary },
                      formData.courseId === course.id && { color: '#fff' }
                    ]}>{course.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              {/* Recurring Toggle */}
              <View style={[styles.toggleRow, { backgroundColor: theme.card }]}>
                <View style={styles.toggleInfo}>
                  <Ionicons name='repeat' size={20} color={theme.primary} />
                  <View style={styles.toggleLabels}>
                    <Text style={[styles.toggleLabel, { color: theme.text }]}>Recurring Reminder</Text>
                    <Text style={[styles.toggleHint, { color: theme.textSecondary }]}>
                      Repeats weekly (great for lab submissions)
                    </Text>
                  </View>
                </View>
                <Switch
                  value={formData.isRecurring}
                  onValueChange={(val) => setFormData({...formData, isRecurring: val})}
                  trackColor={{ false: theme.border, true: theme.primary + '60' }}
                  thumbColor={formData.isRecurring ? theme.primary : '#f4f3f4'}
                />
              </View>
              
              {/* Day Selector (for recurring) */}
              {formData.isRecurring && (
                <>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>Repeat Every</Text>
                  <View style={styles.daySelector}>
                    {DAYS_OF_WEEK.map(day => (
                      <TouchableOpacity
                        key={day.key}
                        style={[
                          styles.dayBtn,
                          { backgroundColor: theme.card, borderColor: theme.border },
                          formData.recurringDay === day.key && { backgroundColor: theme.primary, borderColor: theme.primary }
                        ]}
                        onPress={() => setFormData({...formData, recurringDay: day.key})}
                      >
                        <Text style={[
                          styles.dayBtnText,
                          { color: theme.textSecondary },
                          formData.recurringDay === day.key && { color: '#fff' }
                        ]}>{day.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}
              
              {/* Due Date (for non-recurring) */}
              {!formData.isRecurring && (
                <>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>Due Date</Text>
                  <SimpleDatePicker
                    value={formData.dueDate}
                    onChange={(date) => setFormData({...formData, dueDate: date})}
                    theme={theme}
                  />
                </>
              )}
              
              {/* Notification Toggle */}
              <View style={[styles.toggleRow, { backgroundColor: theme.card, marginTop: 16 }]}>
                <View style={styles.toggleInfo}>
                  <Ionicons name='notifications' size={20} color='#f59e0b' />
                  <View style={styles.toggleLabels}>
                    <Text style={[styles.toggleLabel, { color: theme.text }]}>🔔 Smart Notifications</Text>
                    <Text style={[styles.toggleHint, { color: theme.textSecondary }]}>
                      {formData.type === 'exam' ? 'Get reminded 1 week, 3 days, 1 day before & exam day' :
                       formData.type === 'quiz' ? 'Get reminded 2 days & 1 day before' :
                       formData.type === 'project' ? 'Get reminded 1 week, 3 days & 1 day before' :
                       formData.type === 'presentation' ? 'Get reminded 3 days, night before & presentation day' :
                       'Get reminded 1 day before & same day evening'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={formData.enableNotification}
                  onValueChange={(val) => setFormData({...formData, enableNotification: val})}
                  trackColor={{ false: theme.border, true: '#f59e0b60' }}
                  thumbColor={formData.enableNotification ? '#f59e0b' : '#f4f3f4'}
                />
              </View>
              
              {!notificationPermission && formData.enableNotification && (
                <TouchableOpacity 
                  style={[styles.permissionWarning, { backgroundColor: '#f59e0b15' }]}
                  onPress={requestNotificationPermission}
                >
                  <Ionicons name='warning' size={16} color='#f59e0b' />
                  <Text style={styles.permissionWarningText}>
                    Tap to enable notification permissions
                  </Text>
                </TouchableOpacity>
              )}
              
              {/* Priority */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Priority</Text>
              <View style={styles.prioritySelector}>
                {[
                  { key: 'high', label: 'High', color: '#ef4444' },
                  { key: 'normal', label: 'Normal', color: '#3b82f6' },
                  { key: 'low', label: 'Low', color: '#6b7280' },
                ].map(p => (
                  <TouchableOpacity
                    key={p.key}
                    style={[
                      styles.priorityBtn,
                      { borderColor: p.color },
                      formData.priority === p.key && { backgroundColor: p.color }
                    ]}
                    onPress={() => setFormData({...formData, priority: p.key})}
                  >
                    <Text style={[
                      styles.priorityBtnText,
                      { color: p.color },
                      formData.priority === p.key && { color: '#fff' }
                    ]}>{p.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Description */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={formData.description}
                onChangeText={(text) => setFormData({...formData, description: text})}
                placeholder='Additional details...'
                placeholderTextColor={theme.textSecondary}
                multiline
                numberOfLines={3}
              />
            </ScrollView>
            
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {selectedReminder ? 'Update Reminder' : 'Add Reminder'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Error Dialog */}
      <CustomDialog
        visible={errorDialog.visible}
        title="Error"
        message={errorDialog.message}
        onCancel={() => setErrorDialog({ visible: false, message: '' })}
        onConfirm={() => setErrorDialog({ visible: false, message: '' })}
        confirmText="OK"
        confirmColor="#6366f1"
        showCancel={false}
        icon="⚠️"
      />

      {/* Delete Dialog */}
      <CustomDialog
        visible={deleteDialog.visible}
        title="Delete Reminder"
        message={`Delete "${deleteDialog.reminder?.title}"?`}
        onCancel={() => setDeleteDialog({ visible: false, reminder: null })}
        onConfirm={confirmDelete}
        confirmText="Delete"
        confirmColor="#ef4444"
        icon="🗑️"
      />

      {/* Info Dialog */}
      <CustomDialog
        visible={infoDialog.visible}
        title={infoDialog.title}
        message={infoDialog.message}
        onCancel={() => setInfoDialog({ visible: false, title: '', message: '' })}
        onConfirm={() => setInfoDialog({ visible: false, title: '', message: '' })}
        confirmText="OK"
        confirmColor="#6366f1"
        showCancel={false}
        icon="🔔"
      />

      {/* Smart Suggestions Modal */}
      <Modal visible={showSuggestions} animationType='slide' transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.bg, maxHeight: '80%' }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>💡 Smart Suggestions</Text>
              <TouchableOpacity onPress={() => setShowSuggestions(false)}>
                <Ionicons name='close' size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <Text style={[styles.suggestionIntro, { color: theme.textSecondary }]}>
                Based on your courses, here are reminders you might want to add:
              </Text>
              
              {suggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.suggestionCard, { backgroundColor: theme.card }]}
                  onPress={async () => {
                    const reminderData = createReminder({
                      title: suggestion.title,
                      type: suggestion.type,
                      dueDate: suggestion.suggestedDue.toISOString(),
                      courseId: suggestion.courseId,
                      courseName: suggestion.courseName,
                      semesterId: suggestion.semesterId,
                      priority: suggestion.priority,
                      enableNotification: true,
                    });
                    addReminder(reminderData);
                    await scheduleNotification(reminderData);
                    setShowSuggestions(false);
                  }}
                >
                  <View style={styles.suggestionCardTop}>
                    <View style={[styles.suggestionIcon, { backgroundColor: REMINDER_TYPES[suggestion.type]?.color + '20' }]}>
                      <Ionicons 
                        name={REMINDER_TYPES[suggestion.type]?.icon || 'document'} 
                        size={20} 
                        color={REMINDER_TYPES[suggestion.type]?.color || theme.primary} 
                      />
                    </View>
                    <View style={styles.suggestionInfo}>
                      <Text style={[styles.suggestionTitle, { color: theme.text }]}>
                        {suggestion.title}
                      </Text>
                      <Text style={[styles.suggestionMeta, { color: theme.textSecondary }]}>
                        {suggestion.courseName} • {suggestion.suggestedDue.toLocaleDateString()}
                      </Text>
                    </View>
                    <Ionicons name='add-circle' size={28} color={theme.primary} />
                  </View>
                  <Text style={[styles.suggestionReason, { color: theme.textSecondary }]}>
                    💭 {suggestion.reason}
                  </Text>
                </TouchableOpacity>
              ))}
              
              {suggestions.length === 0 && (
                <View style={styles.emptyState}>
                  <Ionicons name='checkmark-circle' size={48} color='#10b981' />
                  <Text style={[styles.emptyTitle, { color: theme.text }]}>All Caught Up!</Text>
                  <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                    No suggestions right now. You've added reminders for all predicted deadlines.
                  </Text>
                </View>
              )}
              
              <View style={{ height: 20 }} />
            </ScrollView>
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
  stats: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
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
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    marginVertical: 4,
  },
  filterTabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  reminderCard: {
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  cardTop: {
    flexDirection: 'row',
    padding: 14,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reminderTitle: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  completedText: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  courseText: {
    fontSize: 12,
  },
  recurringBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  recurringText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#10b981',
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '500',
  },
  daysLeft: {
    fontSize: 12,
    fontWeight: '600',
  },
  completedLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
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
    fontWeight: '500',
    marginBottom: 6,
    marginTop: 16,
  },
  inputHint: {
    fontSize: 12,
    marginBottom: 8,
    marginTop: -4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  typeBtnText: {
    fontSize: 13,
    fontWeight: '500',
  },
  coursePicker: {
    flexDirection: 'row',
  },
  courseChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  courseChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    marginTop: 16,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleLabels: {
    marginLeft: 12,
    flex: 1,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleHint: {
    fontSize: 12,
    marginTop: 2,
  },
  daySelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  dayBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  permissionWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  permissionWarningText: {
    fontSize: 12,
    color: '#f59e0b',
    flex: 1,
  },
  prioritySelector: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 2,
  },
  priorityBtnText: {
    fontSize: 14,
    fontWeight: '600',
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
  // Smart Suggestions styles
  suggestionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  suggestionBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  suggestionBannerText: {
    fontSize: 14,
    fontWeight: '600',
  },
  suggestionIntro: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  suggestionCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  suggestionCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  suggestionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionInfo: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  suggestionMeta: {
    fontSize: 12,
  },
  suggestionReason: {
    fontSize: 12,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(128,128,128,0.2)',
    fontStyle: 'italic',
  },
  calendarHintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  calendarHintText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
});