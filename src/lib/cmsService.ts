import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_OFFERS,
  DEFAULT_SHOWROOMS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_VEHICLES,
} from '../data/defaultCatalog';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from '../data/siteContentDefaults';
import {
  AdminRole,
  AdminUser,
  Booking,
  BookingStatus,
  BookingType,
  CmsMediaKind,
  CmsMediaListItem,
  CmsSiteContent,
  HeroSlide,
  Offer,
  PHONE_REGEX,
  Showroom,
  SiteSettings,
  Vehicle,
} from '../types/cms';
import { clearAdminSession, getAuthHeaders } from './authClient';
import {
  CMS_MEDIA_PREFIX,
  extractCmsMediaId,
  ImageMediaKind,
  isCmsMediaRef,
  processImageUpload,
  validateFontFile,
  validatePdfFile,
  validateVideoFile,
} from './mediaUpload';

const mediaCache = new Map<string, string>();
const mediaInFlight = new Map<string, Promise<string>>();

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  requireAuth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(requireAuth ? getAuthHeaders() : {}),
    ...((options.headers as Record<string, string> | undefined) || {}),
  };

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const payload = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401 && requireAuth) {
      clearAdminSession();
    }
    throw new Error(payload.error || `Server request failed (${res.status})`);
  }
  return payload;
}

/**
 * Resolves a cms-media://<id> reference to its stored data URL via /api/media/:id with in-memory caching.
 * Regular URLs (https://, /src/assets/..., data:...) pass through untouched.
 */
