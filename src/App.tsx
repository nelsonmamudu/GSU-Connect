import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { Shell } from './components/shell/Shell';
import { PulseView } from './components/shell/PulseView';
import { ExploreView } from './components/shell/ExploreView';
import { TabBar } from './components/shell/TabBar';
import { ConnectCard } from './components/ConnectCard';
import { supabase } from './services/supabaseClient';
import { fetchCurrentUserProfile } from './services/supabaseService';
import { AppUser } from './types';
import { isOfficialChat } from './lib/chatPresentation';
import { haptic } from './lib/haptics';
import { useIsCurrentUserFounder } from './hooks/useFounder';

// Lazy-loaded screens
const LoginScreen = lazy(() => import('./components/LoginScreen'));
const CampusView = lazy(() => import('./components/CampusView'));
const PeopleView = lazy(() => import('./components/PeopleView'));
const ChatsView = lazy(() => import('./components/ChatsView'));
const RepositoryView = lazy(() => import('./components/RepositoryView'));
const ProfileView = lazy(() => import('./components/ProfileView'));
const SettingsView = lazy(() => import('./components/SettingsView'));
const CalendarView = lazy(() => import('./components/CalendarView'));
const GpaCalculatorScreen = lazy(() => import('./components/GpaCalculatorScreen'));
const PostScreen = lazy(() => import('./components/PostScreen'));
const ConfessionsView = lazy(() => import('./components/ConfessionsView'));

// ... (app wiring: auth gate, theme, routing, shell layout, tab state)
// Prototype alignment: Explore subtitle now reads "Discover campus".

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppInner />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

function AppInner() {
  const { user, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [activeTab, setActiveTab] = useState<'campus' | 'people' | 'chats' | 'repository' | 'profile'>('campus');

  useEffect(() => {
    if (!user) { setProfile(null); return; }
    let alive = true;
    fetchCurrentUserProfile(user.id).then((p) => { if (alive) setProfile(p); }).catch(() => {});
    return () => { alive = false; };
  }, [user]);

  if (loading) return <div className="grid min-h-screen place-items-center bg-bg"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" /></div>;
  if (!user || !profile) return <Suspense fallback={null}><LoginScreen /></Suspense>;

  return (
    <Shell theme={theme}>
      <Suspense fallback={<div className="grid min-h-[60vh] place-items-center"><div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" /></div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/campus" replace />} />
          <Route path="/campus" element={<CampusView currentUser={profile} activeTab={activeTab} onOpenTab={setActiveTab} />} />
          <Route path="/people" element={<PeopleView currentUser={profile} />} />
          <Route path="/chats" element={<ChatsView currentUser={profile} />} />
          <Route path="/repository" element={<RepositoryView currentUser={profile} />} />
          <Route path="/profile" element={<ProfileView currentUser={profile} theme={theme} onToggleTheme={toggleTheme} />} />
          <Route path="/settings" element={<SettingsView currentUser={profile} theme={theme} onToggleTheme={toggleTheme} />} />
          <Route path="/calendar" element={<CalendarView currentUser={profile} />} />
          <Route path="/gpa" element={<GpaCalculatorScreen currentUser={profile} />} />
          <Route path="/post" element={<PostScreen currentUser={profile} />} />
          <Route path="/confessions" element={<ConfessionsView currentUser={profile} />} />
          <Route path="*" element={<Navigate to="/campus" replace />} />
        </Routes>
      </Suspense>
      <TabBar active={activeTab} onChange={(t) => { haptic('selection'); setActiveTab(t); navigate(`/${t === 'campus' ? 'campus' : t}`); }} />
    </Shell>
  );
}
