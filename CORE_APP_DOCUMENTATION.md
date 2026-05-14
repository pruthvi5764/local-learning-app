# CORE - Comprehensive Application Documentation

## 🚀 Project Overview
**CORE** is a premium, AI-powered Personalized Learning Roadmaps engine designed for a high-performance mobile-first experience. It transforms static educational content (like YouTube videos and syllabi) into structured, interactive learning paths.

### 🛠 Technology Stack
- **Framework**: Vite + React 19 (TypeScript)
- **Styling**: Tailwind CSS + Framer Motion (Animations) + Lucide Icons
- **State Management**: Zustand (Lightweight, high-performance stores)
- **Native Bridge**: Capacitor 8 (Cross-platform Android/iOS support)
- **Backend/Auth**: Firebase (Authentication, Firestore, Storage)
- **AI Integration**: Custom AI providers via internal API (Groq/Gemini/OpenAI)
- **Visualization**: Mermaid.js (Charts) + React Flow (Mind Maps)

---

## 📂 Project Structure

### 1. `/src/pages` (The Core Views)
- **`Dashboard.tsx`**: Main entry point featuring personalized recommendations, progress tracking, and quick actions.
- **`LessonView.tsx` (MobileLessonView)**: Primary learning interface. Handles video playback (YouTube iframe), AI tutoring, notes, and progress.
- **`CategoryView.tsx`**: Displays the roadmap for a specific subject (Curriculum view).
- **`ExamCorner.tsx`**: Suite for exam prep, analysis, and strategy.
- **`AICompanionChat.tsx`**: WhatsApp-style interactive tutor for the "Global Lover" companion.
- **`ImmersiveVideoPage.tsx`**: Vertical video learner (Learning Reels).
- **`MindMapPage.tsx` & `MindMapEditorPage.tsx`**: Concept visualization and custom mind mapping.
- **`SquadPage.tsx`**: Community chat and collaboration for specific squads.
- **`Profile.tsx`**: User settings, stats, and achievements.
- **`StudySessionPage.tsx`**: Focused view for active study timers and goals.

### 2. `/src/store` (State Management Engine)
- **`useAppStore.ts`**: Global application configuration and top-level settings.
- **`useLoverStore.ts`**: Logic for the "Global Lover" AI companion (Personality, memory, voice).
- **`useExamStore.ts`**: Syllabus processing, risk assessment, and master task generation.
- **`useCommunityStore.ts`**: Management for feeds, community squads, and interactions.
- **`useTutorStore.ts`**: Session-specific AI tutor state (contextual Q&A).
- **`usePerfStore.ts`**: Real-time performance monitoring and analytics.
- **`useLearningStore.ts`**: Progress tracking, roadmap data, and completion markers.

### 3. `/src/components` (Reusable UI)
- **`/layout`**: `AppLayout.tsx` (Sidebar/Bottom-nav) and `NetworkGuard`.
- **`/ui`**: Atomic components (Button, Card, Badge, Slider, ScrollArea).
- **`/AITutor`**: Specialized AI interaction (Floating Sparkles, incoming call overlays).
- **`/setup`**: First-time user onboarding and configuration.

---

## 🌟 Key Modules & Features

### 1. AI Roadmap Generation
Transforms a simple goal into a curated curriculum:
- **Category**: Top-level course container.
- **Topic**: Section of the course with a specific objective.
- **Lesson**: Individual component containing learning materials and video.

### 2. Exam Forensics (Phase 2 & 3)
- **Syllabus Analysis**: Prioritizes topics (High/Medium/Low) based on frequency and difficulty.
- **Master Plan**: Strategic 30/60/90 day learning paths.
- **Daily Tasks**: Actionable items synchronized with the user's exam date.

### 3. Learning Reels
Vertical, immersive video player designed to eliminate distractions and focus core learning into short, manageable chunks.

### 4. Floating AI Buddy (Sparkles)
A persistent AI companion that:
- **Contextual Tutoring**: Knows exactly where you are in a lesson.
- **Voice Calling**: Simulated live mentoring calls.
- **Haptic Interaction**: Provides physical feedback on mobile devices.

---

## 📱 Mobile & Native Implementation
- **Safe Area Support**: Full `viewport-fit=cover` integration with `var(--safe-area-inset-*)` variables.
- **Native Components**: Custom haptics, status bar styling, and keyboard management.
- **Optimized Auth**: Native Google Sign-In bridge for high-security Android environments.

### 🎯 Documentation Summary (V1 Release)
- **Mobile UI**: 100% Audit completed.
- **Safe Areas**: Implemented in every layout.
- **Build Status**: Verified by `tsc` and `npm build`.
- **Current Artifact**: `core_version_1.apk`.

---

## 🔗 Route Reference
| Path | Functionality |
| :--- | :--- |
| `/` | Main Dashboard / Discovery |
| `/login` | Authentication Flow |
| `/library` | Saved Roadmaps & Courses |
| `/exam-corner` | Exam Preparation Suite |
| `/exam/:id/plan` | Coaching & Master Strategy |
| `/category/:id`| Full Roadmap Visualizer |
| `/watch/:id` | Learning Reels (TikTok Mode) |
| `/mindmap` | Visual Knowledge Manager |
| `/squad/:id` | Group Learning & Chat |

---
*Comprehensive System Documentation - CORE Project*