export async function resolveCmsMediaRef(ref?: string | null): Promise<string> {
  if (!ref) return '';
  if (!isCmsMediaRef(ref)) return ref;

  const mediaId = extractCmsMediaId(ref);
  if (!mediaId) return '';

  const cached = mediaCache.get(mediaId);
  if (cached) return cached;

  const pending = mediaInFlight.get(mediaId);
  if (pending) return pending;

  const promise = (async () => {
    try {
      const res = await fetch(`/api/media/${encodeURIComponent(mediaId)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return '';
      const data = (await res.json()) as { dataUrl?: string; rawUrl?: string };
      const resolvedUrl = String(data.rawUrl || data.dataUrl || '');
      if (resolvedUrl) {
        mediaCache.set(mediaId, resolvedUrl);
      }
      return resolvedUrl;
    } catch {
      return '';
    } finally {
      mediaInFlight.delete(mediaId);
    }
  })();

  mediaInFlight.set(mediaId, promise);
  return promise;
}

export function getCachedCmsMediaUrl(ref?: string | null): string | null {
  if (!ref) return '';
  if (!isCmsMediaRef(ref)) return ref;
  const mediaId = extractCmsMediaId(ref);
  return mediaCache.get(mediaId) ?? null;
}

/**
 * Uploads an image, icon, PDF, video, or custom font file to the self-hosted server
 * and returns a lightweight cms-media://<id> reference string for any CMS field.
 */
export async function uploadCmsMedia(
  file: File,
  kind: CmsMediaKind,
): Promise<{ mediaRef: string; fileName: string; mimeType: string; dataUrl: string }> {
  if (kind === 'font' || kind === 'pdf' || kind === 'video') {
    const validated =
      kind === 'font'
        ? validateFontFile(file)
        : kind === 'pdf'
          ? validatePdfFile(file)
          : validateVideoFile(file);

    const endpoint = kind === 'font' ? '/api/admin/media/font' : '/api/admin/media/upload';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/octet-stream',
        'X-Media-Kind': kind,
        'X-Media-Filename': encodeURIComponent(validated.fileName),
        'X-Font-Filename': encodeURIComponent(validated.fileName),
        ...getAuthHeaders(),
      },
      body: file,
    });
    const payload = (await res.json().catch(() => ({}))) as {
      mediaId?: string;
      mediaRef?: string;
      fileName?: string;
      mimeType?: string;
      rawUrl?: string;
      error?: string;
    };
    if (!res.ok || !payload.mediaId) {
      if (res.status === 401) {
        clearAdminSession();
      }
      throw new Error(payload.error || `Upload failed (${res.status})`);
    }
    const rawUrl = payload.rawUrl || `/api/media/${encodeURIComponent(payload.mediaId)}/raw`;
    mediaCache.set(payload.mediaId, rawUrl);
    return {
      mediaRef: payload.mediaRef || `${CMS_MEDIA_PREFIX}${payload.mediaId}`,
      fileName: payload.fileName || validated.fileName,
      mimeType: payload.mimeType || validated.mimeType,
      dataUrl: rawUrl,
    };
  }

  const processed = await processImageUpload(file, kind as ImageMediaKind);

  const saved = await apiRequest<{
    mediaId: string;
    mediaRef: string;
    fileName: string;
    mimeType: string;
    dataUrl: string;
  }>(
    '/api/admin/media',
    {
      method: 'POST',
      body: JSON.stringify({
        kind,
        fileName: processed.fileName,
        mimeType: processed.mimeType,
        dataUrl: processed.dataUrl,
      }),
    },
    true,
  );

  mediaCache.set(saved.mediaId, saved.dataUrl);
  return {
    mediaRef: saved.mediaRef || `${CMS_MEDIA_PREFIX}${saved.mediaId}`,
    fileName: saved.fileName,
    mimeType: saved.mimeType,
    dataUrl: saved.dataUrl,
  };
}

export async function listCmsMedia(): Promise<CmsMediaListItem[]> {
  const res = await apiRequest<{ items: CmsMediaListItem[] }>('/api/admin/media', {}, true);
  return Array.isArray(res.items) ? res.items : [];
}

export async function deleteCmsMedia(mediaId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/media/${encodeURIComponent(mediaId)}`,
    { method: 'DELETE' },
    true,
  );
  mediaCache.delete(mediaId);
}

// ============================================================================
// Public Storefront Loader
// ============================================================================
export interface StorefrontData {
  vehicles: Vehicle[];
  heroSlides: HeroSlide[];
  offers: Offer[];
  showrooms: Showroom[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  isLive: boolean;
}

export async function loadPublicStorefrontData(): Promise<StorefrontData> {
  const data = await apiRequest<{
    vehicles: Vehicle[];
    heroSlides: HeroSlide[];
    offers: Offer[];
    showrooms: Showroom[];
    settings: SiteSettings;
    siteContent: Partial<CmsSiteContent>;
  }>('/api/storefront');

  return {
    vehicles: data.vehicles.length > 0 ? data.vehicles : DEFAULT_VEHICLES,
    heroSlides: data.heroSlides.length > 0 ? data.heroSlides : DEFAULT_HERO_SLIDES,
    offers: data.offers.length > 0 ? data.offers : DEFAULT_OFFERS,
    showrooms: data.showrooms.length > 0 ? data.showrooms : DEFAULT_SHOWROOMS,
    settings: data.settings || DEFAULT_SITE_SETTINGS,
    siteContent: mergeSiteContent(data.siteContent || DEFAULT_SITE_CONTENT),
    isLive: true,
  };
}

// ============================================================================
// Admin CMS Full Data Loader
// ============================================================================
export interface MailConfigStatus {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  from: string;
  defaultRecipient: string;
}

export interface AdminCmsData {
  vehicles: Vehicle[];
  heroSlides: HeroSlide[];
  offers: Offer[];
  showrooms: Showroom[];
  bookings: Booking[];
  admins: AdminUser[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  envAdminConfigured: boolean;
  envAdminEmail: string | null;
  mailStatus?: MailConfigStatus;
}

export async function loadAdminCmsData(): Promise<AdminCmsData> {
  const data = await apiRequest<AdminCmsData>('/api/admin/data', {}, true);
  return {
    ...data,
    siteContent: mergeSiteContent(data.siteContent),
  };
}

// ============================================================================
// Official Catalog Sync
// ============================================================================
export async function seedOfficialCatalog(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/admin/seed', { method: 'POST' }, true);
}

// ============================================================================
// Vehicles CRUD
// ============================================================================
export async function saveVehicle(
  vehicle: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const url = existingId
    ? `/api/admin/vehicles/${encodeURIComponent(existingId)}`
    : '/api/admin/vehicles';
  const res = await apiRequest<{ id: string }>(
    url,
    {
      method: existingId ? 'PUT' : 'POST',
      body: JSON.stringify(vehicle),
    },
    true,
  );
  return res.id;
}

export async function deleteVehicle(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/vehicles/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

// ============================================================================
// Hero Slides CRUD
// ============================================================================
export async function saveHeroSlide(
  slide: Omit<HeroSlide, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const url = existingId
    ? `/api/admin/hero-slides/${encodeURIComponent(existingId)}`
    : '/api/admin/hero-slides';
  const res = await apiRequest<{ id: string }>(
    url,
    {
      method: existingId ? 'PUT' : 'POST',
      body: JSON.stringify(slide),
    },
    true,
  );
  return res.id;
}

export async function deleteHeroSlide(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/hero-slides/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

// ============================================================================
// Offers & News CRUD
// ============================================================================
export async function saveOffer(
  offer: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const url = existingId
    ? `/api/admin/offers/${encodeURIComponent(existingId)}`
    : '/api/admin/offers';
  const res = await apiRequest<{ id: string }>(
    url,
    {
      method: existingId ? 'PUT' : 'POST',
      body: JSON.stringify(offer),
    },
    true,
  );
  return res.id;
}

export async function deleteOffer(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/offers/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

// ============================================================================
// Showrooms & Workshops CRUD
// ============================================================================
export async function saveShowroom(
  showroom: Omit<Showroom, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const url = existingId
    ? `/api/admin/showrooms/${encodeURIComponent(existingId)}`
    : '/api/admin/showrooms';
  const res = await apiRequest<{ id: string }>(
    url,
    {
      method: existingId ? 'PUT' : 'POST',
      body: JSON.stringify(showroom),
    },
    true,
  );
  return res.id;
}

export async function deleteShowroom(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/showrooms/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

// ============================================================================
// Global Site Settings & Full Site Content CRUD
// ============================================================================
export async function saveSiteSettings(settings: Omit<SiteSettings, 'updatedAt'>): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    '/api/admin/settings',
    {
      method: 'PUT',
      body: JSON.stringify(settings),
    },
    true,
  );
}

export async function saveSiteContent(content: Omit<CmsSiteContent, 'updatedAt'>): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    '/api/admin/site-content',
    {
      method: 'PUT',
      body: JSON.stringify(content),
    },
    true,
  );
}

// ============================================================================
// Customer Bookings & Leads (Public Submission + Admin Management)
// ============================================================================
export interface CreateBookingInput {
  type: BookingType;
  formKey?: string;
  formTitle?: string;
  fullName: string;
  phone: string;
  email: string;
  vehicleName: string;
  variantName: string;
  showroomName: string;
  preferredDate: string;
  serviceType: string;
  registrationNumber: string;
  message: string;
  extraFields?: Record<string, string>;
}

export async function createCustomerBooking(input: CreateBookingInput): Promise<string> {
  const cleanPhone = String(input.phone ?? '').trim().slice(0, 24);
  if (!PHONE_REGEX.test(cleanPhone)) {
    throw new Error('Enter a valid Nepal phone number (7–24 digits, e.g., +977-9801234567).');
  }
  const res = await apiRequest<{ id: string }>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      ...input,
      phone: cleanPhone,
    }),
  });
  return res.id;
}

export async function sendTestMail(toEmail: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    '/api/admin/mail/test',
    {
      method: 'POST',
      body: JSON.stringify({ toEmail }),
    },
    true,
  );
}

export async function adminUpdateBooking(
  id: string,
  updates: {
    status: BookingStatus;
    adminNotes: string;
    preferredDate: string;
    showroomName: string;
  },
): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/bookings/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    },
    true,
  );
}

export async function adminDeleteBooking(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/bookings/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

// ============================================================================
// Admin Users Management (Standalone Email + Password Accounts)
// ============================================================================
export async function addAdminUser(input: {
  email: string;
  displayName: string;
  password: string;
  role: AdminRole;
}): Promise<AdminUser> {
  const res = await apiRequest<{ admin: AdminUser }>(
    '/api/admin/users',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true,
  );
  return res.admin;
}

export async function removeAdminUser(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/users/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}
