import { useCallback, useEffect, useState } from 'react';
import { CarFront, Menu } from 'lucide-react';
import {
  getStoredAuth,
  ridesApi,
  saveStoredAuth,
  usersApi,
} from './services/api';
import type { AppView, AuthUser, Ride } from './types/cab';
import SlideDrawer from './components/SlideDrawer';
import AuthModal from './components/AuthModal';
import BookingWorkspace from './components/BookingWorkspace';
import DriverHub from './components/DriverHub';
import { MyRidesPage, PaymentsPage, ProfilePage } from './components/AccountPages';
import { AboutPage, ContactPage, HelpPage } from './components/InfoPages';

const HERO_IMAGE_PATH = '/src/assets/images/hero_city_cab_1794938542107.jpg';

export default function App() {
  const [auth, setAuth] = useState<AuthUser | null>(() => getStoredAuth());
  const [view, setView] = useState<AppView>(() =>
    getStoredAuth()?.role === 'ROLE_DRIVER' ? 'driver-hub' : 'home'
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const restoreActiveRide = useCallback(async (currentAuth: AuthUser | null) => {
    if (!currentAuth || currentAuth.role === 'ROLE_DRIVER') {
      setActiveRide(null);
      return;
    }
    try {
      const ride = await usersApi.getActiveRide(currentAuth.id);
      setActiveRide(ride);
    } catch {
      // Ignore if backend unreachable on initial mount; booking workspace surfaces real errors
    }
  }, []);

  useEffect(() => {
    restoreActiveRide(auth);
  }, [auth, restoreActiveRide]);

  // Poll active rider trip every 3.5 seconds while waiting or on trip
  useEffect(() => {
    if (!auth || auth.role === 'ROLE_DRIVER' || !activeRide) return;
    if (activeRide.status === 'COMPLETED' || activeRide.status === 'CANCELLED') return;

    const timer = setInterval(() => {
      ridesApi
        .getById(activeRide.id)
        .then((latest) => {
          if (latest.status === 'CANCELLED') {
            setActiveRide(null);
          } else {
            setActiveRide(latest);
          }
        })
        .catch(() => {});
    }, 3500);

    return () => clearInterval(timer);
  }, [auth, activeRide]);

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (nextAuth: AuthUser) => {
    saveStoredAuth(nextAuth);
    setAuth(nextAuth);
    if (nextAuth.role === 'ROLE_DRIVER') {
      setView('driver-hub');
    } else if (view === 'home') {
      setView('book');
    }
  };

  const handleLogout = () => {
    saveStoredAuth(null);
    setAuth(null);
    setActiveRide(null);
    setView('home');
  };

  const handleNavigate = (nextView: AppView) => {
    if (
      (nextView === 'rides' || nextView === 'payments' || nextView === 'profile' || nextView === 'driver-hub') &&
      !auth
    ) {
      handleOpenAuth('login');
      return;
    }
    setView(nextView);
  };

  const handleBookCta = () => {
    if (auth?.role === 'ROLE_DRIVER') {
      setView('driver-hub');
    } else {
      setView('book');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0D] text-zinc-100">
      {/* Top Bar matching Screen 1 layout with 3-line menu on top left */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0D]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-200 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setView('home')}
              className="text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              Book Easy
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <button
              type="button"
              onClick={() => setView('home')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'home' ? 'text-white' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setView('about')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'about' ? 'text-white' : ''
              }`}
            >
              About us
            </button>
            <button
              type="button"
              onClick={() => setView('help')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'help' ? 'text-white' : ''
              }`}
            >
              Help
            </button>
            <button
              type="button"
              onClick={() => setView('contact')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'contact' ? 'text-white' : ''
              }`}
            >
              Contact
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!auth ? (
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setView(auth.role === 'ROLE_DRIVER' ? 'driver-hub' : 'book')
                }
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
              >
                {auth.role === 'ROLE_DRIVER'
                  ? 'Driver Hub'
                  : activeRide
                  ? 'Active Ride'
                  : 'Book a ride'}
              </button>
            )}
          </div>
        </div>
      </header>

      <SlideDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        currentView={view}
        onNavigate={handleNavigate}
        auth={auth}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <main className="flex-1">
        {view === 'home' && (
          <>
            {/* Hero matching Screen 1: stacked photo-top on mobile, 2-column split on desktop */}
            <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
              <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
                {/* Text column (order-2 on mobile so image sits on top on phones) */}
                <div className="order-2 flex flex-col justify-center lg:order-1 lg:col-span-5">
                  <div className="flex items-center gap-3 text-white">
                    <CarFront className="h-9 w-9 shrink-0" />
                    <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                      Book Easy
                    </h1>
                  </div>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-zinc-300 sm:text-lg">
                    Your ride, one tap away. Safe, affordable and always on time.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleBookCta}
                      className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {auth?.role === 'ROLE_DRIVER' ? 'Open Driver Hub' : 'Book a ride'}
                    </button>
                    {!auth && (
                      <button
                        type="button"
                        onClick={() => handleOpenAuth('register')}
                        className="rounded-lg border border-white/20 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                      >
                        Create account
                      </button>
                    )}
                  </div>
                </div>

                {/* Right visual frame (order-1 on mobile so picture sits on top on phones) */}
                <div className="order-1 lg:order-2 lg:col-span-7">
                  <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#141418] sm:h-80 lg:h-[400px]">
                    {!heroImgFailed ? (
                      <img
                        src={HERO_IMAGE_PATH}
                        alt="Book Easy sedan cab on an illuminated city avenue at night"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0F172A] to-[#09090B] p-6 text-center">
                        <CarFront className="h-12 w-12 text-sky-400" />
                        <p className="text-sm font-medium text-zinc-300">
                          Ready for city pickups across Bike, Auto, and Cab
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean 3-column capability row below hero */}
              <div className="mt-16 grid gap-8 border-t border-white/10 pt-10 md:grid-cols-3">
                <div>
                  <p className="text-sm font-semibold text-white">01. Real distance fares</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    Pick any A and B address or tap the map to get live server-calculated km fares for Bike, Auto, and Cab.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">02. OTP trip verification</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    Every accepted trip generates a unique 4-digit start OTP so you always board the right vehicle.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">03. Built for riders &amp; drivers</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    Live request dispatch, availability toggles, digital payment receipts, and post-trip ratings.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        {view === 'book' && (
          <BookingWorkspace
            auth={auth}
            activeRide={activeRide}
            onActiveRideChange={setActiveRide}
            onRequireAuth={() => handleOpenAuth('login')}
            onRideArchived={() => restoreActiveRide(auth)}
          />
        )}

        {view === 'driver-hub' && auth?.role === 'ROLE_DRIVER' && (
          <DriverHub auth={auth} />
        )}

        {view === 'rides' && auth && auth.role !== 'ROLE_DRIVER' && (
          <MyRidesPage auth={auth} onBookNew={() => setView('book')} />
        )}

        {view === 'payments' && auth && auth.role !== 'ROLE_DRIVER' && (
          <PaymentsPage auth={auth} />
        )}

        {view === 'profile' && auth && (
          <ProfilePage
            auth={auth}
            onProfileUpdated={({ name: updatedName, email: updatedEmail }) => {
              const updatedAuth = { ...auth, name: updatedName, email: updatedEmail };
              saveStoredAuth(updatedAuth);
              setAuth(updatedAuth);
            }}
            onLogout={handleLogout}
            onAccountDeleted={handleLogout}
          />
        )}

        {view === 'about' && <AboutPage onBookNow={handleBookCta} />}
        {view === 'help' && <HelpPage />}
        {view === 'contact' && <ContactPage />}
      </main>

      <footer className="border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <span>Book Easy</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setView('about')} className="hover:text-zinc-300">
              About us
            </button>
            <button type="button" onClick={() => setView('help')} className="hover:text-zinc-300">
              Help
            </button>
            <button type="button" onClick={() => setView('contact')} className="hover:text-zinc-300">
              Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}