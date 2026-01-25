import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SubjectsProvider } from './src/store/subjectsStore';
import { GradeProvider } from './src/store/gradeStore';
import { ThemeProvider } from './src/store/themeStore';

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

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Tab icon component
function TabIcon({ label, emoji, focused }) {
  return (
    <View style={{ alignItems: 'center', paddingTop: 6 }}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Text style={{ 
        fontSize: 10, 
        color: focused ? '#4f46e5' : '#64748b',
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
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="SubjectsList" component={SubjectsListScreen} />
      <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
    </Stack.Navigator>
  );
}

// Grades Stack
function GradesStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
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
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SubjectsProvider>
        <GradeProvider>
          <NavigationContainer>
            <StatusBar style="dark" />
          <Tab.Navigator
            screenOptions={{
              headerShown: false,
              tabBarStyle: {
                backgroundColor: '#fff',
                borderTopWidth: 1,
                borderTopColor: '#e2e8f0',
                height: 65,
                paddingBottom: 8,
              },
              tabBarShowLabel: false,
            }}
          >
            <Tab.Screen 
              name="Attendance" 
              component={AttendanceStack}
              options={{
                tabBarIcon: ({ focused }) => (
                  <TabIcon label="Attendance" emoji="📋" focused={focused} />
                ),
              }}
            />
            <Tab.Screen 
              name="Grades" 
              component={GradesStack}
              options={{
                tabBarIcon: ({ focused }) => (
                  <TabIcon label="Grades" emoji="📊" focused={focused} />
                ),
              }}
            />
            </Tab.Navigator>
          </NavigationContainer>
        </GradeProvider>
      </SubjectsProvider>
    </ThemeProvider>
  );
}
