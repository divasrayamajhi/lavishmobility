import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import {
  createAdminToken,
  extractBearerToken,
  getEnvAdminEmail,
  hashPassword,
  isEnvAdminConfigured,
  isValidEmail,
  normalizeEmail,
  SlidingWindowRateLimiter,
  verifyAdminToken,
  verifyEnvAdmin,
  verifyPassword,
} from './server/auth.ts';
import {
  getMailConfigStatus,
  sendFormRoutingEmail,
  sendTestRoutingEmail,
} from './server/mailer.ts';
import {
  buildSeededCatalog,
  deleteMediaAsset,
  getDbSnapshot,
  listMediaAssets,
  makeSafeId,
  readMediaAsset,
  readMediaBinary,
  sanitizeAdminRecord,
  saveMediaAsset,
  saveRawFontStream,
  saveRawMediaStream,
  withDbMutation,
} from './server/store.ts';
import { mergeSiteContent } from './src/data/siteContentDefaults.ts';
import {
  DOC_ID_REGEX,
  PHONE_REGEX,
  SLUG_REGEX,
  slugify,
  type AdminRole,
  type AdminSessionUser,
  type Booking,
  type BookingStatus,
  type BookingType,
  type BuiltInFormKey,
  type CmsMediaKind,
  type CmsSiteContent,
  type FacilityType,
  type FuelType,
  type HeroSlide,
  type Offer,
  type OfferCategory,
  type Showroom,
  type SiteSettings,
  type Vehicle,
  type VehicleCategory,
} from './src/types/cms.ts';

interface AuthenticatedRequest extends Request {
  adminUser?: AdminSessionUser;
}

const VALID_VEHICLE_CATEGORIES = new Set<VehicleCategory>(['EV', 'SUV', 'MPV']);
const VALID_FUEL_TYPES = new Set<FuelType>(['Electric', 'Petrol', 'Diesel', 'Hybrid']);
const VALID_OFFER_CATEGORIES = new Set<OfferCategory>(['PRESS', 'EVENTS', 'OFFERS', 'RECALLS']);
const VALID_FACILITY_TYPES = new Set<FacilityType>([
  'Showroom',
  'Service Center',
  'Showroom & Service',
  'EV Charging Hub',
]);
const VALID_BOOKING_TYPES = new Set<BookingType>([
  'test_drive',
  'service',
  'inquiry',
  'valuation',
  'custom_form',
]);
const VALID_BOOKING_STATUSES = new Set<BookingStatus>([
  'new',
  'contacted',
  'scheduled',
  'completed',
  'cancelled',
]);

