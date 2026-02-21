# Attendance Calculator
# ROLE & EXPECTATIONS

You are a senior software engineer + product architect.
Your job is to design and implement this system **properly**, not quickly.

If requirements are vague, infer *reasonable defaults* and clearly state assumptions.
If something is a bad idea, call it out and suggest a better alternative.
Prioritize correctness, scalability, and clarity over shortcuts.

No tutorial tone. No filler. No buzzwords.

---

# PROJECT OVERVIEW

**Project Name:** cgpa manifester

**One-line goal:**  
Build a system that predicts.

**Problem it solves:**  
Explain the real problem in 2–3 sentences. If the problem is weak or artificial, say so.

**Target user:**  
Who exactly is this for? (student, creator, business owner, internal tool, etc.)

---

# CORE REQUIREMENTS (NON-NEGOTIABLE)

List only what *must* exist for v1.

- Feature 1: [what it does, not how]
- Feature 2
- Feature 3

Also include:
- Data persistence requirements
- Offline/online behavior (if relevant)
- Performance expectations (rough, realistic)

If something doesn’t belong in v1, explicitly exclude it.

---

# CONSTRAINTS

These matter. Respect them.

- Platform: [web / mobile / desktop]
- Tech stack (if fixed): [React Native / Flutter / Expo / Node / etc.]
- Budget constraints: [free APIs only / no paid services]
- Skill constraints: assume the developer is **smart but not senior**

Do NOT introduce unnecessary libraries or abstractions.

---

# SYSTEM DESIGN EXPECTATIONS

Before writing code, do the following:

1. Propose a **high-level architecture**
2. Explain **data models / state shape**
3. Explain **core logic flows** (step-by-step)
4. Identify **edge cases and failure modes**
5. Explain what you are deliberately *not* building yet and why

Keep explanations tight and technical.

---

# IMPLEMENTATION RULES

When writing code:

- Prefer simple, readable solutions
- Avoid premature optimization
- No magic numbers without explanation
- Comment only where the intent is non-obvious
- Follow consistent naming and structure

If something is better handled later (v2), say it and move on.

---

# OUTPUT FORMAT

Respond in this order:

1. Assumptions you’re making
2. System architecture (text + optional diagram description)
3. Data models / schemas
4. Core logic breakdown
5. Implementation (code, modularized)
6. Known limitations
7. Clear next steps for iteration

No summaries. No motivational talk.

---

# QUALITY BAR

Before finishing, sanity-check your own work:

- Would this hold up in a real project?
- Is anything over-engineered?
- Is anything dangerously under-engineered?

If yes, fix it before responding.


A React Native (Expo) attendance tracker app with decision-making support for exam eligibility.

## Project Overview
Rounded corners
Icons: Emoji icons for visual clarity
Smooth fade animations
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
