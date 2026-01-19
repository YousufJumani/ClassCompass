import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SubjectsProvider } from './src/store/subjectsStore';
import SubjectsListScreen from './src/screens/SubjectsListScreen';
import SubjectDetailScreen from './src/screens/SubjectDetailScreen';
import HistoryScreen from './src/screens/HistoryScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SubjectsProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#f8fafc' },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="Subjects" component={SubjectsListScreen} />
          <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
          <Stack.Screen name="History" component={HistoryScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SubjectsProvider>
  );
}
