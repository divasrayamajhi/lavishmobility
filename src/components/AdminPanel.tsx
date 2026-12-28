import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Car,
  CheckCircle2,
  Database,
  Edit3,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { STUDIO_IMAGE_ASSETS } from '../data/defaultCatalog';
import {
  AuthStatus,
  changeOwnPassword,
  fetchAuthStatus,
  loginAdmin,
  logoutAdmin,
  setupFirstAdmin,
} from '../lib/authClient';
import {
  addAdminUser,
  AdminCmsData,
  adminDeleteBooking,
  adminUpdateBooking,
  deleteHeroSlide,
  deleteOffer,
  deleteShowroom,
  deleteVehicle,
  loadAdminCmsData,
  removeAdminUser,
  saveHeroSlide,
  saveOffer,
  saveShowroom,
  saveSiteContent,
  saveSiteSettings,
  saveVehicle,
  seedOfficialCatalog,
} from '../lib/cmsService';
import {
  AdminRole,
  AdminSessionUser,
  Booking,
  BookingStatus,
  BookingType,
  FacilityType,
  formatNpr,
  HeroSlide,
  NEPAL_PROVINCES,
  Offer,
  OfferCategory,
  Showroom,
  SiteSettings,
  Vehicle,
} from '../types/cms';
import { CmsMediaField, MediaLibraryManager } from './admin/MediaLibraryManager';
import { PageCatalogEditor } from './admin/PageCatalogEditor';
import { SiteContentEditor } from './admin/SiteContentEditor';
import { VehicleEditorModal } from './admin/VehicleEditorModal';
import { KiaLogo, useResolvedMediaUrl, VehicleImage } from './KiaLogo';

type AdminSection =
  | 'overview'
  | 'site_content'
  | 'pages'
  | 'vehicles'
  | 'media'
  | 'slides'
  | 'offers'
  | 'showrooms'
  | 'bookings'
  | 'settings';

interface AdminPanelProps {
  adminUser: AdminSessionUser | null;
  onBackToSite: () => void;
  onDataMutated: () => void;
}

