
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import CategoryView from "./pages/CategoryView";
import LessonView from "./pages/LessonView";
import DailyLearning from "./pages/DailyLearning";
import { useEffect } from "react";
import { useAppStore } from "./store/useAppStore";

import Login from "./pages/Login";
import Profile from "./pages/Profile";
import GroupHub from "./pages/GroupHub";
import CommunityFeed from "./pages/CommunityFeed";
import NexusHubPage from "./pages/NexusHubPage";
import CourseLibrary from "./pages/CourseLibrary";
import { ProtectedRoute } from "./components/ProtectedRoute";

import { Analytics } from "@vercel/analytics/react";

function App() {
  const { theme, user, loadFromCloud, syncToCloud, categories, userProgress } = useAppStore();

  // Theme support
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Load data on login
  useEffect(() => {
    if (user?.uid) {
      loadFromCloud(user.uid);
    }
  }, [user?.uid]);

  // Auto-sync on changes (Debounced)
  useEffect(() => {
    if (user?.uid) {
      const timer = setTimeout(() => {
        syncToCloud();
      }, 2000); // 2s Debounce
      return () => clearTimeout(timer);
    }
  }, [categories, userProgress, user?.uid]);

  return (
    <BrowserRouter>
      <Analytics />
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/category/:categoryId" element={<CategoryView />} />
            <Route path="/daily" element={<DailyLearning />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/groups" element={<GroupHub />} />
            <Route path="/feed" element={<CommunityFeed />} />
            <Route path="/nexus" element={<NexusHubPage />} />
            <Route path="/library" element={<CourseLibrary />} />
            <Route path="/global-corner" element={<CommunityFeed />} />
          </Route>

          {/* LessonView - Full Screen (No Sidebar) */}
          <Route path="/category/:categoryId/topic/:topicId" element={<LessonView />} />
          <Route path="/category/:categoryId/topic/:topicId/lesson/:subTopicId" element={<LessonView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
