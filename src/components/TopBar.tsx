import { KeyRound, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ModuleId } from '../types/vagus';

interface TopBarProps {
  isAuthenticated: boolean;
  isShowingLanding?: boolean;
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  onOpenCodeModal: () => void;
  onGoHome?: () => void;
  onEnterWorkspace?: () => void;
}

const APP_NAV_ITEMS: { id: ModuleId; label: string }[] = [
  { id: 'urgence', label: 'Reset Rapide' },
  { id: 'plan30', label: 'Plan 30 Jours' },
  { id: 'vfc', label: 'Suivi VFC' },
  { id: 'preuves', label: 'Preuves & Anatomie' },
  { id: 'debunk', label: 'Débunking' },
  { id: 'regulation', label: 'Régulation' },
  { id: 'csd360', label: 'Code Serge Dessel®' },
];

const LANDING_NAV_ITEMS: { href: string; label: string }[] = [
  { href: '#presentation-app', label: 'Présentation' },
  { href: '#modules-apercu', label: 'Modules' },
  { href: '#philosophie-code', label: 'Philosophie CSD40°' },
  { href: '#avertissement', label: 'Sécurité' },
];

export function TopBar({
  isAuthenticated,
  isShowingLanding = !isAuthenticated,
  activeModule,
  onSelectModule,
  onOpenCodeModal,
  onGoHome,
  onEnterWorkspace,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showWorkspaceNav = isAuthenticated && !isShowingLanding;

  const handleNavClick = (id: ModuleId) => {
    onSelectModule(id);
    setMobileMenuOpen(false);
    const mainEl = document.getElementById('module-workspace');
    if (mainEl) {
      mainEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAnchorClick = (href: string) => {
    setMobileMenuOpen(false);
    const targetId = href.replace(/^#/, '');
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenAccessModal = () => {
    setMobileMenuOpen(false);
    onOpenCodeModal();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#050d1a]/95 backdrop-blur-md border-b border-[#d4af37]/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1 : Wordmark unique */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setMobileMenuOpen(false);
            if (onGoHome) {
              onGoHome();
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="font-editorial text-lg sm:text-2xl font-semibold tracking-wide text-[#f0c850] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0c850]"
        >
          VAGALI CSD40°
        </a>

        {/* Zone 2 : liens de navigation concis */}
        {showWorkspaceNav ? (
          <nav aria-label="Navigation principale" className="hidden lg:flex items-center gap-4 xl:gap-6">
            {APP_NAV_ITEMS.map((item) => {
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0c850] ${
                    isActive ? 'text-[#f0c850]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-px bg-[#d4af37]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav aria-label="Présentation du site" className="hidden md:flex items-center gap-6 xl:gap-8">
            {LANDING_NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleAnchorClick(item.href);
                }}
                className="py-2 text-sm font-medium text-slate-300 hover:text-[#f0c850] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0c850]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        {/* Zone 3 : Action primaire unique + menu mobile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {showWorkspaceNav ? (
            <button
              type="button"
              onClick={() => handleNavClick('urgence')}
              className="px-3 sm:px-4 py-2 min-h-[44px] text-xs sm:text-sm font-semibold text-[#050d1a] bg-[#d4af37] hover:bg-[#f0c850] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
            >
              Protocole &lt; 60s
            </button>
          ) : isAuthenticated && onEnterWorkspace ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterWorkspace();
              }}
              className="px-4 py-2 min-h-[44px] text-xs sm:text-sm font-semibold text-[#050d1a] bg-[#d4af37] hover:bg-[#f0c850] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
            >
              Ouvrir l’application
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenAccessModal}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] text-xs sm:text-sm font-semibold text-[#050d1a] bg-[#d4af37] hover:bg-[#f0c850] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
            >
              <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Code d’accès</span>
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`${
              showWorkspaceNav ? 'lg:hidden' : 'md:hidden'
            } p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-[#f0c850] border border-slate-800 rounded-md focus-visible:outline-2 focus-visible:outline-[#f0c850]`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navigation mobile"
          className={`${
            showWorkspaceNav ? 'lg:hidden' : 'md:hidden'
          } border-t border-slate-800/80 bg-[#0a1628] px-4 py-3`}
        >
          <div className="flex flex-col gap-1">
            {showWorkspaceNav
              ? APP_NAV_ITEMS.map((item) => {
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full text-left px-3 py-2.5 min-h-[44px] text-sm font-medium rounded-md transition-colors ${
                        isActive
                          ? 'bg-[#d4af37]/15 text-[#f0c850]'
                          : 'text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })
              : LANDING_NAV_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleAnchorClick(item.href);
                    }}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] flex items-center text-sm font-medium text-slate-200 hover:bg-slate-800/60 rounded-md transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
          </div>
        </nav>
      )}
    </header>
  );
}
