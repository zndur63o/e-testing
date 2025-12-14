import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './utils/supabase/info';
import { InitialSetup } from './components/InitialSetup';
import { AuthPage } from './components/AuthPage';
import { StudentDashboard } from './components/StudentDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { ExamTaking } from './components/ExamTaking';
import { StudyMaterialViewer } from './components/StudyMaterialViewer';
import { PerformanceReports } from './components/PerformanceReports';
import { Toaster } from './components/ui/sonner';

/**
 * Revalida Exam Preparation Platform
 * 
 * A complete web-based learning management system for medical exam preparation featuring:
 * - User authentication (registration & login)
 * - Student dashboard with exam access and progress tracking
 * - Admin panel for content and user management
 * - Mock exam system with timed tests
 * - Performance analytics and reports
 * - Study materials library
 * - Responsive design for all devices
 * 
 * Demo Credentials:
 * Admin: admin@revalida.com / admin123
 */

const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
  createdAt: string;
}

export type ViewType = 
  | 'initial-setup'
  | 'auth'
  | 'student-dashboard'
  | 'admin-dashboard'
  | 'exam-taking'
  | 'study-material'
  | 'performance';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('initial-setup');
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [setupComplete, setSetupComplete] = useState(false);

  // Check for existing session
  useEffect(() => {
    const hasSeenSetup = localStorage.getItem('revalida_setup_complete');
    if (hasSeenSetup === 'true') {
      setSetupComplete(true);
      setCurrentView('auth');
      checkSession();
    }
  }, []);

  const handleSetupComplete = () => {
    localStorage.setItem('revalida_setup_complete', 'true');
    setSetupComplete(true);
    setCurrentView('auth');
  };

  const checkSession = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (session && !error) {
        setAccessToken(session.access_token);
        
        // Fetch user profile
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-4e557c9f/admin/users`,
          {
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
          }
        );
        
        if (response.ok) {
          const data = await response.json();
          const currentUser = data.users.find((u: User) => u.id === session.user.id);
          if (currentUser) {
            setUser(currentUser);
            setCurrentView(currentUser.role === 'admin' ? 'admin-dashboard' : 'student-dashboard');
          }
        }
      }
    } catch (error) {
      console.error('Error checking session:', error);
    }
  };

  const handleLogin = (token: string, userData: User) => {
    setAccessToken(token);
    setUser(userData);
    setCurrentView(userData.role === 'admin' ? 'admin-dashboard' : 'student-dashboard');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAccessToken(null);
    setUser(null);
    setCurrentView('auth');
  };

  const handleStartExam = (examId: string) => {
    setSelectedExamId(examId);
    setCurrentView('exam-taking');
  };

  const handleViewMaterial = (materialId: string) => {
    setSelectedMaterialId(materialId);
    setCurrentView('study-material');
  };

  const handleBackToDashboard = () => {
    setSelectedExamId(null);
    setSelectedMaterialId(null);
    setCurrentView(user?.role === 'admin' ? 'admin-dashboard' : 'student-dashboard');
  };

  const handleViewPerformance = () => {
    setCurrentView('performance');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Toaster />
      
      {currentView === 'initial-setup' && (
        <InitialSetup onComplete={handleSetupComplete} />
      )}

      {currentView === 'auth' && (
        <AuthPage onLogin={handleLogin} />
      )}

      {currentView === 'student-dashboard' && user && accessToken && (
        <StudentDashboard
          user={user}
          accessToken={accessToken}
          onLogout={handleLogout}
          onStartExam={handleStartExam}
          onViewMaterial={handleViewMaterial}
          onViewPerformance={handleViewPerformance}
        />
      )}

      {currentView === 'admin-dashboard' && user && accessToken && (
        <AdminDashboard
          user={user}
          accessToken={accessToken}
          onLogout={handleLogout}
        />
      )}

      {currentView === 'exam-taking' && selectedExamId && accessToken && (
        <ExamTaking
          examId={selectedExamId}
          accessToken={accessToken}
          onComplete={handleBackToDashboard}
          onExit={handleBackToDashboard}
        />
      )}

      {currentView === 'study-material' && selectedMaterialId && accessToken && (
        <StudyMaterialViewer
          materialId={selectedMaterialId}
          accessToken={accessToken}
          onBack={handleBackToDashboard}
        />
      )}

      {currentView === 'performance' && user && accessToken && (
        <PerformanceReports
          userId={user.id}
          accessToken={accessToken}
          onBack={handleBackToDashboard}
        />
      )}
    </div>
  );
}