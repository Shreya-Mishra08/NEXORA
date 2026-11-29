import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AICoachView } from './components/AICoachView';
import { AuthView } from './components/AuthView';
import { CertificatesLearningView } from './components/CertificatesLearningView';
import { DashboardView } from './components/DashboardView';
import { InternshipsView } from './components/InternshipsView';
import { LandingPage } from './components/LandingPage';
import { OnboardingView } from './components/OnboardingView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { SkillsView } from './components/SkillsView';
import { ToastContainer } from './components/ToastContainer';
import { WorkspaceLayout, type WorkspaceTab } from './components/WorkspaceLayout';

function NexoraRouter() {
  const { isAuthenticated, profile, login, addToast } = useApp();
  const [authScreenMode, setAuthScreenMode] = useState<'landing' | 'login' | 'register'>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [demoLoading, setDemoLoading] = useState(false);

  const handleQuickDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const p = await login('aarav.sharma@skillorbit.edu', 'SkillOrbit2026!');
      addToast('success', `Welcome, ${p.full_name}`, 'Demo student workspace loaded.');
      setActiveTab('dashboard');
    } catch (err) {
      addToast('error', 'Demo login failed', err instanceof Error ? err.message : undefined);
    } finally {
      setDemoLoading(false);
    }
  };

  if (!isAuthenticated) {
    if (authScreenMode === 'landing') {
      return (
        <LandingPage
          onOpenAuth={(mode) => setAuthScreenMode(mode)}
          onQuickDemoLogin={handleQuickDemoLogin}
          demoLoading={demoLoading}
        />
      );
    }
    return (
      <AuthView
        initialMode={authScreenMode}
        onBackToLanding={() => setAuthScreenMode('landing')}
      />
    );
  }

  if (profile && !profile.onboarding_completed) {
    return <OnboardingView />;
  }

  return (
    <WorkspaceLayout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'internships' && <InternshipsView />}
      {activeTab === 'skills' && <SkillsView />}
      {activeTab === 'certificates' && <CertificatesLearningView />}
      {activeTab === 'ai-coach' && <AICoachView />}
      {activeTab === 'profile' && <ProfileSettingsView />}
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <NexoraRouter />
      <ToastContainer />
    </AppProvider>
  );
}
