# Attendance Calculator

A React Native (Expo) attendance tracker app with decision-making support for exam eligibility.

## Project Overview
- **Framework**: React Native with Expo SDK 54
- **Navigation**: React Navigation v6 (native-stack)
- **Storage**: AsyncStorage for local persistence
- **Language**: JavaScript

## Architecture

### Core Files
- `App.js` - Main navigation setup
- `index.js` - App entry point with registerRootComponent

### Screens (`src/screens/`)
- `SubjectsListScreen.js` - Dashboard with subject cards and add modal
- `SubjectDetailScreen.js` - Detailed view with class/lab tabs, marking, simulation
- `HistoryScreen.js` - Timeline view of attendance records

### Components (`src/components/`)
- `SubjectCard.js` - Card component showing attendance metrics and lab status

### Logic (`src/logic/`)
- `attendanceLogic.js` - Core calculations:
  - `computeSubjectMetrics()` - Main attendance calculations
  - `computeLabMetrics()` - Lab-specific tracking
  - `simulateMissNextClass()` - "What if" simulation for classes
  - `simulateMissNextLab()` - "What if" simulation for labs

### Store (`src/store/`)
- `subjectsStore.js` - React Context + AsyncStorage persistence

## Key Features

### Credit-Based Calculation
- Total classes = credit hours × 14 weeks
- Labs have 13 sessions (first week has no lab)

### Metrics
- Current attendance percentage
- How many classes can still be missed
- How many must attend to recover eligibility
- Lab miss tracking with custom limits

### Data Model
```javascript
{
  id: string,
  name: string,
  creditHours: number,
  minPercent: number,
  plannedTotalClasses: number,
  hasLab: boolean,
  labCredits: number,
  maxLabMisses: number,
  sessions: Session[],
  labSessions: Session[],
  createdAt: string,
  archived: boolean
}
```

## Running the App
1. `npm install`
2. `npx expo start`
3. Scan QR code with Expo Go app
