import { useEffect, useState } from 'react';
import { STUDIO_TABS, type StudioTabId } from './chemistry/formatting';
import { LabHeader } from './components/LabHeader';
import { DesktopModuleNav, MobileBottomNav } from './components/ModuleNav';
import { MoModule } from './components/MoModule';
import { FrostModule } from './components/FrostModule';
import { SymmetryModule } from './components/SymmetryModule';
import { PolarityModule } from './components/PolarityModule';
import { SpinModule } from './components/SpinModule';

const VALID_IDS = new Set<string>(STUDIO_TABS.map((t) => t.id));

function readHashTab(): StudioTabId {
  if (typeof window === 'undefined') return 'mo';
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (VALID_IDS.has(raw)) {
    return raw as StudioTabId;
  }
  return 'mo';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTabId>(() => readHashTab());

  useEffect(() => {
    const onHashChange = () => {
      setActiveTab(readHashTab());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSelectTab = (tab: StudioTabId) => {
    setActiveTab(tab);
    const targetHash = `#${tab}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <LabHeader />
      <DesktopModuleNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 pb-24 md:pb-10">
        {activeTab === 'mo' && <MoModule />}
        {activeTab === 'frost' && <FrostModule />}
        {activeTab === 'symmetry' && <SymmetryModule />}
        {activeTab === 'polarity' && <PolarityModule />}
        {activeTab === 'spin' && <SpinModule />}

        <footer className="mt-8 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-slate-500">
          <span>Physical Chemistry II · FH IMC Krems · Bachelor Applied Chemistry</span>
          <span>UE 04 · Bonding &amp; Symmetry Studio · Deterministic local models</span>
        </footer>
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
    </div>
  );
}
