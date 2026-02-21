import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SubjectsProvider } from './src/store/subjectsStore';
import { GradeProvider } from './src/store/gradeStore';
import { ThemeProvider, useTheme } from './src/store/themeStore';

// Attendance screens
import SubjectsListScreen from './src/screens/SubjectsListScreen';
import SubjectDetailScreen from './src/screens/SubjectDetailScreen';
import HistoryScreen from './src/screens/HistoryScreen';

// Grade screens
import GradesDashboardScreen from './src/screens/GradesDashboardScreen';
import SemesterDetailScreen from './src/screens/SemesterDetailScreen';
import CourseDetailScreen from './src/screens/CourseDetailScreen';
import CGPACalculatorScreen from './src/screens/CGPACalculatorScreen';
import WhatIfSimulatorScreen from './src/screens/WhatIfSimulatorScreen';
import AddPastSemesterScreen from './src/screens/AddPastSemesterScreen';
import BacklogCoursesScreen from './src/screens/BacklogCoursesScreen';
import RemindersScreen from './src/screens/RemindersScreen';
import OnHoldCoursesScreen from './src/screens/OnHoldCoursesScreen';
import FuturePlannerScreen from './src/screens/FuturePlannerScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import TodayScreen from './src/screens/TodayScreen';
import FinalCalculatorScreen from './src/screens/FinalCalculatorScreen';
import InsightsScreen from './src/screens/InsightsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Tab icon component
function TabIcon({ label, emoji, focused, theme }) {
  return (
    <View style={{ alignItems: 'center', paddingTop: 6 }}>
      <Text style={{ fontSize: 20 }}>{emoji}</Text>
      <Text style={{ 
        fontSize: 10, 
        color: focused ? theme.primary : theme.textMuted,
        fontWeight: focused ? '600' : '400',
        marginTop: 2,
      }}>
        {label}
      </Text>
    </View>
  );
}

// Attendance Stack
function AttendanceStack() {
  const { theme } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="SubjectsList" component={SubjectsListScreen} />
      <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
      <Stack.Screen name="Schedule" component={ScheduleScreen} />
      <Stack.Screen name="Today" component={TodayScreen} />
      <Stack.Screen name="Insights" component={InsightsScreen} />
    </Stack.Navigator>
  );
}

// Grades Stack
function GradesStack() {
  const { theme } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="GradesDashboard" component={GradesDashboardScreen} />
      <Stack.Screen name="SemesterDetail" component={SemesterDetailScreen} />
      <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
      <Stack.Screen name="CGPACalculator" component={CGPACalculatorScreen} />
      <Stack.Screen name="WhatIfSimulator" component={WhatIfSimulatorScreen} />
      <Stack.Screen name="AddPastSemester" component={AddPastSemesterScreen} />
      <Stack.Screen name="BacklogCourses" component={BacklogCoursesScreen} />
      <Stack.Screen name="Reminders" component={RemindersScreen} />
      <Stack.Screen name="OnHoldCourses" component={OnHoldCoursesScreen} />
      <Stack.Screen name="FuturePlanner" component={FuturePlannerScreen} />
      <Stack.Screen name="Schedule" component={ScheduleScreen} />
      <Stack.Screen name="Today" component={TodayScreen} />
      <Stack.Screen name="FinalCalculator" component={FinalCalculatorScreen} />
      <Stack.Screen name="Insights" component={InsightsScreen} />
    </Stack.Navigator>
  );
}

// Main App with theme-aware navigation
function AppContent() {
  const { theme, isDark } = useTheme();
  
  const navTheme = {
    dark: isDark,
    colors: {
      primary: theme.primary,
      background: theme.bg,
      card: theme.tabBar,
      text: theme.text,
      border: theme.tabBorder,
      notification: theme.danger,
    },
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: theme.tabBar,
              borderTopWidth: 1,
              borderTopColor: theme.tabBorder,
              height: 60,
              paddingBottom: 6,
            },
            tabBarShowLabel: false,
          }}
        >
          <Tab.Screen 
            name="Attendance" 
            component={AttendanceStack}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon label="Attendance" emoji="📋" focused={focused} theme={theme} />
              ),
            }}
          />
          <Tab.Screen 
            name="Grades" 
            component={GradesStack}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon label="Grades" emoji="📊" focused={focused} theme={theme} />
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SubjectsProvider>
        <GradeProvider>
          <AppContent />
        </GradeProvider>
      </SubjectsProvider>
    </ThemeProvider>
  );
}
