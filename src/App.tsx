import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { GuestRoute, ProtectedRoute } from "./Components/ProtectedRoute";
import AppLayout from "./Components/layout/AppLayout";
import AuthPage from "./Pages/Auth/AuthPage";
import Day from "./Pages/Day";
import HabitsPage from "./Pages/Habits/HabitsPage";
import AddHabit from "./Pages/Habits/AddHabit";
import EditHabit from "./Pages/Habits/EditHabit";
import Profile from "./Pages/Profile";
import { getStartPage } from "./Context/SettingsContext";
import Dashboard from "./Pages/Dashboard";
import TasksPage from "./Pages/Tasks/TasksPage";
import PrayersPage from "./Pages/Prayers/PrayersPage";
import AzkarPage from "./Pages/Azkar/AzkarPage";
import TasbeehPage from "./Pages/Azkar/TasbeehPage";
import WorshipAdminPage from "./Pages/Admin/WorshipAdminPage";
import QuranPage from "./Pages/Quran/QuranPage";
import QuranReader from "./Pages/Quran/QuranReader";
import GoalsPage from "./Pages/Goals/GoalsPage";
import NotesPage from "./Pages/Notes/NotesPage";
import StatsPage from "./Pages/Stats/StatsPage";
import FeedbackPage from "./Pages/Feedback/FeedbackPage";
import AdminDashboardPage from "./Pages/Admin/AdminDashboardPage";
import AdminOpinionsPage from "./Pages/Admin/AdminOpinionsPage";

function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/day" element={<Day />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/habits/new" element={<AddHabit />} />
          <Route path="/habits/:id/edit" element={<EditHabit />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/prayers" element={<PrayersPage />} />
          <Route path="/azkar" element={<AzkarPage />} />
          <Route path="/azkar/tasbeeh" element={<TasbeehPage />} />
          <Route path="/quran" element={<QuranPage />} />
          <Route path="/quran/page/:page" element={<QuranReader />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />

          {/* الإدارة: سوبر أدمن بس */}
          <Route element={<ProtectedRoute roles={["SuperAdmin"]} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/opinions" element={<AdminOpinionsPage />} />
            <Route path="/admin/worship" element={<WorshipAdminPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={getStartPage()} replace />} />
    </Routes>
  );
}

export default App;
