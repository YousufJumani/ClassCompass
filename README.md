# Attendance Tracker Mobile App

React Native (Expo) attendance tracker focused on decision making and risk awareness for exam eligibility.

## Features

### Course Tracking
- **Credit-based calculation**: Enter credit hours and total classes are auto-calculated (credits × 14 weeks)
- **Configurable thresholds**: Set your required attendance percentage (default 75%)
- **Forward-looking metrics**: See how many classes you can miss AND how many you must attend to recover
- **"What if?" simulation**: Preview what happens if you miss the next class

### Lab Support
- **Separate lab tracking**: Labs have 13 sessions (first week has no lab)
- **Custom miss limits**: Configure how many labs you're allowed to miss
- **Lab credits**: Track lab credits separately from course credits
- **Lab-specific warnings**: Visual alerts when approaching lab miss limits

### UI & UX
- Clean, modern light theme with color-coded status indicators
- Tab-based navigation between class and lab attendance
- Timeline history view with quick status changes
- Persistent storage - your data stays on your device

## Installation (Run on Your Phone)

### Prerequisites
1. Install **Expo Go** app on your phone:
   - [Android (Play Store)](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS (App Store)](https://apps.apple.com/app/expo-go/id982107779)

2. Make sure your phone and computer are on the **same WiFi network**

### Steps to Run

1. **Install dependencies** (first time only):
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npx expo start
   ```

3. **Connect your phone**:
   - A QR code will appear in the terminal
   - Open **Expo Go** app on your phone
   - Scan the QR code (Android: in-app scanner, iOS: camera app)
   - The app will load on your phone!

### Troubleshooting
- If connection fails, try pressing `s` in the terminal to switch to tunnel mode
- Make sure both devices are on the same network
- On iOS, you may need to use `npx expo start --tunnel`

## Data Storage
- All data is stored locally on your device using AsyncStorage
- No internet connection required after initial setup
- Data persists between app sessions
- Storage key: `attendance:subjects:v1`

## How Calculations Work

### Class Attendance
- **Total Classes** = Credit Hours × 14 weeks (configurable)
- **Can Miss** = How many more classes you can skip and still meet the threshold
- **Must Attend** = If below threshold, how many you need to recover eligibility

### Lab Attendance
- **Total Labs** = 13 sessions (first week has no lab)
- **Miss Limit** = Custom per course (e.g., can miss 3 labs)
- Labs use absolute miss count, not percentage

## Tech Stack
- React Native with Expo SDK 54
- React Navigation v6
- AsyncStorage for persistence
- No external backend required