export function AdminPanel({ adminUser, onBackToSite, onDataMutated }: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [data, setData] = useState<AdminCmsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Standalone Auth State (First-run Setup or Email + Password Login)
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [setupDisplayName, setSetupDisplayName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');

  // Filters
  const [vehicleQuery, setVehicleQuery] = useState('');
  const [bookingTypeFilter, setBookingTypeFilter] = useState<'all' | BookingType>('all');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>('all');

  // Modals / Drawers
  const [vehicleEditor, setVehicleEditor] = useState<{ open: boolean; target: Vehicle | null }>({
    open: false,
    target: null,
  });
  const [slideModal, setSlideModal] = useState<{ open: boolean; target: HeroSlide | null }>({
    open: false,
    target: null,
  });
  const [offerModal, setOfferModal] = useState<{ open: boolean; target: Offer | null }>({
    open: false,
    target: null,
  });
  const [showroomModal, setShowroomModal] = useState<{ open: boolean; target: Showroom | null }>({
    open: false,
    target: null,
  });
  const [bookingModal, setBookingModal] = useState<Booking | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const resolvedFaviconPreview = useResolvedMediaUrl(settingsForm?.faviconUrl);
  const [savingSettings, setSavingSettings] = useState(false);

  // Add Admin form (email + password + role)
  const [newAdminForm, setNewAdminForm] = useState({
    email: '',
    displayName: '',
    password: '',
    role: 'cms_editor' as AdminRole,
  });

  // Change own password form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const loadAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const status = await fetchAuthStatus();
      setAuthStatus(status);
    } catch {
      setAuthStatus({ needsSetup: false, envAdminConfigured: false });
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminUser) {
      void loadAuthStatus();
    }
  }, [adminUser, loadAuthStatus]);

  const refreshAdminData = useCallback(async () => {
    if (!adminUser) return;
    setLoading(true);
    try {
      const loaded = await loadAdminCmsData();
      setData(loaded);
      setSettingsForm(loaded.settings);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to load CMS data.');
    } finally {
      setLoading(false);
    }
  }, [adminUser, showToast]);

  useEffect(() => {
    if (adminUser) {
      void refreshAdminData();
    } else {
      setData(null);
    }
  }, [adminUser, refreshAdminData]);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedOfficialCatalog();
      await refreshAdminData();
      onDataMutated();
      showToast('ok', 'Official Kia Nepal catalog synced to local CMS database.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Catalog sync failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (setupPassword.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await setupFirstAdmin({
        email: setupEmail,
        displayName: setupDisplayName,
        password: setupPassword,
      });
      setSetupPassword('');
      setSetupConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to create administrator account.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      await loginAdmin(loginEmail, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const filteredVehicles = useMemo(() => {
    if (!data) return [];
    const q = vehicleQuery.trim().toLowerCase();
    if (!q) return data.vehicles;
    return data.vehicles.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.fuelType.toLowerCase().includes(q),
    );
  }, [data, vehicleQuery]);

  const filteredBookings = useMemo(() => {
    if (!data) return [];
    return data.bookings.filter((b) => {
      const matchesType = bookingTypeFilter === 'all' || b.type === bookingTypeFilter;
      const matchesStatus = bookingStatusFilter === 'all' || b.status === bookingStatusFilter;
      return matchesType && matchesStatus;
    });
  }, [data, bookingTypeFilter, bookingStatusFilter]);

  // Auth Gate: Standalone First-Run Setup or Email + Password Sign-In
  if (!adminUser) {
    if (authLoading) {
      return (
        <div className="min-h-screen bg-[#05141F] flex items-center justify-center p-6">
          <div className="text-sm text-slate-300 font-medium">Checking admin portal status...</div>
        </div>
      );
    }

    if (authStatus?.needsSetup) {
      return (
        <div className="min-h-screen bg-[#05141F] flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white max-w-md w-full p-6 sm:p-8 border border-slate-200 space-y-6">
            <div className="flex items-center justify-between">
              <KiaLogo className="h-5 text-[#05141F]" />
              <button
                type="button"
                onClick={onBackToSite}
                className="text-xs font-medium text-[#37434D] hover:text-[#05141F] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Storefront
              </button>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#BB162B] mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                First-Run Admin Setup
              </div>
              <h1 className="text-2xl font-bold text-[#05141F] tracking-tight">
                Create Primary Admin Account
              </h1>
              <p className="text-xs text-[#37434D] mt-2 leading-relaxed">
                Set up your Super Admin email and password for this self-hosted Kia Nepal CMS. This
                setup step locks automatically once completed.
              </p>
            </div>

            {authError && (
              <div className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#BB162B]">
                {authError}
              </div>
            )}

            <form onSubmit={handleFirstRunSetup} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={setupDisplayName}
                  onChange={(e) => setSetupDisplayName(e.target.value)}
                  placeholder="e.g., Site Administrator"
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] mb-1.5">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] mb-1.5">
                  Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={setupConfirmPassword}
                  onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.1em] py-3.5 px-5 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                {authSubmitting ? 'Creating Admin...' : 'Create Super Admin & Enter CMS'}
              </button>
            </form>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#05141F] flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full p-6 sm:p-8 border border-slate-200 space-y-6">
          <div className="flex items-center justify-between">
            <KiaLogo className="h-5 text-[#05141F]" />
            <button
              type="button"
              onClick={onBackToSite}
              className="text-xs font-medium text-[#37434D] hover:text-[#05141F] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Storefront
            </button>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#05141F] tracking-tight">
              Kia Nepal CMS Admin
            </h1>
            <p className="text-xs text-[#37434D] mt-2 leading-relaxed">
              Sign in with your administrator email and password to manage vehicle listings, hero
              banners, menus, custom fonts, offers, showrooms, and customer bookings.
            </p>
          </div>

          {authError && (
            <div className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#BB162B]">
              {authError}
            </div>
          )}

          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.1em] py-3.5 px-5 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              {authSubmitting ? 'Signing In...' : 'Sign In to CMS'}
            </button>
          </form>

          <p className="text-[11px] text-slate-500">
            Self-hosted CMS authentication with salted password hashing and server-verified sessions.
          </p>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminSection; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'site_content', label: 'Homepage, Header & Font', icon: Globe },
    { id: 'pages', label: 'Pages (Buy / Service / Discover)', icon: FileText, count: 14 },
    { id: 'vehicles', label: 'Vehicles Catalog', icon: Car, count: data?.vehicles.length },
    { id: 'media', label: 'Media Library', icon: FolderOpen },
    { id: 'slides', label: 'Hero Banners', icon: ImageIcon, count: data?.heroSlides.length },
    { id: 'offers', label: 'Offers & News', icon: Tag, count: data?.offers.length },
    { id: 'showrooms', label: 'Showrooms', icon: MapPin, count: data?.showrooms.length },
    {
      id: 'bookings',
      label: 'Bookings & Leads',
      icon: CalendarClock,
      count: data?.bookings.filter((b) => b.status === 'new').length,
    },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  const sectionTitleMap: Record<AdminSection, string> = {
    overview: 'CMS Overview',
    site_content: 'Homepage, Header Logo, Menus, Typography & Forms',
    pages: 'Pages Catalog (Buy, Service & Discover Kia)',
    vehicles: 'Vehicles Catalog',
    media: 'Media Library (Images, Videos, PDFs, Icons & Fonts)',
    slides: 'Hero Carousel Banners',
    offers: 'Offers & News',
    showrooms: 'Showrooms & Workshops',
    bookings: 'Customer Bookings & Leads',
    settings: 'Global Site Settings & Admins',
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#05141F] relative">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Sidebar (Slide-over Drawer on Mobile, Permanently Fixed 256px on Desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 max-w-[82vw] h-screen bg-[#05141F] text-slate-300 flex flex-col justify-between shrink-0 transition-transform duration-200 ease-out lg:fixed lg:inset-y-0 lg:left-0 lg:translate-x-0 lg:max-w-none ${
          mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-5 sm:px-6 border-b border-white/10 flex items-center justify-between">
            <div className="text-white flex items-center gap-2.5">
              <KiaLogo className="h-4 w-auto" />
              <span className="text-xs font-medium text-slate-400">CMS</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 text-slate-300 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 min-h-[40px] text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#05141F] font-semibold'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`font-mono tabular-nums text-[11px] ${
                        active ? 'text-[#05141F]' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="text-white font-medium truncate">{adminUser.displayName || 'CMS Admin'}</p>
            <p className="text-slate-400 truncate text-[11px]">{adminUser.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="flex-1 inline-flex items-center justify-center gap-1.5 border border-white/20 hover:border-white text-white text-xs font-medium py-2 px-3 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Live Site
            </button>
            <button
              type="button"
              onClick={() => logoutAdmin()}
              title="Sign Out"
              className="p-2 border border-white/20 hover:border-white text-slate-300 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace (offset by fixed 256px sidebar on desktop) */}
      <div className="min-h-screen flex-1 min-w-0 flex flex-col lg:pl-64">
        {/* Top Breadcrumb Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open CMS menu"
              className="lg:hidden p-2 -ml-1 text-[#05141F] hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline text-slate-400 shrink-0">Kia Nepal CMS</span>
            <span className="hidden sm:inline text-slate-300">/</span>
            <h1 className="font-bold text-[#05141F] truncate text-sm sm:text-base">
              {sectionTitleMap[section]}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAdminData()}
              disabled={loading}
              aria-label="Refresh CMS data"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-[#37434D] border border-slate-200 hover:border-[#05141F] bg-white whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {section === 'vehicles' && (
              <button
                type="button"
                onClick={() => setVehicleEditor({ open: true, target: null })}
                className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] text-white text-xs font-semibold px-3 sm:px-4 py-2 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Vehicle</span>
                <span className="sm:hidden">Add</span>
              </button>
            )}
            {section === 'slides' && (
              <button
                type="button"
                onClick={() => setSlideModal({ open: true, target: null })}
                className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] text-white text-xs font-semibold px-3 sm:px-4 py-2 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Hero Slide</span>
                <span className="sm:hidden">Add</span>
              </button>
            )}
            {section === 'offers' && (
              <button
                type="button"
                onClick={() => setOfferModal({ open: true, target: null })}
                className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] text-white text-xs font-semibold px-3 sm:px-4 py-2 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Offer / News</span>
                <span className="sm:hidden">Add</span>
              </button>
            )}
            {section === 'showrooms' && (
              <button
                type="button"
                onClick={() => setShowroomModal({ open: true, target: null })}
                className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] text-white text-xs font-semibold px-3 sm:px-4 py-2 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Showroom</span>
                <span className="sm:hidden">Add</span>
              </button>
            )}
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`px-4 sm:px-6 py-3 text-xs font-medium flex items-center justify-between border-b ${
              toast.kind === 'ok'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-red-50 text-[#BB162B] border-red-200'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {toast.text}
            </span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="p-4 sm:p-6 lg:p-8 flex-1 space-y-6">
          {!data ? (
            <div className="bg-white border border-slate-200 p-12 text-center text-sm text-slate-500">
              Loading CMS collections...
            </div>
          ) : (
            <>
              {/* OVERVIEW SECTION */}
              {section === 'overview' && (
                <div className="space-y-6">
                  {/* Catalog Seeding Banner when CMS is empty */}
                  {data.vehicles.length === 0 && (
                    <div className="bg-[#05141F] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-bold">Initialize Official Kia Nepal Database</h2>
                        <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                          Your CMS catalog is empty. Publish the complete Kia Nepal lineup (EV9,
                          EV6, Seltos, Sonet, Sportage, Carens), hero slides, offers, and Continental
                          Trading showrooms so you can edit every item live.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={handleSeedCatalog}
                        className="inline-flex items-center gap-2 bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white text-xs font-semibold px-5 py-3 shrink-0 whitespace-nowrap"
                      >
                        <Database className="w-4 h-4" />
                        {seeding ? 'Publishing...' : 'Publish Official Catalog'}
                      </button>
                    </div>
                  )}

                  {/* KPI Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: 'Vehicles in Catalog',
                        value: data.vehicles.length,
                        sub: `${data.vehicles.filter((v) => v.isActive).length} published`,
                      },
                      {
                        label: 'Hero Carousel Slides',
                        value: data.heroSlides.length,
                        sub: `${data.heroSlides.filter((s) => s.isActive).length} active`,
                      },
                      {
                        label: 'Authorized Showrooms',
                        value: data.showrooms.length,
                        sub: `${data.offers.length} active offers & news`,
                      },
                      {
                        label: 'Customer Bookings',
                        value: data.bookings.length,
                        sub: `${data.bookings.filter((b) => b.status === 'new').length} awaiting follow-up`,
                      },
                    ].map((kpi) => (
                      <div key={kpi.label} className="bg-white border border-slate-200 p-5">
                        <p className="text-xs text-slate-500">{kpi.label}</p>
                        <p className="text-3xl font-bold font-mono tabular-nums text-[#05141F] mt-2">
                          {kpi.value}
                        </p>
                        <p className="text-xs text-[#37434D] mt-1">{kpi.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Sync Action + Recent Bookings */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-white border border-slate-200">
                      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#05141F]">Recent Customer Bookings</h2>
                        <button
                          type="button"
                          onClick={() => setSection('bookings')}
                          className="text-xs font-semibold text-[#BB162B] hover:underline"
                        >
                          Open Full Inbox
                        </button>
                      </div>
                      {data.bookings.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No customer bookings yet. Test drive, service, and sales inquiries
                          submitted from the storefront will appear here automatically.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#F5F6F8] border-b border-slate-200 text-[#37434D]">
                                <th className="py-2.5 px-4 font-semibold">Customer</th>
                                <th className="py-2.5 px-4 font-semibold">Type</th>
                                <th className="py-2.5 px-4 font-semibold">Vehicle</th>
                                <th className="py-2.5 px-4 font-semibold">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {data.bookings.slice(0, 6).map((b) => (
                                <tr
                                  key={b.id}
                                  onClick={() => setBookingModal(b)}
                                  className="hover:bg-slate-50 cursor-pointer"
                                >
                                  <td className="py-3 px-4">
                                    <p className="font-semibold text-[#05141F]">{b.fullName}</p>
                                    <p className="text-slate-500 font-mono">{b.phone}</p>
                                  </td>
                                  <td className="py-3 px-4 capitalize text-[#37434D]">
                                    {b.type.replace('_', ' ')}
                                  </td>
                                  <td className="py-3 px-4 font-medium text-[#05141F]">
                                    {b.vehicleName}
                                  </td>
                                  <td className="py-3 px-4 capitalize font-semibold text-[#05141F]">
                                    {b.status}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-4 bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
                      <div>
                        <h2 className="text-sm font-bold text-[#05141F] mb-2">
                          Catalog Synchronization
                        </h2>
                        <p className="text-xs text-[#37434D] leading-relaxed">
                          Reset or populate your CMS database with the official Kia Nepal lineup (6
                          models, 3 hero banners, 4 offers, and 6 Continental Trading showrooms).
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={handleSeedCatalog}
                        className="w-full inline-flex items-center justify-center gap-2 border border-[#05141F] hover:bg-[#05141F] hover:text-white text-[#05141F] text-xs font-semibold py-2.5 px-4 transition-colors"
                      >
                        <Database className="w-3.5 h-3.5" />
                        {seeding ? 'Syncing...' : 'Seed / Reset Official Catalog'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* FULL LIVE-SITE CONTENT EDITOR (HOMEPAGE, HERO BUTTON PLACEMENT, MENUS, PAGES, FORMS & EMAIL ROUTING) */}
              {section === 'site_content' && (
                <SiteContentEditor
                  initialContent={data.siteContent}
                  mailStatus={data.mailStatus}
                  onSave={async (nextContent) => {
                    await saveSiteContent(nextContent);
                    await refreshAdminData();
                    onDataMutated();
                    showToast('ok', 'Live storefront content saved and published.');
                  }}
                />
              )}

              {/* WORDPRESS-STYLE SUBPAGES CATALOG (BUY, SERVICE & DISCOVER KIA) */}
              {section === 'pages' && (
                <PageCatalogEditor
                  siteContent={data.siteContent}
                  vehicles={data.vehicles}
                  onSaveSiteContent={async (nextContent) => {
                    await saveSiteContent(nextContent);
                    await refreshAdminData();
                    onDataMutated();
                    showToast('ok', 'Subpage content published to the live website.');
                  }}
                  onSaveVehicle={async (payload, existingId) => {
                    await saveVehicle(payload, existingId);
                    await refreshAdminData();
                    onDataMutated();
                    showToast('ok', 'Vehicle brochure PDF saved.');
                  }}
                />
              )}

              {/* MEDIA LIBRARY MANAGER */}
              {section === 'media' && <MediaLibraryManager mode="full" />}

              {/* VEHICLES CMS SECTION */}
              {section === 'vehicles' && (
                <div className="bg-white border border-slate-200">
                  <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative max-w-xs w-full">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={vehicleQuery}
                        onChange={(e) => setVehicleQuery(e.target.value)}
                        placeholder="Filter vehicles..."
                        className="w-full h-9 pl-9 pr-3 text-xs border border-slate-300 focus:border-[#05141F] focus:outline-none"
                      />
                    </div>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {filteredVehicles.length} listings
                    </span>
                  </div>

                  {filteredVehicles.length === 0 ? (
                    <div className="p-12 text-center space-y-4">
                      <p className="text-sm text-[#37434D]">No vehicles stored in CMS yet.</p>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleSeedCatalog}
                          className="bg-[#05141F] text-white text-xs font-semibold px-4 py-2.5"
                        >
                          Seed Official 6 Models
                        </button>
                        <button
                          type="button"
                          onClick={() => setVehicleEditor({ open: true, target: null })}
                          className="border border-slate-300 text-[#05141F] text-xs font-semibold px-4 py-2.5"
                        >
                          Create Custom Model
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F5F6F8] border-b border-slate-200 text-[#37434D]">
                            <th className="py-3 px-4 font-semibold">Vehicle</th>
                            <th className="py-3 px-4 font-semibold">Category / Fuel</th>
                            <th className="py-3 px-4 font-semibold text-right">Starting Price</th>
                            <th className="py-3 px-4 font-semibold text-right">Variants</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredVehicles.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-50">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-16 h-11 bg-[#05141F] overflow-hidden shrink-0">
                                    <VehicleImage src={v.imageUrl} alt={v.name} />
                                  </div>
                                  <div>
                                    <p className="font-bold text-[#05141F]">{v.name}</p>
                                    <p className="text-slate-500 font-mono text-[11px]">/{v.slug}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-[#37434D]">
                                {v.category} · {v.fuelType}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#05141F]">
                                {formatNpr(v.startingPriceNpr)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-[#37434D]">
                                {v.variants.length}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`font-semibold ${
                                    v.isActive ? 'text-emerald-700' : 'text-slate-400'
                                  }`}
                                >
                                  {v.isActive ? 'Published' : 'Hidden'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setVehicleEditor({ open: true, target: v })}
                                    className="p-1.5 text-slate-600 hover:text-[#05141F] border border-slate-200"
                                    title="Edit vehicle"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deleteVehicle(v.id);
                                      await refreshAdminData();
                                      onDataMutated();
                                      showToast('ok', `${v.name} deleted.`);
                                    }}
                                    className="p-1.5 text-slate-500 hover:text-[#BB162B] border border-slate-200"
                                    title="Delete vehicle"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* HERO SLIDES CMS SECTION */}
              {section === 'slides' && (
                <div className="bg-white border border-slate-200">
                  {data.heroSlides.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-500">
                      No hero slides in CMS yet. Click &ldquo;Add Hero Slide&rdquo; or seed the
                      official catalog from Overview.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {data.heroSlides.map((slide) => (
                        <div
                          key={slide.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-28 aspect-[16/9] bg-[#05141F] overflow-hidden shrink-0">
                              <VehicleImage src={slide.imageUrl} alt={slide.title} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono">Order #{slide.sortOrder}</span>
                                <span>·</span>
                                <span
                                  className={
                                    slide.isActive
                                      ? 'text-emerald-700 font-semibold'
                                      : 'text-slate-400'
                                  }
                                >
                                  {slide.isActive ? 'Active' : 'Draft'}
                                </span>
                                <span>·</span>
                                <span>Target: /{slide.targetVehicleSlug}</span>
                              </div>
                              <p className="text-sm font-bold text-[#05141F] truncate mt-0.5">
                                {slide.title}
                              </p>
                              <p className="text-xs text-[#37434D] truncate">{slide.subtitle}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setSlideModal({ open: true, target: slide })}
                              className="px-3 py-1.5 text-xs font-medium border border-slate-200 hover:border-[#05141F]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteHeroSlide(slide.id);
                                await refreshAdminData();
                                onDataMutated();
                                showToast('ok', 'Hero slide deleted.');
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-[#BB162B] border border-slate-200 hover:border-[#BB162B]"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* OFFERS & NEWS CMS SECTION */}
              {section === 'offers' && (
                <div className="bg-white border border-slate-200 overflow-x-auto">
                  {data.offers.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-500">
                      No offers or news items yet. Click &ldquo;Add Offer / News&rdquo; to publish one.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F5F6F8] border-b border-slate-200 text-[#37434D]">
                          <th className="py-3 px-4 font-semibold">Title</th>
                          <th className="py-3 px-4 font-semibold">Category</th>
                          <th className="py-3 px-4 font-semibold">Highlight</th>
                          <th className="py-3 px-4 font-semibold">Validity</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {data.offers.map((offer) => (
                          <tr key={offer.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-semibold text-[#05141F]">{offer.title}</td>
                            <td className="py-3 px-4 text-[#37434D]">{offer.category}</td>
                            <td className="py-3 px-4 font-mono text-[#05141F]">
                              {offer.highlightMetric}
                            </td>
                            <td className="py-3 px-4 text-[#37434D]">{offer.validUntil}</td>
                            <td className="py-3 px-4">
                              <span
                                className={
                                  offer.isActive
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-slate-400'
                                }
                              >
                                {offer.isActive ? 'Published' : 'Hidden'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              <button
                                type="button"
                                onClick={() => setOfferModal({ open: true, target: offer })}
                                className="text-xs font-medium text-[#05141F] hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteOffer(offer.id);
                                  await refreshAdminData();
                                  onDataMutated();
                                  showToast('ok', 'Offer removed.');
                                }}
                                className="text-xs font-medium text-[#BB162B] hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* SHOWROOMS CMS SECTION */}
              {section === 'showrooms' && (
                <div className="bg-white border border-slate-200 overflow-x-auto">
                  {data.showrooms.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-500">
                      No showrooms added yet. Click &ldquo;Add Showroom&rdquo; or seed the official
                      network from Overview.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F5F6F8] border-b border-slate-200 text-[#37434D]">
                          <th className="py-3 px-4 font-semibold">Facility Name</th>
                          <th className="py-3 px-4 font-semibold">Type</th>
                          <th className="py-3 px-4 font-semibold">City / Province</th>
                          <th className="py-3 px-4 font-semibold">Phone</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {data.showrooms.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#05141F]">{s.name}</p>
                              <p className="text-slate-500">{s.address}</p>
                            </td>
                            <td className="py-3 px-4 text-[#37434D]">{s.facilityType}</td>
                            <td className="py-3 px-4 text-[#37434D]">
                              {s.city}, {s.province}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums">{s.phone}</td>
                            <td className="py-3 px-4">
                              <span
                                className={
                                  s.isActive ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                                }
                              >
                                {s.isActive ? 'Active' : 'Hidden'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              <button
                                type="button"
                                onClick={() => setShowroomModal({ open: true, target: s })}
                                className="text-xs font-medium text-[#05141F] hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteShowroom(s.id);
                                  await refreshAdminData();
                                  onDataMutated();
                                  showToast('ok', 'Showroom deleted.');
                                }}
                                className="text-xs font-medium text-[#BB162B] hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* BOOKINGS & LEADS INBOX */}
              {section === 'bookings' && (
                <div className="bg-white border border-slate-200">
                  <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={bookingTypeFilter}
                        onChange={(e) => setBookingTypeFilter(e.target.value as 'all' | BookingType)}
                        className="h-9 px-3 text-xs border border-slate-300 bg-white"
                      >
                        <option value="all">All Types</option>
                        <option value="test_drive">Test Drives</option>
                        <option value="service">Service Appointments</option>
                        <option value="inquiry">Sales &amp; Service Inquiries</option>
                        <option value="valuation">Vehicle Assessments</option>
                        <option value="custom_form">Custom Forms</option>
                      </select>
                      <select
                        value={bookingStatusFilter}
                        onChange={(e) =>
                          setBookingStatusFilter(e.target.value as 'all' | BookingStatus)
                        }
                        className="h-9 px-3 text-xs border border-slate-300 bg-white"
                      >
                        <option value="all">All Statuses</option>
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {filteredBookings.length} records
                    </span>
                  </div>

                  {filteredBookings.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-500">
                      No customer bookings match the selected filters.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F5F6F8] border-b border-slate-200 text-[#37434D]">
                            <th className="py-3 px-4 font-semibold">Customer</th>
                            <th className="py-3 px-4 font-semibold">Request</th>
                            <th className="py-3 px-4 font-semibold">Showroom &amp; Date</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredBookings.map((b) => (
                            <tr key={b.id} className="hover:bg-slate-50">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#05141F]">{b.fullName}</p>
                                <p className="text-slate-500 font-mono">{b.phone}</p>
                                <p className="text-slate-500">{b.email}</p>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#05141F] capitalize">
                                  {b.formTitle || b.type.replace('_', ' ')} — {b.vehicleName}
                                </p>
                                {b.variantName && <p className="text-slate-500">{b.variantName}</p>}
                                {b.serviceType && (
                                  <p className="text-slate-500">
                                    {b.serviceType}{' '}
                                    {b.registrationNumber ? `(${b.registrationNumber})` : ''}
                                  </p>
                                )}
                                {b.routedToEmail && (
                                  <p className="text-[11px] font-mono text-slate-400">
                                    Email: {b.routedToEmail} ({b.emailStatus || 'recorded'})
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <p className="text-[#05141F]">{b.showroomName}</p>
                                <p className="text-slate-500 font-mono">{b.preferredDate || 'TBD'}</p>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`font-semibold capitalize ${
                                    b.status === 'new'
                                      ? 'text-[#BB162B]'
                                      : b.status === 'completed' || b.status === 'scheduled'
                                        ? 'text-emerald-700'
                                        : 'text-slate-600'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right space-x-2">
                                <button
                                  type="button"
                                  onClick={() => setBookingModal(b)}
                                  className="text-xs font-semibold text-[#05141F] hover:underline"
                                >
                                  Manage
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await adminDeleteBooking(b.id);
                                    await refreshAdminData();
                                    showToast('ok', 'Booking record deleted.');
                                  }}
                                  className="text-xs font-medium text-[#BB162B] hover:underline"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* GLOBAL SITE SETTINGS & ADMINS */}
              {section === 'settings' && settingsForm && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSavingSettings(true);
                      try {
                        await saveSiteSettings(settingsForm);
                        await refreshAdminData();
                        onDataMutated();
                        showToast('ok', 'Global site settings updated.');
                      } catch (err) {
                        showToast('err', err instanceof Error ? err.message : 'Save failed.');
                      } finally {
                        setSavingSettings(false);
                      }
                    }}
                    className="lg:col-span-7 bg-white border border-slate-200 p-6 space-y-4"
                  >
                    <h2 className="text-sm font-bold text-[#05141F] pb-3 border-b border-slate-200">
                      Storefront Identity &amp; Contact Settings
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#37434D] mb-1">
                          Brand Name
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={settingsForm.brandName}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, brandName: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#37434D] mb-1">
                          Brand Tagline
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={settingsForm.tagline}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, tagline: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm border border-slate-300"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#37434D] mb-1">
                        Authorized Distributor Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={settingsForm.distributorName}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, distributorName: e.target.value })
                        }
                        className="w-full h-10 px-3 text-sm border border-slate-300"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#37434D] mb-1">
                          Official Hotline
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={settingsForm.hotline}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, hotline: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm font-mono border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#37434D] mb-1">
                          Support Email
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={100}
                          value={settingsForm.supportEmail}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, supportEmail: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm border border-slate-300"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#37434D] mb-1">
                          NTC Toll-Free Number
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={settingsForm.ntcTollFree || '1810-5000-123'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, ntcTollFree: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm font-mono border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#37434D] mb-1">
                          Ncell Toll-Free Number
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={settingsForm.ncellTollFree || '980-1571-037'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, ncellTollFree: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm font-mono border border-slate-300"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#37434D] mb-1">
                        Headquarters Address
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={settingsForm.headquarters}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, headquarters: e.target.value })
                        }
                        className="w-full h-10 px-3 text-sm border border-slate-300"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#37434D] mb-1">
                        EV Warranty Highlight Text
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={settingsForm.evWarrantyHighlight}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, evWarrantyHighlight: e.target.value })
                        }
                        className="w-full h-10 px-3 text-sm border border-slate-300"
                      />
                    </div>

                    <div className="pt-2 space-y-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#05141F] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsForm.announcementEnabled}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              announcementEnabled: e.target.checked,
                            })
                          }
                          className="accent-[#05141F]"
                        />
                        Show Top Announcement Strip on Storefront
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={settingsForm.announcementText}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                        }
                        placeholder="Announcement message..."
                        className="w-full h-10 px-3 text-sm border border-slate-300"
                      />
                    </div>

                    {/* ============================================================= */}
                    {/* FAVICON & SEO METADATA STUDIO                                 */}
                    {/* ============================================================= */}
                    <div className="pt-5 mt-4 border-t border-slate-200 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-[#BB162B]" />
                          <div>
                            <h3 className="text-sm font-bold text-[#05141F]">
                              Favicon &amp; SEO Metadata
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              Controls your browser tab icon, Google search snippets, OpenGraph /
                              WhatsApp / Facebook share cards, canonical URL, and Schema.org
                              structured data.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Favicon Upload + Live Browser Tab Preview */}
                      <div className="border border-slate-200 bg-[#F9FAFB] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#05141F]">
                            Website Favicon (.ico, .png, .svg, .webp)
                          </span>
                          {/* Simulated Browser Tab Preview */}
                          <div className="inline-flex items-center gap-2 bg-white border border-slate-300 px-3 py-1.5 shadow-xs max-w-[260px]">
                            {resolvedFaviconPreview ? (
                              <img
                                src={resolvedFaviconPreview}
                                alt="Favicon preview"
                                className="w-4 h-4 object-contain shrink-0"
                              />
                            ) : (
                              <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="text-[11px] font-medium text-[#05141F] truncate">
                              {settingsForm.seoTitle ||
                                `${settingsForm.brandName} — ${settingsForm.tagline}`}
                            </span>
                          </div>
                        </div>
                        <CmsMediaField
                          compact
                          kind="icon"
                          label="Upload Favicon or Pick from Media Library (Recommended: 64×64 or 512×512 PNG / SVG / ICO)"
                          value={settingsForm.faviconUrl || ''}
                          onChange={(val) =>
                            setSettingsForm({ ...settingsForm, faviconUrl: val })
                          }
                          placeholder="Upload .ico / .png / .svg or paste icon URL"
                        />
                      </div>

                      {/* SEO Title & Description with Character Length Guides */}
                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-medium text-[#37434D]">
                              SEO Meta Title (&lt;title&gt; &amp; og:title)
                            </label>
                            <span
                              className={`text-[11px] font-mono ${
                                (settingsForm.seoTitle || '').length > 65
                                  ? 'text-amber-600 font-semibold'
                                  : 'text-slate-500'
                              }`}
                            >
                              {(settingsForm.seoTitle || '').length} / 60 chars recommended
                            </span>
                          </div>
                          <input
                            type="text"
                            maxLength={120}
                            value={settingsForm.seoTitle || ''}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, seoTitle: e.target.value })
                            }
                            placeholder={`${settingsForm.brandName} — ${settingsForm.tagline}`}
                            className="w-full h-10 px-3 text-sm border border-slate-300"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-medium text-[#37434D]">
                              SEO Meta Description (Google snippet &amp; og:description)
                            </label>
                            <span
                              className={`text-[11px] font-mono ${
                                (settingsForm.seoDescription || '').length > 165
                                  ? 'text-amber-600 font-semibold'
                                  : 'text-slate-500'
                              }`}
                            >
                              {(settingsForm.seoDescription || '').length} / 160 chars recommended
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            maxLength={320}
                            value={settingsForm.seoDescription || ''}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, seoDescription: e.target.value })
                            }
                            placeholder="Summarize your storefront, vehicles, and services in 1–2 compelling sentences..."
                            className="w-full p-3 text-sm border border-slate-300"
                          />
                        </div>

                        {/* Live Google Search Snippet Preview */}
                        <div className="border border-slate-200 bg-white p-4 space-y-1">
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                              {resolvedFaviconPreview ? (
                                <img
                                  src={resolvedFaviconPreview}
                                  alt=""
                                  className="w-3.5 h-3.5 object-contain"
                                />
                              ) : (
                                <Globe className="w-3 h-3 text-slate-400" />
                              )}
                            </span>
                            <span className="font-medium text-[#05141F]">
                              {settingsForm.brandName || 'Kia Nepal'}
                            </span>
                            <span className="truncate font-mono text-[10px] text-slate-400">
                              {settingsForm.canonicalUrl ||
                                (typeof window !== 'undefined'
                                  ? window.location.origin
                                  : 'https://yourdomain.com')}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#1a0dab] leading-snug">
                            {settingsForm.seoTitle ||
                              `${settingsForm.brandName} — ${settingsForm.tagline}`}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {settingsForm.seoDescription ||
                              `Explore ${settingsForm.brandName}'s official vehicle lineup, EMI calculator, authorized showrooms, and online test drive booking.`}
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#37434D] mb-1">
                            SEO Keywords (comma-separated)
                          </label>
                          <input
                            type="text"
                            maxLength={400}
                            value={settingsForm.seoKeywords || ''}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, seoKeywords: e.target.value })
                            }
                            placeholder="Kia Nepal, Kia EV Nepal, Kia Seltos, Showroom Kathmandu..."
                            className="w-full h-10 px-3 text-sm border border-slate-300"
                          />
                        </div>

                        {/* Social Share Image (OpenGraph / Twitter Card) */}
                        <div className="border border-slate-200 bg-[#F9FAFB] p-4">
                          <CmsMediaField
                            compact
                            kind="hero"
                            label="Social Share Card Image — OpenGraph & Twitter (Recommended: 1200×630 JPG/PNG)"
                            value={settingsForm.ogImageUrl || ''}
                            onChange={(val) =>
                              setSettingsForm({ ...settingsForm, ogImageUrl: val })
                            }
                            placeholder="Upload social preview banner or pick from Media Library"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-[#37434D] mb-1">
                              Canonical Domain URL (Optional)
                            </label>
                            <input
                              type="url"
                              maxLength={300}
                              value={settingsForm.canonicalUrl || ''}
                              onChange={(e) =>
                                setSettingsForm({ ...settingsForm, canonicalUrl: e.target.value })
                              }
                              placeholder="https://www.kia.com.np"
                              className="w-full h-10 px-3 text-sm font-mono border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#37434D] mb-1">
                              Search Engine Indexing (Robots)
                            </label>
                            <select
                              value={settingsForm.robotsDirective || 'index, follow'}
                              onChange={(e) =>
                                setSettingsForm({
                                  ...settingsForm,
                                  robotsDirective: e.target.value,
                                })
                              }
                              className="w-full h-10 px-3 text-sm border border-slate-300 bg-white"
                            >
                              <option value="index, follow">Index &amp; Follow (Recommended)</option>
                              <option value="noindex, nofollow">
                                No Index, No Follow (Hide from Search)
                              </option>
                              <option value="index, nofollow">Index, No Follow Links</option>
                              <option value="noindex, follow">No Index, Follow Links</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-[#37434D] mb-1">
                              Browser Theme Color
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={settingsForm.themeColor || '#05141F'}
                                onChange={(e) =>
                                  setSettingsForm({ ...settingsForm, themeColor: e.target.value })
                                }
                                className="h-10 w-12 border border-slate-300 p-1 cursor-pointer bg-white"
                              />
                              <input
                                type="text"
                                maxLength={20}
                                value={settingsForm.themeColor || '#05141F'}
                                onChange={(e) =>
                                  setSettingsForm({ ...settingsForm, themeColor: e.target.value })
                                }
                                className="flex-1 min-w-0 h-10 px-2.5 text-xs font-mono border border-slate-300"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#37434D] mb-1">
                              Twitter / X Handle (Optional)
                            </label>
                            <input
                              type="text"
                              maxLength={60}
                              value={settingsForm.twitterHandle || ''}
                              onChange={(e) =>
                                setSettingsForm({ ...settingsForm, twitterHandle: e.target.value })
                              }
                              placeholder="@KiaNepal"
                              className="w-full h-10 px-3 text-sm font-mono border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#37434D] mb-1">
                              Google Site Verification Code
                            </label>
                            <input
                              type="text"
                              maxLength={160}
                              value={settingsForm.googleSiteVerification || ''}
                              onChange={(e) =>
                                setSettingsForm({
                                  ...settingsForm,
                                  googleSiteVerification: e.target.value,
                                })
                              }
                              placeholder="Search Console token"
                              className="w-full h-10 px-3 text-xs font-mono border border-slate-300"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={savingSettings}
                        className="bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-semibold px-6 py-2.5 transition-colors"
                      >
                        {savingSettings ? 'Saving...' : 'Save Site Settings'}
                      </button>
                    </div>
                  </form>

                  {/* Standalone Admin Accounts & Password Management */}
                  <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white border border-slate-200 p-6 space-y-5">
                      <div className="pb-3 border-b border-slate-200 flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#05141F]" />
                        <h2 className="text-sm font-bold text-[#05141F]">Authorized CMS Admins</h2>
                      </div>

                      {data.envAdminConfigured && data.envAdminEmail && (
                        <div className="text-xs bg-[#F5F6F8] p-3.5 border border-slate-200">
                          <p className="font-semibold text-[#05141F]">
                            Environment Super Admin (.env)
                          </p>
                          <p className="font-mono text-slate-600 mt-0.5">{data.envAdminEmail}</p>
                        </div>
                      )}

                      {data.admins.length > 0 && (
                        <div className="divide-y divide-slate-200 border border-slate-200 text-xs">
                          {data.admins.map((adm) => (
                            <div key={adm.id} className="p-3 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-semibold text-[#05141F] truncate">
                                  {adm.displayName}{' '}
                                  <span className="font-normal text-slate-500">({adm.role})</span>
                                </p>
                                <p className="text-slate-500 truncate">{adm.email}</p>
                              </div>
                              {adminUser.role === 'super_admin' && adm.id !== adminUser.id && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await removeAdminUser(adm.id);
                                      await refreshAdminData();
                                      showToast('ok', 'Admin account removed.');
                                    } catch (err) {
                                      showToast(
                                        'err',
                                        err instanceof Error ? err.message : 'Unable to remove admin.',
                                      );
                                    }
                                  }}
                                  className="text-[#BB162B] hover:underline shrink-0"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {adminUser.role === 'super_admin' && (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            try {
                              await addAdminUser(newAdminForm);
                              setNewAdminForm({
                                email: '',
                                displayName: '',
                                password: '',
                                role: 'cms_editor',
                              });
                              await refreshAdminData();
                              showToast('ok', 'CMS admin account created.');
                            } catch (err) {
                              showToast(
                                'err',
                                err instanceof Error ? err.message : 'Failed to create admin.',
                              );
                            }
                          }}
                          className="space-y-3 pt-2 border-t border-slate-200"
                        >
                          <p className="text-xs font-semibold text-[#05141F]">
                            Create New CMS Admin Login
                          </p>
                          <input
                            type="email"
                            required
                            placeholder="Admin Email Address"
                            value={newAdminForm.email}
                            onChange={(e) =>
                              setNewAdminForm({ ...newAdminForm, email: e.target.value })
                            }
                            className="w-full h-9 px-3 text-xs border border-slate-300"
                          />
                          <input
                            type="password"
                            required
                            minLength={8}
                            placeholder="Temporary Password (min 8 chars)"
                            value={newAdminForm.password}
                            onChange={(e) =>
                              setNewAdminForm({ ...newAdminForm, password: e.target.value })
                            }
                            className="w-full h-9 px-3 text-xs border border-slate-300"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              required
                              placeholder="Full Name"
                              value={newAdminForm.displayName}
                              onChange={(e) =>
                                setNewAdminForm({ ...newAdminForm, displayName: e.target.value })
                              }
                              className="h-9 px-3 text-xs border border-slate-300"
                            />
                            <select
                              value={newAdminForm.role}
                              onChange={(e) =>
                                setNewAdminForm({
                                  ...newAdminForm,
                                  role: e.target.value as AdminRole,
                                })
                              }
                              className="h-9 px-3 text-xs border border-slate-300 bg-white"
                            >
                              <option value="cms_editor">CMS Editor</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          </div>
                          <button
                            type="submit"
                            className="w-full bg-[#05141F] hover:bg-[#1a2b38] text-white text-xs font-semibold py-2.5"
                          >
                            Add Admin Account
                          </button>
                        </form>
                      )}
                    </div>

                    {/* Change Own Password */}
                    {adminUser.source === 'db' && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (passwordForm.newPassword.length < 8) {
                            showToast('err', 'New password must be at least 8 characters.');
                            return;
                          }
                          if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
                            showToast('err', 'New passwords do not match.');
                            return;
                          }
                          setSavingPassword(true);
                          try {
                            await changeOwnPassword(
                              passwordForm.currentPassword,
                              passwordForm.newPassword,
                            );
                            setPasswordForm({
                              currentPassword: '',
                              newPassword: '',
                              confirmNewPassword: '',
                            });
                            showToast('ok', 'Your admin password has been updated.');
                          } catch (err) {
                            showToast(
                              'err',
                              err instanceof Error ? err.message : 'Unable to change password.',
                            );
                          } finally {
                            setSavingPassword(false);
                          }
                        }}
                        className="bg-white border border-slate-200 p-6 space-y-3"
                      >
                        <div className="pb-3 border-b border-slate-200 flex items-center gap-2">
                          <KeyRound className="w-4 h-4 text-[#05141F]" />
                          <h2 className="text-sm font-bold text-[#05141F]">Change My Password</h2>
                        </div>
                        <input
                          type="password"
                          required
                          placeholder="Current Password"
                          value={passwordForm.currentPassword}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                          }
                          className="w-full h-9 px-3 text-xs border border-slate-300"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          placeholder="New Password (min 8 chars)"
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                          }
                          className="w-full h-9 px-3 text-xs border border-slate-300"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          placeholder="Confirm New Password"
                          value={passwordForm.confirmNewPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              confirmNewPassword: e.target.value,
                            })
                          }
                          className="w-full h-9 px-3 text-xs border border-slate-300"
                        />
                        <button
                          type="submit"
                          disabled={savingPassword}
                          className="w-full border border-[#05141F] hover:bg-[#05141F] hover:text-white text-[#05141F] text-xs font-semibold py-2.5 transition-colors disabled:opacity-60"
                        >
                          {savingPassword ? 'Updating...' : 'Update Password'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Vehicle Editor Modal */}
      <VehicleEditorModal
        isOpen={vehicleEditor.open}
        initialVehicle={vehicleEditor.target}
        onClose={() => setVehicleEditor({ open: false, target: null })}
        onSave={async (payload, existingId) => {
          await saveVehicle(payload, existingId);
          await refreshAdminData();
          onDataMutated();
          showToast('ok', existingId ? 'Vehicle updated.' : 'New vehicle published.');
        }}
      />

      {/* Hero Slide Modal */}
      {slideModal.open && (
        <SlideEditorDialog
          initial={slideModal.target}
          vehicles={data?.vehicles || []}
          onClose={() => setSlideModal({ open: false, target: null })}
          onSave={async (payload, existingId) => {
            await saveHeroSlide(payload, existingId);
            await refreshAdminData();
            onDataMutated();
            showToast('ok', 'Hero slide saved.');
          }}
        />
      )}

      {/* Offer Editor Modal */}
      {offerModal.open && (
        <OfferEditorDialog
          initial={offerModal.target}
          onClose={() => setOfferModal({ open: false, target: null })}
          onSave={async (payload, existingId) => {
            await saveOffer(payload, existingId);
            await refreshAdminData();
            onDataMutated();
            showToast('ok', 'Offer / news item saved.');
          }}
        />
      )}

      {/* Showroom Editor Modal */}
      {showroomModal.open && (
        <ShowroomEditorDialog
          initial={showroomModal.target}
          onClose={() => setShowroomModal({ open: false, target: null })}
          onSave={async (payload, existingId) => {
            await saveShowroom(payload, existingId);
            await refreshAdminData();
            onDataMutated();
            showToast('ok', 'Showroom saved.');
          }}
        />
      )}

      {/* Booking Management Modal */}
      {bookingModal && (
        <BookingManageDialog
          booking={bookingModal}
          onClose={() => setBookingModal(null)}
          onSave={async (updates) => {
            await adminUpdateBooking(bookingModal.id, updates);
            await refreshAdminData();
            setBookingModal(null);
            showToast('ok', 'Booking status updated.');
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// Focused Sub-Dialogs for Hero Slides, Offers, Showrooms, and Bookings
// ============================================================================

function SlideEditorDialog({
  initial,
  vehicles,
  onClose,
  onSave,
}: {
  initial: HeroSlide | null;
  vehicles: Vehicle[];
  onClose: () => void;
  onSave: (
    payload: Omit<HeroSlide, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}) {
  const [eyebrow, setEyebrow] = useState(initial?.eyebrow || 'Kia Nepal Flagship');
  const [title, setTitle] = useState(initial?.title || '');
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '');
  const [ctaLabel, setCtaLabel] = useState(initial?.ctaLabel || 'Explore Model');
  const [targetVehicleSlug, setTargetVehicleSlug] = useState(
    initial?.targetVehicleSlug || vehicles[0]?.slug || 'kia-ev9',
  );
  const [imageUrl, setImageUrl] = useState<string>(initial?.imageUrl || STUDIO_IMAGE_ASSETS[0].url);
  const [sortOrder, setSortOrder] = useState(initial?.sortOrder ?? 1);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#05141F]/60 flex items-center justify-center p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave(
              {
                eyebrow,
                title,
                subtitle,
                ctaLabel,
                targetVehicleSlug,
                imageUrl,
                sortOrder,
                isActive,
              },
              initial?.id,
            );
            onClose();
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white max-w-xl w-full border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-base font-bold text-[#05141F]">
            {initial ? 'Edit Hero Slide' : 'Add Hero Slide'}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Eyebrow Label *</label>
          <input
            type="text"
            required
            maxLength={60}
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Headline *</label>
          <input
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Subtitle *</label>
          <textarea
            rows={2}
            required
            maxLength={240}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full p-2.5 text-xs border border-slate-300"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">CTA Label *</label>
            <input
              type="text"
              required
              maxLength={40}
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">
              Target Vehicle Slug *
            </label>
            <input
              type="text"
              required
              maxLength={64}
              value={targetVehicleSlug}
              onChange={(e) => setTargetVehicleSlug(e.target.value)}
              className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">
            Banner Studio Image
          </label>
          <select
            value={STUDIO_IMAGE_ASSETS.some((a) => a.url === imageUrl) ? imageUrl : ''}
            onChange={(e) => {
              if (e.target.value) setImageUrl(e.target.value);
            }}
            className="w-full h-9 px-3 text-xs border border-slate-300 bg-white mb-2"
          >
            <option value="">Custom Path / URL</option>
            {STUDIO_IMAGE_ASSETS.map((a) => (
              <option key={a.url} value={a.url}>
                {a.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            maxLength={500}
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
          />
        </div>
        <div className="flex items-center justify-between pt-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#05141F]"
            />
            Active on Homepage
          </label>
          <label className="inline-flex items-center gap-2 text-xs">
            Order:
            <input
              type="number"
              min={0}
              max={100}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-16 h-8 px-2 font-mono border border-slate-300"
            />
          </label>
        </div>
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#05141F] text-white text-xs font-semibold px-5 py-2.5"
          >
            {saving ? 'Saving...' : 'Save Slide'}
          </button>
        </div>
      </form>
    </div>
  );
}

function OfferEditorDialog({
  initial,
  onClose,
  onSave,
}: {
  initial: Offer | null;
  onClose: () => void;
  onSave: (
    payload: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title || '');
  const [category, setCategory] = useState<OfferCategory>(initial?.category || 'PRESS');
  const [highlightMetric, setHighlightMetric] = useState(initial?.highlightMetric || '');
  const [validUntil, setValidUntil] = useState(initial?.validUntil || 'Dec 18, 2026');
  const [summary, setSummary] = useState(initial?.summary || '');
  const [details, setDetails] = useState(initial?.details || '');
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl || '');
  const [sortOrder, setSortOrder] = useState(initial?.sortOrder ?? 1);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#05141F]/60 flex items-center justify-center p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave(
              {
                title,
                category,
                summary,
                details,
                highlightMetric,
                validUntil,
                imageUrl: imageUrl.trim() || undefined,
                isActive,
                sortOrder,
              },
              initial?.id,
            );
            onClose();
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white max-w-xl w-full border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-base font-bold text-[#05141F]">
            {initial ? 'Edit News & PR Item' : 'Add News & PR Item'}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Title *</label>
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as OfferCategory)}
              className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
            >
              <option value="PRESS">PRESS</option>
              <option value="EVENTS">EVENTS</option>
              <option value="OFFERS">OFFERS</option>
              <option value="RECALLS">RECALLS</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Validity *</label>
            <input
              type="text"
              required
              maxLength={40}
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-slate-300"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">
            Key Highlight Metric *
          </label>
          <input
            type="text"
            required
            maxLength={60}
            value={highlightMetric}
            onChange={(e) => setHighlightMetric(e.target.value)}
            placeholder="e.g., From 8.49% p.a. · Free Home Charger"
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Short Summary *</label>
          <textarea
            rows={2}
            required
            maxLength={300}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full p-2.5 text-xs border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Full Details *</label>
          <textarea
            rows={4}
            required
            maxLength={1500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full p-2.5 text-xs border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">
            Article Cover Image (Optional)
          </label>
          <select
            value={STUDIO_IMAGE_ASSETS.some((a) => a.url === imageUrl) ? imageUrl : ''}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300 bg-white mb-2"
          >
            <option value="">Default Category Image / Custom URL</option>
            {STUDIO_IMAGE_ASSETS.map((a) => (
              <option key={a.url} value={a.url}>
                {a.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            maxLength={500}
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Optional image URL or asset path"
            className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
          />
        </div>
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#05141F]"
            />
            Published
          </label>
          <label className="inline-flex items-center gap-2 text-xs">
            Order:
            <input
              type="number"
              min={0}
              max={100}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-16 h-8 px-2 font-mono border border-slate-300"
            />
          </label>
        </div>
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#05141F] text-white text-xs font-semibold px-5 py-2.5"
          >
            {saving ? 'Saving...' : 'Save Item'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ShowroomEditorDialog({
  initial,
  onClose,
  onSave,
}: {
  initial: Showroom | null;
  onClose: () => void;
  onSave: (
    payload: Omit<Showroom, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [city, setCity] = useState(initial?.city || '');
  const [province, setProvince] = useState(initial?.province || 'Bagmati Province');
  const [facilityType, setFacilityType] = useState<FacilityType>(
    initial?.facilityType || 'Showroom',
  );
  const [address, setAddress] = useState(initial?.address || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [email, setEmail] = useState(initial?.email || 'service@continental.com.np');
  const [hours, setHours] = useState(initial?.hours || 'Sun – Fri: 9:30 AM – 6:00 PM');
  const [contactPerson, setContactPerson] = useState(initial?.contactPerson || '');
  const [lat, setLat] = useState(initial?.lat ?? 27.7172);
  const [lng, setLng] = useState(initial?.lng ?? 85.324);
  const [sortOrder, setSortOrder] = useState(initial?.sortOrder ?? 1);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#05141F]/60 flex items-center justify-center p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave(
              {
                name,
                city,
                province,
                facilityType,
                address,
                phone,
                email,
                hours,
                contactPerson,
                lat,
                lng,
                isActive,
                sortOrder,
              },
              initial?.id,
            );
            onClose();
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white max-w-xl w-full border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-base font-bold text-[#05141F]">
            {initial ? 'Edit Dealer / Service Center' : 'Add Dealer / Service Center'}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Facility Name *</label>
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Town / Location *</label>
            <input
              type="text"
              required
              maxLength={60}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Province *</label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
            >
              {NEPAL_PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Facility Type</label>
            <select
              value={facilityType}
              onChange={(e) => setFacilityType(e.target.value as FacilityType)}
              className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
            >
              <option value="Showroom">Showroom (Dealer)</option>
              <option value="Service Center">Service Center</option>
              <option value="Showroom & Service">Showroom &amp; Service</option>
              <option value="EV Charging Hub">EV Charging Hub</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Full Address *</label>
          <input
            type="text"
            required
            maxLength={200}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Phone *</label>
            <input
              type="text"
              required
              maxLength={50}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Email *</label>
            <input
              type="email"
              required
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-slate-300"
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Contact Person</label>
            <input
              type="text"
              maxLength={80}
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="e.g., Sandeep Regmi"
              className="w-full h-9 px-3 text-xs border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Latitude</label>
            <input
              type="number"
              step="0.0001"
              min={25}
              max={31.5}
              value={lat}
              onChange={(e) => setLat(Number(e.target.value))}
              className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Longitude</label>
            <input
              type="number"
              step="0.0001"
              min={79}
              max={89.5}
              value={lng}
              onChange={(e) => setLng(Number(e.target.value))}
              className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">Operating Hours *</label>
          <input
            type="text"
            required
            maxLength={100}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#05141F]"
            />
            Active on Locator
          </label>
          <label className="inline-flex items-center gap-2 text-xs">
            Order:
            <input
              type="number"
              min={0}
              max={100}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-16 h-8 px-2 font-mono border border-slate-300"
            />
          </label>
        </div>
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#05141F] text-white text-xs font-semibold px-5 py-2.5"
          >
            {saving ? 'Saving...' : 'Save Showroom'}
          </button>
        </div>
      </form>
    </div>
  );
}

function BookingManageDialog({
  booking,
  onClose,
  onSave,
}: {
  booking: Booking;
  onClose: () => void;
  onSave: (updates: {
    status: BookingStatus;
    adminNotes: string;
    preferredDate: string;
    showroomName: string;
  }) => Promise<void>;
}) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [preferredDate, setPreferredDate] = useState(booking.preferredDate);
  const [showroomName, setShowroomName] = useState(booking.showroomName);
  const [adminNotes, setAdminNotes] = useState(booking.adminNotes);
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#05141F]/60 flex items-center justify-center p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave({ status, adminNotes, preferredDate, showroomName });
          } finally {
            setSaving(false);
          }
        }}
        className="bg-white max-w-lg w-full border border-slate-200 p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold text-[#05141F] capitalize">
              {booking.type.replace('_', ' ')} Request — {booking.fullName}
            </h3>
            <p className="text-xs text-slate-500 font-mono">
              {booking.phone} · {booking.email}
            </p>
          </div>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="bg-[#F5F6F8] p-3.5 text-xs space-y-1.5 max-h-56 overflow-y-auto">
          {booking.formTitle && (
            <p>
              <strong>Form:</strong> {booking.formTitle}
            </p>
          )}
          <p>
            <strong>Model:</strong> {booking.vehicleName}{' '}
            {booking.variantName ? `(${booking.variantName})` : ''}
          </p>
          {booking.serviceType && (
            <p>
              <strong>Service:</strong> {booking.serviceType}{' '}
              {booking.registrationNumber ? `· Plate: ${booking.registrationNumber}` : ''}
            </p>
          )}
          {booking.routedToEmail && (
            <p>
              <strong>Email Routed To:</strong>{' '}
              <span className="font-mono">{booking.routedToEmail}</span>{' '}
              <span className="text-slate-500">({booking.emailStatus || 'recorded'})</span>
            </p>
          )}
          {booking.extraFields && Object.keys(booking.extraFields).length > 0 && (
            <div className="pt-1.5 mt-1.5 border-t border-slate-200 space-y-1">
              {Object.entries(booking.extraFields).map(([k, v]) => (
                <p key={k}>
                  <strong>{k}:</strong> {v}
                </p>
              ))}
            </div>
          )}
          {booking.message && (
            <p>
              <strong>Customer Note:</strong> {booking.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BookingStatus)}
              className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#37434D] mb-1">Scheduled Date</label>
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full h-9 px-3 text-xs font-mono border border-slate-300"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">
            Assigned Showroom / Workshop
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={showroomName}
            onChange={(e) => setShowroomName(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#37434D] mb-1">
            Dealer / Advisor Notes (Visible to customer in My Bookings)
          </label>
          <textarea
            rows={3}
            maxLength={600}
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="e.g., Confirmed EV9 test drive with Advisor Prakash at 2:00 PM."
            className="w-full p-2.5 text-xs border border-slate-300"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#05141F] text-white text-xs font-semibold px-5 py-2.5"
          >
            {saving ? 'Updating...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