const loginRateLimiter = new SlidingWindowRateLimiter(12, 15 * 60 * 1000);
const bookingRateLimiter = new SlidingWindowRateLimiter(20, 15 * 60 * 1000);

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function sanitizeVehicleInput(body: Record<string, unknown>): {
  cleanSlug: string;
  vehicleData: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>;
} {
  const name = clampString(body.name, 80);
  if (name.length < 2) {
    throw new Error('Vehicle name is required.');
  }

  const cleanSlug = slugify(String(body.slug || name));
  if (!SLUG_REGEX.test(cleanSlug) || cleanSlug.length < 2) {
    throw new Error('Vehicle slug must contain at least 2 lowercase letters, numbers, or hyphens.');
  }

  const category = VALID_VEHICLE_CATEGORIES.has(body.category as VehicleCategory)
    ? (body.category as VehicleCategory)
    : 'SUV';
  const fuelType = VALID_FUEL_TYPES.has(body.fuelType as FuelType)
    ? (body.fuelType as FuelType)
    : 'Electric';

  const rawSpecs = (body.specs && typeof body.specs === 'object' ? body.specs : {}) as Record<
    string,
    unknown
  >;
  const specs = {
    powertrain: clampString(rawSpecs.powertrain, 100),
    power: clampString(rawSpecs.power, 80),
    rangeOrMileage: clampString(rawSpecs.rangeOrMileage, 80),
    groundClearance: clampString(rawSpecs.groundClearance, 40),
    seating: clampString(rawSpecs.seating, 40),
    safety: clampString(rawSpecs.safety, 100),
  };

  const rawVariants = Array.isArray(body.variants) ? body.variants : [];
  const variants = rawVariants
    .slice(0, 15)
    .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
    .filter((v) => clampString(v.name, 80).length > 0)
    .map((v) => ({
      name: clampString(v.name, 80),
      priceNpr: Math.max(0, Math.min(200_000_000, Number(v.priceNpr) || 0)),
      transmission: clampString(v.transmission || 'Automatic', 50),
      powertrain: clampString(v.powertrain || specs.powertrain, 80),
      colors: Array.isArray(v.colors)
        ? v.colors.slice(0, 10).map((c) => clampString(c, 20)).filter(Boolean)
        : [],
      features: Array.isArray(v.features)
        ? v.features.slice(0, 15).map((f) => clampString(f, 220)).filter(Boolean)
        : [],
      specsButtonLabel: clampString(v.specsButtonLabel || 'Specs', 40),
      specOverrides: Array.isArray(v.specOverrides)
        ? v.specOverrides
            .slice(0, 20)
            .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === 'object'))
            .filter((o) => clampString(o.label, 80) && clampString(o.value, 240))
            .map((o) => ({
              category: clampString(o.category || 'Highlights', 60),
              label: clampString(o.label, 80),
              value: clampString(o.value, 240),
            }))
        : [],
      ...(v.dimensions && typeof v.dimensions === 'object'
        ? {
            dimensions: {
              length: clampString((v.dimensions as Record<string, unknown>).length, 60),
              width: clampString((v.dimensions as Record<string, unknown>).width, 60),
              height: clampString((v.dimensions as Record<string, unknown>).height, 60),
            },
          }
        : {}),
      ...(Array.isArray(v.specCategories) && v.specCategories.length > 0
        ? {
            specCategories: v.specCategories
              .slice(0, 20)
              .filter((cat): cat is Record<string, unknown> => Boolean(cat && typeof cat === 'object'))
              .filter((cat) => clampString(cat.title, 80).length > 0)
              .map((cat) => ({
                title: clampString(cat.title, 80),
                rows: (Array.isArray(cat.rows) ? cat.rows : [])
                  .slice(0, 30)
                  .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
                  .filter((r) => clampString(r.label, 100).length > 0)
                  .map((r) => ({
                    label: clampString(r.label, 100),
                    value: clampString(r.value, 280),
                  })),
              })),
          }
        : {}),
    }));

  if (variants.length === 0) {
    throw new Error('Add at least one variant with a name and NPR price.');
  }

  const sanitizeSpinFrames = (raw: unknown) =>
    Array.isArray(raw)
      ? raw
          .slice(0, 144)
          .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
          .map((f) => ({
            url: clampString(f.url, 500),
            ...(typeof f.fileName === 'string' && f.fileName.trim()
              ? { fileName: clampString(f.fileName, 120) }
              : {}),
          }))
          .filter((f) => f.url.length > 0)
      : [];

  const rawColors = Array.isArray(body.colors) ? body.colors : [];
  const colors = rawColors
    .slice(0, 12)
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
    .filter((c) => clampString(c.name, 50).length > 0)
    .map((c) => {
      const colorFrames = sanitizeSpinFrames(c.spin360Frames);
      return {
        name: clampString(c.name, 50),
        hex: clampString(c.hex || '#05141F', 20),
        ...(colorFrames.length > 0 ? { spin360Frames: colorFrames } : {}),
      };
    });
  if (colors.length === 0) {
    colors.push({ name: 'Glacier White Pearl', hex: '#F3F4F6' });
  }

  const rawHighlights = Array.isArray(body.highlights) ? body.highlights : [];
  const highlights = rawHighlights
    .slice(0, 12)
    .map((h) => clampString(h, 200))
    .filter((h) => h.length > 0);
  if (highlights.length === 0) {
    highlights.push('Official Continental Trading Enterprises Nepal Warranty');
  }

  const imageUrl = clampString(body.imageUrl, 500);
  const vehicleData: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'> = {
    slug: cleanSlug,
    name,
    tagline: clampString(body.tagline, 140),
    category,
    fuelType,
    startingPriceNpr: Math.max(0, Math.min(200_000_000, Number(body.startingPriceNpr) || 0)),
    imageUrl,
    description: clampString(body.description, 1200),
    specs,
    variants,
    colors,
    highlights,
    featured: Boolean(body.featured),
    isActive: Boolean(body.isActive),
    sortOrder: Math.max(0, Math.min(1000, Number(body.sortOrder) || 1)),
  };

  if (typeof body.exterior3dImageUrl === 'string') {
    vehicleData.exterior3dImageUrl = clampString(body.exterior3dImageUrl, 500);
  }
  if (Array.isArray(body.spin360Frames)) {
    vehicleData.spin360Frames = sanitizeSpinFrames(body.spin360Frames);
  }
  if (typeof body.spin360Rows === 'number' && Number.isFinite(body.spin360Rows)) {
    vehicleData.spin360Rows = Math.max(1, Math.min(12, Math.round(body.spin360Rows)));
  }
  if (typeof body.spin360Reverse === 'boolean') {
    vehicleData.spin360Reverse = body.spin360Reverse;
  }
  if (typeof body.model3dStyle === 'string') {
    vehicleData.model3dStyle = body.model3dStyle as Vehicle['model3dStyle'];
  }
  if (typeof body.interiorTheme === 'string') {
    vehicleData.interiorTheme = body.interiorTheme as Vehicle['interiorTheme'];
  }
  if (Array.isArray(body.heroHighlights)) {
    vehicleData.heroHighlights = body.heroHighlights
      .slice(0, 6)
      .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
      .map((h) => ({
        icon: (h.icon || 'adas') as NonNullable<Vehicle['heroHighlights']>[number]['icon'],
        label: clampString(h.label, 120),
        ...(typeof h.customIconUrl === 'string' && h.customIconUrl.trim()
          ? { customIconUrl: clampString(h.customIconUrl, 500) }
          : {}),
      }));
  }
  if (body.safetyBadge && typeof body.safetyBadge === 'object') {
    const sb = body.safetyBadge as Record<string, unknown>;
    vehicleData.safetyBadge = {
      enabled: Boolean(sb.enabled),
      title: clampString(sb.title || 'BHARAT NCAP', 60),
      adultScore: clampString(sb.adultScore, 120),
      childScore: clampString(sb.childScore, 120),
    };
  }
  if (Array.isArray(body.actionButtons)) {
    vehicleData.actionButtons = body.actionButtons
      .slice(0, 8)
      .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
      .map((b, idx) => ({
        id: clampString(b.id || `btn-${idx}`, 40),
        label: clampString(b.label || 'Learn More', 60),
        link: clampString(b.link || '/', 260),
        icon: (b.icon || 'link') as NonNullable<Vehicle['actionButtons']>[number]['icon'],
        ...(typeof b.customIconUrl === 'string' && b.customIconUrl.trim()
          ? { customIconUrl: clampString(b.customIconUrl, 500) }
          : {}),
      }));
  }
  if (body.dimensions && typeof body.dimensions === 'object') {
    const dim = body.dimensions as Record<string, unknown>;
    vehicleData.dimensions = {
      length: clampString(dim.length, 60),
      width: clampString(dim.width, 60),
      height: clampString(dim.height, 60),
    };
  }
  if (typeof body.exploreHeading === 'string') {
    vehicleData.exploreHeading = clampString(body.exploreHeading, 160);
  }
  if (Array.isArray(body.exploreSlides)) {
    vehicleData.exploreSlides = body.exploreSlides
      .slice(0, 15)
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .filter((s) => clampString(s.title, 140).length > 0)
      .map((s) => ({
        title: clampString(s.title, 140),
        description: clampString(s.description, 400),
        imageUrl: clampString(s.imageUrl || imageUrl, 500),
      }));
  }
  if (Array.isArray(body.featureSections)) {
    vehicleData.featureSections = body.featureSections
      .slice(0, 10)
      .filter((sec): sec is Record<string, unknown> => Boolean(sec && typeof sec === 'object'))
      .filter((sec) => clampString(sec.kicker, 40) || clampString(sec.heading, 160))
      .map((sec) => ({
        kicker: clampString(sec.kicker || 'FEATURE', 40),
        heading: clampString(sec.heading, 160),
        theme: sec.theme === 'dark' ? 'dark' : 'light',
        imagePosition: sec.imagePosition === 'left' ? 'left' : 'right',
        caption: clampString(sec.caption, 450),
        items: (Array.isArray(sec.items) ? sec.items : [])
          .slice(0, 12)
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .filter((item) => clampString(item.text, 220).length > 0)
          .map((item) => ({
            text: clampString(item.text, 220),
            imageUrl: clampString(item.imageUrl || imageUrl, 500),
            caption: clampString(item.caption, 360),
          })),
      }));
  }
  if (body.videoShowcase && typeof body.videoShowcase === 'object') {
    const vs = body.videoShowcase as Record<string, unknown>;
    vehicleData.videoShowcase = {
      title: clampString(vs.title, 180),
      thumbnailUrl: clampString(vs.thumbnailUrl || imageUrl, 500),
      videoUrl: clampString(vs.videoUrl, 500),
    };
  }
  if (typeof body.trimSectionTitle === 'string') {
    vehicleData.trimSectionTitle = clampString(body.trimSectionTitle, 120);
  }
  if (Array.isArray(body.gallery)) {
    vehicleData.gallery = body.gallery
      .slice(0, 24)
      .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
      .filter((g) => clampString(g.url, 500).length > 0)
      .map((g) => ({
        url: clampString(g.url, 500),
        category: g.category === 'Interior' ? 'Interior' : 'Exterior',
        caption: clampString(g.caption || name, 160),
      }));
  }
  if (Array.isArray(body.specCategories)) {
    vehicleData.specCategories = body.specCategories
      .slice(0, 20)
      .filter((cat): cat is Record<string, unknown> => Boolean(cat && typeof cat === 'object'))
      .filter((cat) => clampString(cat.title, 80).length > 0)
      .map((cat) => ({
        title: clampString(cat.title, 80),
        rows: (Array.isArray(cat.rows) ? cat.rows : [])
          .slice(0, 30)
          .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .filter((r) => clampString(r.label, 100).length > 0)
          .map((r) => ({
            label: clampString(r.label, 100),
            value: clampString(r.value, 280),
          })),
      }));
  }
  if (typeof body.brochureButtonLabel === 'string') {
    vehicleData.brochureButtonLabel = clampString(body.brochureButtonLabel, 60);
  }
  if (typeof body.brochureUrl === 'string') {
    vehicleData.brochureUrl = clampString(body.brochureUrl, 500);
  }

  return { cleanSlug, vehicleData };
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired admin session. Please sign in again.' });
    return;
  }

  if (payload.source === 'env') {
    if (!isEnvAdminConfigured() || normalizeEmail(payload.email) !== getEnvAdminEmail()) {
      res.status(401).json({ error: 'Session is no longer valid. Please sign in again.' });
      return;
    }
    req.adminUser = {
      id: payload.id,
      email: payload.email,
      displayName: payload.displayName,
      role: 'super_admin',
      source: 'env',
    };
    next();
    return;
  }

  const db = getDbSnapshot();
  const matched = db.admins.find((a) => a.id === payload.id);
  if (!matched) {
    res.status(401).json({ error: 'Admin account no longer exists. Please sign in again.' });
    return;
  }

  req.adminUser = {
    id: matched.id,
    email: matched.email,
    displayName: matched.displayName,
    role: matched.role,
    source: 'db',
  };
  next();
}

