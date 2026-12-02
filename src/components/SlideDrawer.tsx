import { useEffect } from 'react';
import {
  CarFront,
  CreditCard,
  HelpCircle,
  History,
  Home,
  Info,
  LogIn,
  LogOut,
  Phone,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { AppView, AuthUser } from '../types/cab';

interface SlideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  auth: AuthUser | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
}

export default function SlideDrawer({
  isOpen,
  onClose,
  currentView,
  onNavigate,
  auth,
  onOpenAuth,
  onLogout,
}: SlideDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const isDriver = auth?.role === 'ROLE_DRIVER';

  const navItems: { view: AppView; label: string; icon: typeof Home }[] = [
    { view: 'home', label: 'Home', icon: Home },
    ...(isDriver
      ? [{ view: 'driver-hub' as AppView, label: 'Driver Hub', icon: CarFront }]
      : [{ view: 'book' as AppView, label: 'Book a ride', icon: CarFront }]),
    { view: 'about', label: 'About us', icon: Info },
    { view: 'help', label: 'Help', icon: HelpCircle },
    { view: 'contact', label: 'Contact', icon: Phone },
  ];

  const handleLinkClick = (view: AppView) => {
    onNavigate(view);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Dimmed backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />

      {/* Slide-out left drawer matching Screen 2 */}
      <aside
        role="dialog"
        aria-label="Navigation menu"
        className={`relative flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-white/10 bg-[#121215] p-6 text-zinc-100 shadow-2xl transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-white/10">
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className="text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded"
            >
              Book Easy
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="mt-6 flex flex-col gap-1.5" aria-label="Main navigation">
            {navItems.map(({ view, label, icon: Icon }) => {
              const active = currentView === view;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => handleLinkClick(view)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                    active
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-5">
          {!auth ? (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('register');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2.5 text-sm font-medium text-zinc-100 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                <span>Register</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="mb-2 px-3">
                <p className="truncate text-sm font-semibold text-white">{auth.name}</p>
                <p className="truncate text-xs text-zinc-400">
                  {auth.role === 'ROLE_DRIVER' ? 'Driver account' : 'Rider account'} · {auth.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleLinkClick('profile')}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  currentView === 'profile'
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <User className="h-4 w-4 shrink-0 text-zinc-400" />
                <span>Profile</span>
              </button>

              <button
                type="button"
                onClick={() => handleLinkClick(isDriver ? 'driver-hub' : 'rides')}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  currentView === (isDriver ? 'driver-hub' : 'rides')
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <History className="h-4 w-4 shrink-0 text-zinc-400" />
                <span>{isDriver ? 'Driver Hub & Trips' : 'My rides'}</span>
              </button>

              {!isDriver && (
                <button
                  type="button"
                  onClick={() => handleLinkClick('payments')}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    currentView === 'payments'
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <CreditCard className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span>Payments</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="mt-2 flex w-full items-center gap-3 rounded-lg border border-white/15 px-3 py-2 text-left text-sm font-medium text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
