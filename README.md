# ClassCompasss Mobile App

classcompasss is an Expo-based student companion that combines **attendance risk tracking** and a **CGPA planning suite** in one app.

## What it solves
- Tracks attendance with forward-looking safety buffers (not just current percentage)
- Helps plan grade recovery with backlog/on-hold course workflows
- Centralizes daily schedule, reminders, and GPA decision tools in one place

## Core capabilities

### Attendance system
- Subject setup with credit-hours-based total classes (`creditHours × 14`)
- Class + lab attendance tracking (labs modeled as 13 sessions)
- Risk metrics per subject: current %, can skip, must attend, streaks
- Subject detail analytics with threshold markers and class/lab tabs
- History and archive workflow for completed/inactive subjects
- "What happens if I miss next class/lab" simulation

### Grades & CGPA system
- Semester and course tracking with current + past semester support
- CGPA/SGPA computation with grade mapping and risk classification
- CGPA Target Calculator (single and multi-semester planning)
- What-If simulation for grade scenarios
- Final Grade Calculator (required final marks by target grade)
- Future Planner with backlog-aware projections and CGPA ceiling analysis

### Academic management tools
- **Backlogs**: register retakes, estimate GPA impact, track improvements
- **On-Hold Courses**: maintain pending courses and project outcomes
- **Reminders**: due-date tracking with smart notification timing
- **Schedule**: weekly class timetable + class reminders
- **Today view**: today’s classes, upcoming deadlines, and at-risk snapshot
- **Smart Insights**: attendance/grade trends, projections, and personalized tips

## App structure
- Bottom tabs: `Attendance`, `Grades`
- Attendance stack: subject list, subject detail, history, schedule, today, insights
- Grades stack: dashboard, semester/course detail, CGPA tools, backlogs, on-hold, reminders, planner, final calculator

## Screenshots

### Attendance dashboard
![Attendance dashboard](docs/screenshots/screenshot-1.jpg)

### Semester list (grades)
![Semester list](docs/screenshots/screenshot-2.jpg)

### Grades dashboard
![Grades dashboard](docs/screenshots/screenshot-3.jpg)

### CGPA target calculator
![CGPA target calculator](docs/screenshots/screenshot-4.jpg)

### Subject detail
![Subject detail](docs/screenshots/screenshot-5.jpg)

## Installation (run on phone)

### Prerequisites
1. Install **Expo Go**:
   - [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS](https://apps.apple.com/app/expo-go/id982107779)
2. Keep phone and computer on the same Wi-Fi network

### Start
```bash
npm install
npx expo start
```

Scan the QR code in Expo Go.

## Data persistence
- Local-only storage via AsyncStorage (no backend)
- Key stores include:
  - `attendance:subjects:v1` (attendance subjects)
  - `@grade_system_data` (grade ecosystem)
  - `@class_schedule` (weekly schedule)
  - `@academic_calendar` (exam/holiday calendar)

## Tech stack
- React Native + Expo SDK 54
- React Navigation v6 (native stack + bottom tabs)
- AsyncStorage
- Expo Notifications

