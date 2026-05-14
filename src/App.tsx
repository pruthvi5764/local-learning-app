import { lazy, Suspense } from "react";
import { Helmet } from "react-helmet-async";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "sonner";
import { AuthWrapper } from "./components/AuthWrapper";
import { NativeRouteFeedback } from "./components/NativeRouteFeedback";
import { NetworkGuard } from "./components/NetworkGuard";
import { PerformancePanel } from "./components/PerformancePanel";

const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const CourseLibrary = lazy(() => import("./pages/CourseLibrary"));
const CommunityFeed = lazy(() => import("./pages/CommunityFeed"));
const ExamCorner = lazy(() => import("./pages/ExamCorner"));
const LessonView = lazy(() => import("./pages/LessonView"));
const MindMapPage = lazy(() => import("./pages/MindMapPage"));
const MindMapEditorPage = lazy(() => import("./pages/MindMapEditorPage"));
const QuickNotesPage = lazy(() => import("./pages/QuickNotesPage"));
const SquadPage = lazy(() => import("./pages/SquadPage"));
const Documentation = lazy(() => import("./pages/Documentation"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const ImmersiveVideoPage = lazy(() => import("./pages/ImmersiveVideoPage"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const ExamConfirmationView = lazy(() => import("./pages/ExamConfirmationView"));
const ExamReadyDashboard = lazy(() => import("./pages/ExamReadyDashboard"));
const MasterPlanView = lazy(() => import("./pages/MasterPlanView"));
const StudySessionPage = lazy(() => import("./pages/StudySessionPage"));
const CategoryView = lazy(() => import("./pages/CategoryView"));
const GoalPage = lazy(() => import("./pages/GoalPage"));

const AnalysisReportView = lazy(() =>
  import("./pages/AnalysisReportView").then((module) => ({ default: module.AnalysisReportView })),
);
const ProtectedRoute = lazy(() =>
  import("./components/ProtectedRoute").then((module) => ({ default: module.ProtectedRoute })),
);
const AppLayout = lazy(() =>
  import("./components/layout/AppLayout").then((module) => ({ default: module.AppLayout })),
);
const GlobalLoverCompanion = lazy(() =>
  import("./components/AITutor/GlobalLoverCompanion").then((module) => ({ default: module.GlobalLoverCompanion })),
);
const GoogleSetupGuide = lazy(() =>
  import("./components/setup/GoogleSetupGuide").then((module) => ({ default: module.GoogleSetupGuide })),
);
const IncomingCallOverlay = lazy(() =>
  import("./components/AITutor/IncomingCallOverlay").then((module) => ({ default: module.IncomingCallOverlay })),
);

function AppFallback() {
  return (
    <div className="min-h-screen w-full bg-black text-slate-100 flex items-center justify-center">
      <div className="text-sm font-semibold tracking-wide text-slate-300 animate-pulse">Loading...</div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Helmet>
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <link rel="preconnect" href="https://www.youtube.com" />
        <link rel="preconnect" href="https://i.ytimg.com" />
        <link rel="dns-prefetch" href="https://www.youtube.com" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
        <link rel="preload" as="image" href="https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80" />
      </Helmet>

      <PerformancePanel />
      <NativeRouteFeedback />
      <NetworkGuard />

      <AuthWrapper>
        <Analytics />
        <Suspense fallback={<AppFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Profile />} />
                <Route path="/quick-notes" element={<QuickNotesPage />} />
                <Route path="/library" element={<CourseLibrary />} />
                <Route path="/global-corner" element={<CommunityFeed />} />
                <Route path="/exam-corner" element={<ExamCorner />} />
                <Route path="/exam/:examId/confirmation" element={<ExamConfirmationView />} />
                <Route path="/exam/:examId/plan" element={<MasterPlanView />} />
                <Route path="/exam/:examId/dashboard" element={<ExamReadyDashboard />} />
                <Route path="/analysis" element={<AnalysisReportView />} />
                <Route path="/goals" element={<GoalPage />} />
                <Route path="/mindmap" element={<MindMapPage />} />
                <Route path="/squad/:groupId" element={<SquadPage />} />
                <Route path="/documentation" element={<Documentation />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/study" element={<StudySessionPage />} />
              </Route>

              <Route path="/category/:categoryId" element={<CategoryView />} />
              <Route path="/category/:categoryId/topic/:topicId" element={<LessonView />} />
              <Route path="/category/:categoryId/topic/:topicId/lesson/:subTopicId" element={<LessonView />} />
              <Route path="/mindmap/lesson" element={<LessonView />} />
              <Route path="/mindmap/editor" element={<MindMapEditorPage />} />
              <Route path="/mindmap/editor/:id" element={<MindMapEditorPage />} />
              <Route path="/watch/:videoId" element={<ImmersiveVideoPage />} />
            </Route>
          </Routes>

          <GlobalLoverCompanion />
          <IncomingCallOverlay />
          <GoogleSetupGuide />
        </Suspense>

        <Toaster position="top-center" richColors />
      </AuthWrapper>
    </BrowserRouter>
  );
}

export default App;
