import { Layers, Hexagon, Box, ArrowUpRight, Activity } from 'lucide-react';
import type { ComponentType } from 'react';
import { STUDIO_TABS, type StudioTabId } from '../chemistry/formatting';

const TAB_ICONS: Record<StudioTabId, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  mo: Layers,
  frost: Hexagon,
  symmetry: Box,
  polarity: ArrowUpRight,
  spin: Activity,
};

interface ModuleNavProps {
  activeTab: StudioTabId;
  onSelectTab: (tab: StudioTabId) => void;
}

export function DesktopModuleNav({ activeTab, onSelectTab }: ModuleNavProps) {
  return (
    <div className="hidden md:block bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-2.5">
        <div
          role="tablist"
          aria-label="Studio modules"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
        >
          {STUDIO_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`desktop-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/70'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${isActive ? 'text-violet-700' : 'text-slate-500'}`}
                  aria-hidden={true}
                />
                <span>{tab.fullTitle}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MobileBottomNav({ activeTab, onSelectTab }: ModuleNavProps) {
  return (
    <nav
      aria-label="Mobile studio navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur border-t border-slate-200"
    >
      <div role="tablist" aria-label="Studio modules" className="grid grid-cols-5 h-16">
        {STUDIO_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`mobile-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] px-0.5 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-600 ${
                isActive ? 'text-violet-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-2.5 h-0.5 bg-violet-700 rounded-b"
                />
              )}
              <Icon
                className={`w-5 h-5 ${isActive ? 'text-violet-700 stroke-[2.25]' : 'text-slate-500'}`}
                aria-hidden={true}
              />
              <span className="leading-none whitespace-nowrap">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