function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.adminUser || req.adminUser.role !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin role is required for this action.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '25mb' }));

  // Ensure DB is initialized on boot
  getDbSnapshot();

  // ============================================================================
  // Health & Auth Routes
  // ============================================================================
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/status', (_req, res) => {
    const db = getDbSnapshot();
    const envAdminConfigured = isEnvAdminConfigured();
    const needsSetup = !envAdminConfigured && db.admins.length === 0;
    res.json({ needsSetup, envAdminConfigured });
  });

  app.post('/api/auth/setup', async (req, res) => {
    try {
      const email = normalizeEmail(String(req.body?.email ?? ''));
      const displayName = clampString(req.body?.displayName, 80);
      const password = String(req.body?.password ?? '');

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Enter a valid administrator email address.' });
        return;
      }
      if (displayName.length < 2) {
        res.status(400).json({ error: 'Enter your display name (at least 2 characters).' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const result = await withDbMutation((db) => {
        if (isEnvAdminConfigured() || db.admins.length > 0) {
          return null;
        }
        const record = {
          id: makeSafeId('admin', email.split('@')[0]),
          email,
          displayName,
          role: 'super_admin' as AdminRole,
          passwordHash: hashPassword(password),
          createdAt: new Date().toISOString(),
        };
        db.admins.push(record);
        return record;
      });

      if (!result) {
        res.status(403).json({
          error: 'An administrator account is already configured. Please sign in instead.',
        });
        return;
      }

      const sessionUser: AdminSessionUser = {
        id: result.id,
        email: result.email,
        displayName: result.displayName,
        role: result.role,
        source: 'db',
      };
      const token = createAdminToken(sessionUser);
      res.status(201).json({ token, user: sessionUser });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to complete admin setup.',
      });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const clientKey = getClientKey(req);
    if (loginRateLimiter.isRateLimited(clientKey)) {
      res.status(429).json({
        error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    const email = normalizeEmail(String(req.body?.email ?? ''));
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    // 1. Check environment-configured primary Super Admin first (always takes precedence when set)
    const envUser = verifyEnvAdmin(email, password);
    if (envUser) {
      loginRateLimiter.reset(clientKey);
      const token = createAdminToken(envUser);
      res.json({ token, user: envUser });
      return;
    }

    // 2. Check local CMS admin accounts
    const db = getDbSnapshot();
    const record = db.admins.find((a) => normalizeEmail(a.email) === email);
    if (record && verifyPassword(password, record.passwordHash)) {
      loginRateLimiter.reset(clientKey);
      const sessionUser: AdminSessionUser = {
        id: record.id,
        email: record.email,
        displayName: record.displayName,
        role: record.role,
        source: 'db',
      };
      const token = createAdminToken(sessionUser);
      res.json({ token, user: sessionUser });
      return;
    }

    loginRateLimiter.recordHit(clientKey);
    res.status(401).json({ error: 'Invalid email or password.' });
  });

  app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.adminUser });
  });

  app.post('/api/auth/change-password', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    if (user.source === 'env') {
      res.status(400).json({
        error:
          'This account uses the server ADMIN_PASSWORD environment variable. Update ADMIN_PASSWORD in your hosting environment settings.',
      });
      return;
    }

    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    try {
      await withDbMutation((db) => {
        const target = db.admins.find((a) => a.id === user.id);
        if (!target) {
          throw new Error('Admin account not found.');
        }
        if (!verifyPassword(currentPassword, target.passwordHash)) {
          throw new Error('Current password is incorrect.');
        }
        target.passwordHash = hashPassword(newPassword);
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  });

  // ============================================================================
  // Public Storefront & Media Routes
  // ============================================================================
  app.get('/api/storefront', (_req, res) => {
    const db = getDbSnapshot();
    const vehicles = db.vehicles
      .filter((v) => v.isActive)
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    const heroSlides = db.heroSlides
      .filter((s) => s.isActive)
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    const offers = db.offers
      .filter((o) => o.isActive)
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    const showrooms = db.showrooms
      .filter((s) => s.isActive)
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    res.json({
      vehicles,
      heroSlides,
      offers,
      showrooms,
      settings: db.settings,
      siteContent: mergeSiteContent(db.siteContent),
    });
  });

  app.get('/api/media/:mediaId/raw', (req, res) => {
    const mediaId = String(req.params.mediaId ?? '');
    if (!DOC_ID_REGEX.test(mediaId) || mediaId.length > 128) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }
    const binary = readMediaBinary(mediaId);
    if (!binary) {
      res.status(404).json({ error: 'Media binary not found.' });
      return;
    }
    const safeDispName = binary.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'file';
    res.setHeader('Content-Type', binary.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${safeDispName}"`);
    if (binary.mimeType === 'image/svg+xml') {
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }
    if (binary.filePath) {
      res.sendFile(binary.filePath);
      return;
    }
    if (binary.buffer) {
      res.send(binary.buffer);
      return;
    }
    res.status(404).json({ error: 'Media binary not found.' });
  });

  app.get('/api/media/:mediaId', (req, res) => {
    const mediaId = String(req.params.mediaId ?? '');
    if (!DOC_ID_REGEX.test(mediaId) || mediaId.length > 128) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }
    const asset = readMediaAsset(mediaId);
    if (!asset) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.json({
      id: asset.id,
      kind: asset.kind,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      dataUrl: asset.dataUrl,
      rawUrl: `/api/media/${encodeURIComponent(asset.id)}/raw`,
    });
  });

  app.post('/api/bookings', async (req, res) => {
    const clientKey = getClientKey(req);
    if (bookingRateLimiter.isRateLimited(clientKey)) {
      res.status(429).json({
        error: 'Too many submissions in a short period. Please wait a few minutes and try again.',
      });
      return;
    }

    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const type = VALID_BOOKING_TYPES.has(body.type as BookingType)
        ? (body.type as BookingType)
        : 'inquiry';
      const fullName = clampString(body.fullName, 100);
      const phone = clampString(body.phone, 24);
      const email = clampString(body.email, 120);

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!PHONE_REGEX.test(phone)) {
        res.status(400).json({
          error: 'Enter a valid Nepal phone number (7–24 digits, e.g., +977-9801234567).',
        });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      bookingRateLimiter.recordHit(clientKey);

      const formKey = clampString(body.formKey, 64);
      const rawExtra =
        body.extraFields && typeof body.extraFields === 'object' && !Array.isArray(body.extraFields)
          ? (body.extraFields as Record<string, unknown>)
          : {};
      const extraFields: Record<string, string> = {};
      for (const [key, val] of Object.entries(rawExtra).slice(0, 30)) {
        const cleanKey = clampString(key, 80);
        const cleanVal = clampString(val, 400);
        if (cleanKey && cleanVal) {
          extraFields[cleanKey] = cleanVal;
        }
      }

      const dbSnap = getDbSnapshot();
      const siteContent = mergeSiteContent(dbSnap.siteContent);
      const builtInForm =
        formKey && Object.prototype.hasOwnProperty.call(siteContent.forms, formKey)
          ? siteContent.forms[formKey as BuiltInFormKey]
          : undefined;
      const customForm = !builtInForm && formKey
        ? siteContent.customForms.find((f) => f.slug === formKey || f.key === formKey)
        : undefined;
      const customPageForm = !builtInForm && !customForm && formKey
        ? siteContent.customPages.find(
            (p) =>
              p.includeForm &&
              p.formConfig &&
              (p.id === formKey ||
                p.slug === formKey ||
                p.formConfig.key === formKey ||
                `page_${p.id}` === formKey),
          )?.formConfig
        : undefined;
      const matchedFormConfig = builtInForm || customForm || customPageForm;

      const resolvedFormTitle =
        clampString(body.formTitle, 100) ||
        matchedFormConfig?.title ||
        (type === 'valuation'
          ? 'Vehicle Assessment'
          : type === 'service'
            ? 'Service Request'
            : type === 'test_drive'
              ? 'Book a Test Drive'
              : 'Website Enquiry');

      const now = new Date().toISOString();
      const booking: Booking = {
        id: makeSafeId(type),
        type,
        formKey: formKey || undefined,
        formTitle: resolvedFormTitle,
        fullName,
        phone,
        email,
        vehicleName: clampString(body.vehicleName, 80),
        variantName: clampString(body.variantName, 80),
        showroomName: clampString(body.showroomName, 120),
        preferredDate: clampString(body.preferredDate, 30),
        serviceType: clampString(body.serviceType, 80),
        registrationNumber: clampString(body.registrationNumber, 40),
        message: clampString(body.message, 1000),
        extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
        status: 'new',
        adminNotes: '',
        submittedByUid: 'public-visitor',
        createdAt: now,
        updatedAt: now,
      };

      const emailResult = await sendFormRoutingEmail({
        booking,
        formConfig: matchedFormConfig,
        fallbackRecipient: dbSnap.settings?.supportEmail,
        brandName: dbSnap.settings?.brandName,
      });
      booking.routedToEmail = emailResult.routedTo;
      booking.emailStatus = emailResult.status;

      await withDbMutation((db) => {
        db.bookings.unshift(booking);
      });

      res.status(201).json({
        id: booking.id,
        emailStatus: emailResult.status,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to submit booking.',
      });
    }
  });

  // ============================================================================
  // Protected Admin CMS Routes
  // ============================================================================
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    const db = getDbSnapshot();
    res.json({
      vehicles: [...db.vehicles].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      heroSlides: [...db.heroSlides].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      offers: [...db.offers].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      showrooms: [...db.showrooms].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      bookings: db.bookings,
      admins: db.admins.map(sanitizeAdminRecord),
      settings: db.settings,
      siteContent: mergeSiteContent(db.siteContent),
      envAdminConfigured: isEnvAdminConfigured(),
      envAdminEmail: isEnvAdminConfigured() ? getEnvAdminEmail() : null,
      mailStatus: getMailConfigStatus(),
    });
  });

  app.post('/api/admin/mail/test', requireAdmin, async (req, res) => {
    const toEmail = clampString(req.body?.toEmail, 240);
    const brandName = getDbSnapshot().settings?.brandName;
    const result = await sendTestRoutingEmail(toEmail, brandName);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Test email could not be sent.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/seed', requireAdmin, async (_req, res) => {
    try {
      await withDbMutation((db) => {
        const seeded = buildSeededCatalog();
        db.vehicles = seeded.vehicles;
        db.heroSlides = seeded.heroSlides;
        db.offers = seeded.offers;
        db.showrooms = seeded.showrooms;
        db.settings = seeded.settings;
        db.siteContent = seeded.siteContent;
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Seed failed.' });
    }
  });

  // Vehicles CRUD
  app.post('/api/admin/vehicles', requireAdmin, async (req, res) => {
    try {
      const { cleanSlug, vehicleData } = sanitizeVehicleInput(
        (req.body || {}) as Record<string, unknown>,
      );
      const now = new Date().toISOString();
      const id = makeSafeId('kia', cleanSlug);
      await withDbMutation((db) => {
        const uniqueId = db.vehicles.some((v) => v.id === id)
          ? makeSafeId('kia', `${cleanSlug}-${Date.now()}`)
          : id;
        db.vehicles.push({
          id: uniqueId,
          ...vehicleData,
          createdAt: now,
          updatedAt: now,
        });
      });
      res.status(201).json({ id });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid vehicle data.' });
    }
  });

  app.put('/api/admin/vehicles/:id', requireAdmin, async (req, res) => {
    try {
      const targetId = String(req.params.id ?? '');
      const { vehicleData } = sanitizeVehicleInput((req.body || {}) as Record<string, unknown>);
      const now = new Date().toISOString();
      const updated = await withDbMutation((db) => {
        const idx = db.vehicles.findIndex((v) => v.id === targetId);
        if (idx === -1) return false;
        db.vehicles[idx] = {
          ...db.vehicles[idx],
          ...vehicleData,
          id: targetId,
          updatedAt: now,
        };
        return true;
      });
      if (!updated) {
        res.status(404).json({ error: 'Vehicle not found.' });
        return;
      }
      res.json({ id: targetId });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  app.delete('/api/admin/vehicles/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    await withDbMutation((db) => {
      db.vehicles = db.vehicles.filter((v) => v.id !== targetId);
    });
    res.json({ ok: true });
  });

  // Hero Slides CRUD
  app.post('/api/admin/hero-slides', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const slide: HeroSlide = {
      id: makeSafeId('slide', clampString(body.title, 60)),
      eyebrow: clampString(body.eyebrow, 60),
      title: clampString(body.title, 100),
      subtitle: clampString(body.subtitle, 240),
      ctaLabel: clampString(body.ctaLabel, 40),
      targetVehicleSlug: slugify(String(body.targetVehicleSlug || 'kia-ev9')),
      imageUrl: clampString(body.imageUrl, 500),
      sortOrder: Math.max(0, Math.min(100, Number(body.sortOrder) || 1)),
      isActive: Boolean(body.isActive),
      createdAt: now,
      updatedAt: now,
    };
    await withDbMutation((db) => {
      db.heroSlides.push(slide);
    });
    res.status(201).json({ id: slide.id });
  });

  app.put('/api/admin/hero-slides/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    const body = (req.body || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const updated = await withDbMutation((db) => {
      const idx = db.heroSlides.findIndex((s) => s.id === targetId);
      if (idx === -1) return false;
      db.heroSlides[idx] = {
        ...db.heroSlides[idx],
        eyebrow: clampString(body.eyebrow, 60),
        title: clampString(body.title, 100),
        subtitle: clampString(body.subtitle, 240),
        ctaLabel: clampString(body.ctaLabel, 40),
        targetVehicleSlug: slugify(String(body.targetVehicleSlug || 'kia-ev9')),
        imageUrl: clampString(body.imageUrl, 500),
        sortOrder: Math.max(0, Math.min(100, Number(body.sortOrder) || 1)),
        isActive: Boolean(body.isActive),
        updatedAt: now,
      };
      return true;
    });
    if (!updated) {
      res.status(404).json({ error: 'Hero slide not found.' });
      return;
    }
    res.json({ id: targetId });
  });

  app.delete('/api/admin/hero-slides/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    await withDbMutation((db) => {
      db.heroSlides = db.heroSlides.filter((s) => s.id !== targetId);
    });
    res.json({ ok: true });
  });

  // Offers CRUD
  app.post('/api/admin/offers', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const category = VALID_OFFER_CATEGORIES.has(body.category as OfferCategory)
      ? (body.category as OfferCategory)
      : 'OFFERS';
    const offer: Offer = {
      id: makeSafeId('offer', clampString(body.title, 60)),
      title: clampString(body.title, 120),
      category,
      summary: clampString(body.summary, 300),
      details: clampString(body.details, 1500),
      highlightMetric: clampString(body.highlightMetric, 60),
      validUntil: clampString(body.validUntil, 40),
      ...(typeof body.imageUrl === 'string' ? { imageUrl: clampString(body.imageUrl, 500) } : {}),
      isActive: Boolean(body.isActive),
      sortOrder: Math.max(0, Math.min(100, Number(body.sortOrder) || 1)),
      createdAt: now,
      updatedAt: now,
    };
    await withDbMutation((db) => {
      db.offers.push(offer);
    });
    res.status(201).json({ id: offer.id });
  });

  app.put('/api/admin/offers/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    const body = (req.body || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const category = VALID_OFFER_CATEGORIES.has(body.category as OfferCategory)
      ? (body.category as OfferCategory)
      : 'OFFERS';
    const updated = await withDbMutation((db) => {
      const idx = db.offers.findIndex((o) => o.id === targetId);
      if (idx === -1) return false;
      db.offers[idx] = {
        ...db.offers[idx],
        title: clampString(body.title, 120),
        category,
        summary: clampString(body.summary, 300),
        details: clampString(body.details, 1500),
        highlightMetric: clampString(body.highlightMetric, 60),
        validUntil: clampString(body.validUntil, 40),
        ...(typeof body.imageUrl === 'string' ? { imageUrl: clampString(body.imageUrl, 500) } : {}),
        isActive: Boolean(body.isActive),
        sortOrder: Math.max(0, Math.min(100, Number(body.sortOrder) || 1)),
        updatedAt: now,
      };
      return true;
    });
    if (!updated) {
      res.status(404).json({ error: 'Offer not found.' });
      return;
    }
    res.json({ id: targetId });
  });

  app.delete('/api/admin/offers/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    await withDbMutation((db) => {
      db.offers = db.offers.filter((o) => o.id !== targetId);
    });
    res.json({ ok: true });
  });

  // Showrooms CRUD
  app.post('/api/admin/showrooms', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const facilityType = VALID_FACILITY_TYPES.has(body.facilityType as FacilityType)
      ? (body.facilityType as FacilityType)
      : 'Showroom';
    const showroom: Showroom = {
      id: makeSafeId('showroom', `${clampString(body.city, 30)}-${clampString(body.name, 40)}`),
      name: clampString(body.name, 120),
      city: clampString(body.city, 60),
      province: clampString(body.province, 60),
      facilityType,
      address: clampString(body.address, 200),
      phone: clampString(body.phone, 50),
      email: clampString(body.email, 100),
      hours: clampString(body.hours, 100),
      contactPerson: clampString(body.contactPerson, 80),
      lat: Number.isFinite(lat) && lat >= 25 && lat <= 31.5 ? lat : 27.7172,
      lng: Number.isFinite(lng) && lng >= 79 && lng <= 89.5 ? lng : 85.324,
      isActive: Boolean(body.isActive),
      sortOrder: Math.max(0, Math.min(100, Number(body.sortOrder) || 1)),
      createdAt: now,
      updatedAt: now,
    };
    await withDbMutation((db) => {
      db.showrooms.push(showroom);
    });
    res.status(201).json({ id: showroom.id });
  });

  app.put('/api/admin/showrooms/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    const body = (req.body || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const facilityType = VALID_FACILITY_TYPES.has(body.facilityType as FacilityType)
      ? (body.facilityType as FacilityType)
      : 'Showroom';
    const updated = await withDbMutation((db) => {
      const idx = db.showrooms.findIndex((s) => s.id === targetId);
      if (idx === -1) return false;
      db.showrooms[idx] = {
        ...db.showrooms[idx],
        name: clampString(body.name, 120),
        city: clampString(body.city, 60),
        province: clampString(body.province, 60),
        facilityType,
        address: clampString(body.address, 200),
        phone: clampString(body.phone, 50),
        email: clampString(body.email, 100),
        hours: clampString(body.hours, 100),
        contactPerson: clampString(body.contactPerson, 80),
        lat: Number.isFinite(lat) && lat >= 25 && lat <= 31.5 ? lat : 27.7172,
        lng: Number.isFinite(lng) && lng >= 79 && lng <= 89.5 ? lng : 85.324,
        isActive: Boolean(body.isActive),
        sortOrder: Math.max(0, Math.min(100, Number(body.sortOrder) || 1)),
        updatedAt: now,
      };
      return true;
    });
    if (!updated) {
      res.status(404).json({ error: 'Showroom not found.' });
      return;
    }
    res.json({ id: targetId });
  });

  app.delete('/api/admin/showrooms/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    await withDbMutation((db) => {
      db.showrooms = db.showrooms.filter((s) => s.id !== targetId);
    });
    res.json({ ok: true });
  });

  // Site Settings
  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawRobots = clampString(body.robotsDirective || 'index, follow', 60);
    const allowedRobots = new Set([
      'index, follow',
      'noindex, nofollow',
      'index, nofollow',
      'noindex, follow',
    ]);
    const rawThemeColor = clampString(body.themeColor || '#05141F', 20);
    const themeColor = /^#[0-9a-fA-F]{3,8}$/.test(rawThemeColor) ? rawThemeColor : '#05141F';

    const settings: SiteSettings = {
      brandName: clampString(body.brandName, 60),
      tagline: clampString(body.tagline, 100),
      distributorName: clampString(body.distributorName, 120),
      hotline: clampString(body.hotline, 40),
      ntcTollFree: clampString(body.ntcTollFree || '1810-5000-123', 40),
      ncellTollFree: clampString(body.ncellTollFree || '980-1571-037', 40),
      supportEmail: clampString(body.supportEmail, 100),
      headquarters: clampString(body.headquarters, 200),
      announcementEnabled: Boolean(body.announcementEnabled),
      announcementText: clampString(body.announcementText, 180),
      evWarrantyHighlight: clampString(body.evWarrantyHighlight, 120),
      faviconUrl: clampString(body.faviconUrl || '', 500),
      seoTitle: clampString(body.seoTitle || '', 120),
      seoDescription: clampString(body.seoDescription || '', 320),
      seoKeywords: clampString(body.seoKeywords || '', 400),
      ogImageUrl: clampString(body.ogImageUrl || '', 500),
      canonicalUrl: clampString(body.canonicalUrl || '', 300),
      robotsDirective: allowedRobots.has(rawRobots) ? rawRobots : 'index, follow',
      twitterHandle: clampString(body.twitterHandle || '', 60),
      googleSiteVerification: clampString(body.googleSiteVerification || '', 160),
      themeColor,
      seeded: Boolean(body.seeded),
      updatedAt: new Date().toISOString(),
    };
    await withDbMutation((db) => {
      db.settings = settings;
    });
    res.json({ ok: true });
  });

  // Site Content
  app.put('/api/admin/site-content', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Partial<CmsSiteContent>;
    const merged = mergeSiteContent(body);
    merged.updatedAt = new Date().toISOString();
    await withDbMutation((db) => {
      db.siteContent = merged;
    });
    res.json({ ok: true });
  });

  // Bookings Admin Management
  app.put('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    const body = (req.body || {}) as Record<string, unknown>;
    const status = VALID_BOOKING_STATUSES.has(body.status as BookingStatus)
      ? (body.status as BookingStatus)
      : 'new';
    const updated = await withDbMutation((db) => {
      const idx = db.bookings.findIndex((b) => b.id === targetId);
      if (idx === -1) return false;
      db.bookings[idx] = {
        ...db.bookings[idx],
        status,
        adminNotes: clampString(body.adminNotes, 600),
        preferredDate: clampString(body.preferredDate, 30),
        showroomName: clampString(body.showroomName, 120),
        updatedAt: new Date().toISOString(),
      };
      return true;
    });
    if (!updated) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
    const targetId = String(req.params.id ?? '');
    await withDbMutation((db) => {
      db.bookings = db.bookings.filter((b) => b.id !== targetId);
    });
    res.json({ ok: true });
  });

  // CMS Media Library List & Delete
  app.get('/api/admin/media', requireAdmin, (_req, res) => {
    try {
      res.json({ items: listMediaAssets() });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to list media.' });
    }
  });

  app.delete('/api/admin/media/:mediaId', requireAdmin, (req, res) => {
    const mediaId = String(req.params.mediaId ?? '');
    if (!DOC_ID_REGEX.test(mediaId) || mediaId.length > 128) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }
    const deleted = deleteMediaAsset(mediaId);
    if (!deleted) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // CMS Media Upload (Images, Icons, PDFs, Videos, Fonts)
  app.post('/api/admin/media', requireAdmin, (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const saved = saveMediaAsset({
        kind: body.kind as CmsMediaKind,
        fileName: String(body.fileName ?? 'upload'),
        mimeType: String(body.mimeType ?? 'application/octet-stream'),
        dataUrl: String(body.dataUrl ?? ''),
      });
      res.status(201).json(saved);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Media upload failed.' });
    }
  });

  // Raw binary streaming upload for videos, PDFs, unlimited-size fonts, and icons
  app.post('/api/admin/media/upload', requireAdmin, async (req, res) => {
    try {
      const kind = clampString(req.headers['x-media-kind'] || 'vehicle_photo', 32) as CmsMediaKind;
      const rawHeaderName = String(req.headers['x-media-filename'] ?? 'upload.bin');
      let decodedName = rawHeaderName;
      try {
        decodedName = decodeURIComponent(rawHeaderName);
      } catch {
        decodedName = rawHeaderName;
      }
      const saved = await saveRawMediaStream(kind, decodedName, req);
      res.status(201).json(saved);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Media upload failed.' });
    }
  });

  // Unlimited-size raw binary font streaming upload (.woff2, .woff, .ttf, .otf)
  app.post('/api/admin/media/font', requireAdmin, async (req, res) => {
    try {
      const rawHeaderName = String(req.headers['x-font-filename'] ?? 'custom-font.woff2');
      let decodedName = rawHeaderName;
      try {
        decodedName = decodeURIComponent(rawHeaderName);
      } catch {
        decodedName = rawHeaderName;
      }
      const saved = await saveRawFontStream(decodedName, req);
      res.status(201).json(saved);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Font upload failed.' });
    }
  });

  // Admin Accounts Management (Super Admin only)
  app.post('/api/admin/users', requireAdmin, requireSuperAdmin, async (req, res) => {
    try {
      const email = normalizeEmail(String(req.body?.email ?? ''));
      const displayName = clampString(req.body?.displayName, 80);
      const password = String(req.body?.password ?? '');
      const role: AdminRole = req.body?.role === 'super_admin' ? 'super_admin' : 'cms_editor';

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      if (displayName.length < 2) {
        res.status(400).json({ error: 'Enter a display name (at least 2 characters).' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const created = await withDbMutation((db) => {
        if (db.admins.some((a) => normalizeEmail(a.email) === email)) {
          throw new Error('An admin account with this email already exists.');
        }
        const record = {
          id: makeSafeId('admin', email.split('@')[0]),
          email,
          displayName,
          role,
          passwordHash: hashPassword(password),
          createdAt: new Date().toISOString(),
        };
        db.admins.push(record);
        return sanitizeAdminRecord(record);
      });

      res.status(201).json({ admin: created });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to create admin account.',
      });
    }
  });

  app.delete(
    '/api/admin/users/:id',
    requireAdmin,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      const targetId = String(req.params.id ?? '');
      if (req.adminUser?.id === targetId) {
        res.status(400).json({ error: 'You cannot delete the account you are currently signed into.' });
        return;
      }

      try {
        await withDbMutation((db) => {
          const remaining = db.admins.filter((a) => a.id !== targetId);
          if (!isEnvAdminConfigured() && remaining.length === 0) {
            throw new Error('Cannot remove the last remaining administrator account.');
          }
          db.admins = remaining;
        });
        res.json({ ok: true });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to remove admin account.',
        });
      }
    },
  );

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ============================================================================
  // Dynamic Favicon & SEO Head Injection Helper (Dev + Prod)
  // ============================================================================
  const escapeHtmlAttr = (val: string): string =>
    val
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const resolvePublicMediaUrl = (rawRef: string | undefined, origin: string): string => {
    const trimmed = String(rawRef || '').trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('cms-media://')) {
      const id = trimmed.slice('cms-media://'.length).trim();
      if (!id) return '';
      return `${origin}/api/media/${encodeURIComponent(id)}/raw`;
    }
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
      return trimmed;
    }
    if (trimmed.startsWith('/')) {
      return `${origin}${trimmed}`;
    }
    return trimmed;
  };

  const injectSeoIntoHtml = (rawHtml: string, req: Request): string => {
    const db = getDbSnapshot();
    const s = db.settings;
    const configuredAppUrl = String(process.env.APP_URL || '').replace(/\/+$/, '');
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
    const origin = configuredAppUrl || (host ? `${proto}://${host}` : '');

    const title = (s.seoTitle || `${s.brandName} — ${s.tagline}`).trim();
    const description = (
      s.seoDescription ||
      `Explore ${s.brandName}'s official vehicle lineup, EMI calculator, authorized showrooms, and online test drive booking.`
    ).trim();
    const keywords = (s.seoKeywords || '').trim();
    const robots = (s.robotsDirective || 'index, follow').trim();
    const themeColor = (s.themeColor || '#05141F').trim();
    const faviconHref = resolvePublicMediaUrl(s.faviconUrl, '');
    const ogImageAbs = resolvePublicMediaUrl(s.ogImageUrl, origin);
    const cleanReqPath = (req.path || '/').replace(/\/+$/, '') || '/';
    const baseCanonical = (s.canonicalUrl || '').trim().replace(/\/+$/, '') || origin;
    const canonicalFull = baseCanonical
      ? `${baseCanonical}${cleanReqPath === '/' ? '/' : cleanReqPath}`
      : '';
    const twitterHandle = (s.twitterHandle || '').trim();
    const gsc = (s.googleSiteVerification || '').trim();

    const jsonLdPayload = {
      '@context': 'https://schema.org',
      '@type': 'AutoDealer',
      name: s.brandName || 'Kia Nepal',
      legalName: s.distributorName || 'Continental Trading Enterprises Pvt. Ltd.',
      description,
      url: baseCanonical || undefined,
      telephone: s.hotline || undefined,
      email: s.supportEmail || undefined,
      address: s.headquarters
        ? {
            '@type': 'PostalAddress',
            streetAddress: s.headquarters,
            addressCountry: 'NP',
          }
        : undefined,
      image: ogImageAbs || undefined,
    };

    const headLines: string[] = [
      `<title>${escapeHtmlAttr(title)}</title>`,
      `<meta name="description" content="${escapeHtmlAttr(description)}" />`,
      keywords ? `<meta name="keywords" content="${escapeHtmlAttr(keywords)}" />` : '',
      `<meta name="robots" content="${escapeHtmlAttr(robots)}" />`,
      `<meta name="theme-color" content="${escapeHtmlAttr(themeColor)}" />`,
      gsc ? `<meta name="google-site-verification" content="${escapeHtmlAttr(gsc)}" />` : '',
      canonicalFull ? `<link rel="canonical" href="${escapeHtmlAttr(canonicalFull)}" />` : '',
      faviconHref
        ? `<link rel="icon" href="${escapeHtmlAttr(faviconHref)}" />`
        : '',
      faviconHref
        ? `<link rel="apple-touch-icon" href="${escapeHtmlAttr(faviconHref)}" />`
        : '',
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="${escapeHtmlAttr(s.brandName || 'Kia Nepal')}" />`,
      `<meta property="og:title" content="${escapeHtmlAttr(title)}" />`,
      `<meta property="og:description" content="${escapeHtmlAttr(description)}" />`,
      canonicalFull ? `<meta property="og:url" content="${escapeHtmlAttr(canonicalFull)}" />` : '',
      ogImageAbs ? `<meta property="og:image" content="${escapeHtmlAttr(ogImageAbs)}" />` : '',
      `<meta name="twitter:card" content="${ogImageAbs ? 'summary_large_image' : 'summary'}" />`,
      `<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`,
      `<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`,
      ogImageAbs ? `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageAbs)}" />` : '',
      twitterHandle ? `<meta name="twitter:site" content="${escapeHtmlAttr(twitterHandle)}" />` : '',
      `<script type="application/ld+json" id="kia-cms-jsonld">${JSON.stringify(jsonLdPayload).replace(/</g, '\\u003c')}</script>`,
    ].filter(Boolean);

    // Strip static placeholder title/og/description/twitter tags in index.html so there are no duplicates
    const cleaned = rawHtml
      .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
      .replace(/<meta\s+name="(?:description|keywords|robots|theme-color|google-site-verification|twitter:[^"]+)"[^>]*\/?>\s*/gi, '')
      .replace(/<meta\s+property="og:[^"]+"[^>]*\/?>\s*/gi, '')
      .replace(/<link\s+rel="(?:canonical|icon|shortcut icon|apple-touch-icon)"[^>]*\/?>\s*/gi, '')
      .replace(/<script\s+type="application\/ld\+json"[^>]*id="kia-cms-jsonld"[^>]*>[\s\S]*?<\/script>\s*/gi, '');

    return cleaned.replace(/<\/head>/i, `    ${headLines.join('\n    ')}\n  </head>`);
  };

  // Serve /favicon.ico dynamically from uploaded CMS favicon when configured
  app.get('/favicon.ico', (_req, res) => {
    const fav = String(getDbSnapshot().settings.faviconUrl || '').trim();
    if (fav.startsWith('cms-media://')) {
      const id = fav.slice('cms-media://'.length).trim();
      if (id) {
        res.redirect(302, `/api/media/${encodeURIComponent(id)}/raw`);
        return;
      }
    } else if (/^https?:\/\//i.test(fav)) {
      res.redirect(302, fav);
      return;
    }
    res.status(204).end();
  });

  // ============================================================================
  // Frontend Serving: Vite Middleware in Dev, Static dist/ in Production
  // ============================================================================
  const isProd =
    process.env.NODE_ENV === 'production' || process.env.PASSENGER_APP_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexHtmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexHtmlPath, 'utf8');
        const withSeo = injectSeoIntoHtml(template, req);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withSeo);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '7d',
      }),
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        const raw = fs.readFileSync(indexHtml, 'utf8');
        res
          .status(200)
          .set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
          .end(injectSeoIntoHtml(raw, req));
      } else {
        res.status(503).send('Build output not found. Run "npm run build" first.');
      }
    });
  }

  const rawPort = process.env.PORT;
  const parsedPort = rawPort ? Number(rawPort) : 3000;
  if (rawPort && Number.isNaN(parsedPort)) {
    // Phusion Passenger / Unix socket mode
    app.listen(rawPort, () => {
      console.log(`Lavish Mobility server listening on socket ${rawPort} (${isProd ? 'production' : 'development'})`);
    });
  } else {
    const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
    app.listen(port, '0.0.0.0', () => {
      console.log(`Lavish Mobility server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`);
    });
  }
}

void startServer();
