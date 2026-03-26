
import { Helmet } from "react-helmet-async";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import CourseLibrary from "./pages/CourseLibrary";
import CommunityFeed from "./pages/CommunityFeed";
import ExamCorner from "./pages/ExamCorner";
import LessonView from "./pages/LessonView";
import MindMapPage from "./pages/MindMapPage";
import MindMapEditorPage from "./pages/MindMapEditorPage";
import QuickNotesPage from "./pages/QuickNotesPage";
import { AnalysisReportView } from "./pages/AnalysisReportView";
import SquadPage from "./pages/SquadPage";
import Documentation from "./pages/Documentation";
import SupportPage from "./pages/SupportPage";
import ImmersiveVideoPage from "./pages/ImmersiveVideoPage";
import AdminDashboard from "./pages/AdminDashboard";
import ExamConfirmationView from "./pages/ExamConfirmationView"; // Added
import ExamReadyDashboard from "./pages/ExamReadyDashboard"; // Added
import MasterPlanView from "./pages/MasterPlanView"; // Added
import StudySessionPage from "./pages/StudySessionPage"; // NEW
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppLayout } from "./components/layout/AppLayout";


import { Analytics } from "@vercel/analytics/react";

import CategoryView from "./pages/CategoryView"; // Import Added
import { AuthWrapper } from "./components/AuthWrapper";
import { GlobalLoverCompanion } from "./components/AITutor/GlobalLoverCompanion"; // NEW
import { GoogleSetupGuide } from "./components/setup/GoogleSetupGuide"; // NEW
import { IncomingCallOverlay } from "./components/AITutor/IncomingCallOverlay"; // NEW
import { Toaster } from "sonner"; // NEW

function App() {
  return (
    <BrowserRouter>
      <Helmet>
        <link rel="preconnect" href="https://www.youtube.com" />
        <link rel="preconnect" href="https://i.ytimg.com" />
        <link rel="dns-prefetch" href="https://www.youtube.com" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
        <link rel="preload" as="image" href="https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80" />
      </Helmet>
      <AuthWrapper>
        <Analytics />
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            {/* Main Layout Routes (With Sidebar) */}
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/quick-notes" element={<QuickNotesPage />} />
              <Route path="/library" element={<CourseLibrary />} />
              <Route path="/global-corner" element={<CommunityFeed />} />
              <Route path="/exam-corner" element={<ExamCorner />} />
              <Route path="/exam/:examId/confirmation" element={<ExamConfirmationView />} />
              <Route path="/exam/:examId/plan" element={<MasterPlanView />} />
              <Route path="/exam/:examId/dashboard" element={<ExamReadyDashboard />} />
              <Route path="/analysis" element={<AnalysisReportView />} />
              <Route path="/mindmap" element={<MindMapPage />} />
              <Route path="/squad/:groupId" element={<SquadPage />} />
              <Route path="/documentation" element={<Documentation />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/admin" element={<AdminDashboard />} /> {/* Admin Dashboard */}
              <Route path="/study" element={<StudySessionPage />} />
            </Route>

            {/* Full Screen Routes (No Sidebar) */}
            <Route path="/category/:categoryId" element={<CategoryView />} />
            <Route path="/category/:categoryId/topic/:topicId" element={<LessonView />} />
            <Route path="/category/:categoryId/topic/:topicId/lesson/:subTopicId" element={<LessonView />} />

            <Route path="/mindmap/lesson" element={<LessonView />} />
            <Route path="/mindmap/editor" element={<MindMapEditorPage />} />
            <Route path="/mindmap/editor/:id" element={<MindMapEditorPage />} />
            <Route path="/watch/:videoId" element={<ImmersiveVideoPage />} />

          </Route>
        </Routes>
        {/* Global Components must be outside Routes but inside Router */}
        <GlobalLoverCompanion />
        <IncomingCallOverlay />
        <GoogleSetupGuide />

        <Toaster position="top-center" richColors /> {/* Mounted Here */}
      </AuthWrapper>
    </BrowserRouter>
  );
}

export default App;
