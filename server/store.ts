import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_OFFERS,
  DEFAULT_SHOWROOMS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_VEHICLES,
} from '../src/data/defaultCatalog.ts';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from '../src/data/siteContentDefaults.ts';
import { resolveVariantCard, resolveVehicleContent } from '../src/data/vehicleRichData.ts';
import {
  DOC_ID_REGEX,
  slugify,
  type AdminRole,
  type AdminUser,
  type Booking,
  type CmsMediaAsset,
  type CmsMediaKind,
  type CmsMediaListItem,
  type CmsSiteContent,
  type HeroSlide,
  type Offer,
  type Showroom,
  type SiteSettings,
  type Vehicle,
} from '../src/types/cms.ts';

export interface StoredAdminRecord {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  passwordHash: string;
  createdAt: string;
}

export interface CmsDatabase {
  vehicles: Vehicle[];
  heroSlides: HeroSlide[];
  offers: Offer[];
  showrooms: Showroom[];
  bookings: Booking[];
  admins: StoredAdminRecord[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'cms-db.json');
const MEDIA_DIR = path.resolve(DATA_DIR, 'media');

const ALLOWED_MEDIA_KINDS = new Set<CmsMediaKind>([
  'hero',
  'vehicle_3d',
  'vehicle_photo',
  'logo',
  'font',
  'pdf',
  'video',
  'icon',
]);

const ALLOWED_DATA_URL_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
  'data:image/gif;base64,',
  'data:image/svg+xml;base64,',
  'data:image/x-icon;base64,',
  'data:image/vnd.microsoft.icon;base64,',
  'data:application/pdf;base64,',
  'data:font/woff2;base64,',
  'data:font/woff;base64,',
  'data:font/ttf;base64,',
  'data:font/otf;base64,',
  'data:application/font-woff2;base64,',
  'data:application/font-woff;base64,',
  'data:application/x-font-ttf;base64,',
  'data:application/x-font-otf;base64,',
  'data:application/octet-stream;base64,',
];

function ensureStorageDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

function writeJsonAtomically(filePath: string, payload: unknown): void {
  ensureStorageDirs();
  const tmpPath = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(6).toString('hex')}`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function buildSeededCatalog(): Pick<
  CmsDatabase,
  'vehicles' | 'heroSlides' | 'offers' | 'showrooms' | 'settings' | 'siteContent'
> {
  const now = new Date().toISOString();
  const vehicles: Vehicle[] = DEFAULT_VEHICLES.map((v) => {
    const resolved = resolveVehicleContent(v);
    const enrichedVariants = v.variants.map((variant, idx) => {
      const card = resolveVariantCard(v, idx);
      return {
        ...variant,
        colors: card.colors,
        features: card.features,
        specsButtonLabel: card.specsButtonLabel,
        specOverrides: variant.specOverrides || [],
      };
    });
    return {
      ...v,
      ...resolved,
      variants: enrichedVariants,
      createdAt: now,
      updatedAt: now,
    };
  });

  const heroSlides: HeroSlide[] = DEFAULT_HERO_SLIDES.map((s) => ({
    ...s,
    createdAt: now,
    updatedAt: now,
  }));

  const offers: Offer[] = DEFAULT_OFFERS.map((o) => ({
    ...o,
    createdAt: now,
    updatedAt: now,
  }));

  const showrooms: Showroom[] = DEFAULT_SHOWROOMS.map((sh) => ({
    ...sh,
    createdAt: now,
    updatedAt: now,
  }));

  const settings: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    seeded: true,
    updatedAt: now,
  };

  const siteContent: CmsSiteContent = {
    ...structuredClone(DEFAULT_SITE_CONTENT),
    updatedAt: now,
  };

  return { vehicles, heroSlides, offers, showrooms, settings, siteContent };
}

function loadOrInitDbSync(): CmsDatabase {
  ensureStorageDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seeded = buildSeededCatalog();
    const initialDb: CmsDatabase = {
      ...seeded,
      bookings: [],
      admins: [],
    };
    writeJsonAtomically(DB_PATH, initialDb);
    return initialDb;
  }

  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    const seeded = buildSeededCatalog();
    return {
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : seeded.vehicles,
      heroSlides: Array.isArray(parsed.heroSlides) ? parsed.heroSlides : seeded.heroSlides,
      offers: Array.isArray(parsed.offers) ? parsed.offers : seeded.offers,
      showrooms: Array.isArray(parsed.showrooms) ? parsed.showrooms : seeded.showrooms,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      settings: parsed.settings
        ? { ...DEFAULT_SITE_SETTINGS, ...parsed.settings }
        : seeded.settings,
      siteContent: mergeSiteContent(parsed.siteContent),
    };
  } catch (err) {
    console.error('Failed to parse cms-db.json; falling back to seeded defaults:', err);
    const seeded = buildSeededCatalog();
    return {
      ...seeded,
      bookings: [],
      admins: [],
    };
  }
}

let cachedDb: CmsDatabase | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

export function getDbSnapshot(): CmsDatabase {
  if (!cachedDb) {
    cachedDb = loadOrInitDbSync();
  }
  return cachedDb;
}

export function withDbMutation<T>(mutator: (db: CmsDatabase) => T | Promise<T>): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = getDbSnapshot();
    const result = await mutator(db);
    writeJsonAtomically(DB_PATH, db);
    return result;
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function sanitizeAdminRecord(record: StoredAdminRecord): AdminUser {
  return {
    id: record.id,
    email: record.email,
    displayName: record.displayName,
    role: record.role,
    createdAt: record.createdAt,
  };
}

export function makeSafeId(prefix: string, raw?: string): string {
  const cleaned = (raw ? slugify(raw) : '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);
  const candidate =
    cleaned && DOC_ID_REGEX.test(cleaned)
      ? cleaned
      : `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  return candidate.slice(0, 128);
}

const ALLOWED_EXTENSIONS_BY_KIND: Record<CmsMediaKind, Record<string, string>> = {
  font: {
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
  },
  pdf: {
    '.pdf': 'application/pdf',
  },
  video: {
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.m4v': 'video/mp4',
    '.ogv': 'video/ogg',
    '.ogg': 'video/ogg',
  },
  icon: {
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
  },
  logo: {
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
  },
  hero: {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  },
  vehicle_photo: {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  },
  vehicle_3d: {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  },
};

const MAX_STREAM_BYTES_BY_KIND: Partial<Record<CmsMediaKind, number>> = {
  // No size limit for font per user instruction
  pdf: 100 * 1024 * 1024,
  video: 250 * 1024 * 1024,
  icon: 10 * 1024 * 1024,
  logo: 15 * 1024 * 1024,
  hero: 30 * 1024 * 1024,
  vehicle_photo: 30 * 1024 * 1024,
  vehicle_3d: 30 * 1024 * 1024,
};

function resolveConfinedMediaPath(mediaId: string): string | null {
  if (!mediaId || mediaId.length > 128 || !DOC_ID_REGEX.test(mediaId)) {
    return null;
  }
  ensureStorageDirs();
  const targetPath = path.resolve(MEDIA_DIR, `${mediaId}.json`);
  if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
    return null;
  }
  return targetPath;
}

function resolveConfinedBinaryPath(fileName: string): string | null {
  if (!fileName || fileName.includes('/') || fileName.includes('\\') || fileName.includes('..')) {
    return null;
  }
  ensureStorageDirs();
  const targetPath = path.resolve(MEDIA_DIR, fileName);
  if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
    return null;
  }
  return targetPath;
}

export function saveMediaAsset(input: {
  kind: CmsMediaKind;
  fileName: string;
  mimeType: string;
  dataUrl: string;
}): { mediaId: string; mediaRef: string; fileName: string; mimeType: string; dataUrl: string } {
  if (!ALLOWED_MEDIA_KINDS.has(input.kind)) {
    throw new Error('Unsupported media asset kind.');
  }
  const dataUrl = String(input.dataUrl ?? '').trim();
  if (dataUrl.length === 0) {
    throw new Error('Uploaded file payload is empty.');
  }
  if (input.kind !== 'font' && dataUrl.length > 5_000_000) {
    throw new Error('Uploaded image exceeds maximum allowed payload size.');
  }
  const lower = dataUrl.toLowerCase();
  const hasAllowedPrefix = ALLOWED_DATA_URL_PREFIXES.some((prefix) => lower.startsWith(prefix));
  if (!hasAllowedPrefix) {
    throw new Error('Unsupported file format. Upload a PNG, JPG, WebP, SVG, WOFF2, TTF, or OTF file.');
  }

  const fileName = String(input.fileName ?? 'upload').trim().slice(0, 100);
  const mimeType = String(input.mimeType ?? 'application/octet-stream').trim().slice(0, 60);
  const mediaId = makeSafeId(
    `media-${input.kind}`,
    `${input.kind}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
  );
  const targetPath = resolveConfinedMediaPath(mediaId);
  if (!targetPath) {
    throw new Error('Invalid media identifier.');
  }

  const now = new Date().toISOString();
  const approxBytes = Math.round((dataUrl.length * 3) / 4);
  const asset: CmsMediaAsset = {
    id: mediaId,
    kind: input.kind,
    fileName,
    mimeType,
    dataUrl,
    sizeBytes: approxBytes,
    createdAt: now,
    updatedAt: now,
  };
  writeJsonAtomically(targetPath, asset);

  return {
    mediaId,
    mediaRef: `cms-media://${mediaId}`,
    fileName,
    mimeType,
    dataUrl,
  };
}

export async function saveRawMediaStream(
  kind: CmsMediaKind,
  rawOriginalFileName: string,
  stream: NodeJS.ReadableStream,
): Promise<{
  mediaId: string;
  mediaRef: string;
  kind: CmsMediaKind;
  fileName: string;
  mimeType: string;
  rawUrl: string;
  sizeBytes: number;
}> {
  if (!ALLOWED_MEDIA_KINDS.has(kind)) {
    throw new Error('Unsupported media kind.');
  }

  const fallbackName =
    kind === 'font'
      ? 'custom-font.woff2'
      : kind === 'pdf'
        ? 'brochure.pdf'
        : kind === 'video'
          ? 'video.mp4'
          : 'upload.png';

  const safeName =
    String(rawOriginalFileName || fallbackName)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 100) || fallbackName;
  const ext = path.extname(safeName).toLowerCase();
  const allowedExts = ALLOWED_EXTENSIONS_BY_KIND[kind];
  const mimeType = allowedExts?.[ext];
  if (!mimeType) {
    const allowedList = Object.keys(allowedExts || {}).join(', ');
    throw new Error(`Unsupported file format for ${kind}. Allowed extensions: ${allowedList}.`);
  }

  const mediaId = makeSafeId(
    `media-${kind}`,
    `${kind}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
  );
  const rawFileName = `${mediaId}${ext}`;
  const binaryPath = resolveConfinedBinaryPath(rawFileName);
  const metaPath = resolveConfinedMediaPath(mediaId);
  if (!binaryPath || !metaPath) {
    throw new Error('Invalid media identifier.');
  }

  const tmpBinaryPath = `${binaryPath}.tmp.${process.pid}.${crypto.randomBytes(6).toString('hex')}`;
  const maxBytes = MAX_STREAM_BYTES_BY_KIND[kind];
  let sizeBytes = 0;

  try {
    await new Promise<void>((resolve, reject) => {
      const ws = fs.createWriteStream(tmpBinaryPath);
      let rejected = false;
      const fail = (err: Error) => {
        if (rejected) return;
        rejected = true;
        ws.destroy();
        reject(err);
      };
      stream.on('data', (chunk: Buffer | string) => {
        sizeBytes += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk);
        if (typeof maxBytes === 'number' && sizeBytes > maxBytes) {
          fail(new Error(`File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit for ${kind}.`));
        }
      });
      stream.on('error', (err) => fail(err instanceof Error ? err : new Error('Upload stream failed.')));
      ws.on('error', (err) => fail(err instanceof Error ? err : new Error('Disk write failed.')));
      ws.on('finish', () => {
        if (!rejected) resolve();
      });
      stream.pipe(ws);
    });

    if (sizeBytes === 0) {
      throw new Error('Uploaded file is empty.');
    }

    fs.renameSync(tmpBinaryPath, binaryPath);

    const now = new Date().toISOString();
    const asset: CmsMediaAsset = {
      id: mediaId,
      kind,
      fileName: safeName,
      mimeType,
      dataUrl: '',
      rawFileName,
      sizeBytes,
      createdAt: now,
      updatedAt: now,
    };
    writeJsonAtomically(metaPath, asset);

    return {
      mediaId,
      mediaRef: `cms-media://${mediaId}`,
      kind,
      fileName: safeName,
      mimeType,
      rawUrl: `/api/media/${encodeURIComponent(mediaId)}/raw`,
      sizeBytes,
    };
  } catch (err) {
    if (fs.existsSync(tmpBinaryPath)) {
      try {
        fs.unlinkSync(tmpBinaryPath);
      } catch {
        // Ignore cleanup failure
      }
    }
    throw err;
  }
}

export async function saveRawFontStream(
  rawOriginalFileName: string,
  stream: NodeJS.ReadableStream,
) {
  return saveRawMediaStream('font', rawOriginalFileName, stream);
}

export function readMediaAsset(mediaId: string): CmsMediaAsset | null {
  const targetPath = resolveConfinedMediaPath(mediaId);
  if (!targetPath || !fs.existsSync(targetPath)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(targetPath, 'utf8');
    return JSON.parse(raw) as CmsMediaAsset;
  } catch {
    return null;
  }
}

export function readMediaBinary(
  mediaId: string,
): { filePath?: string; buffer?: Buffer; mimeType: string; fileName: string } | null {
  const asset = readMediaAsset(mediaId);
  if (!asset) {
    return null;
  }
  if (asset.rawFileName) {
    const binaryPath = resolveConfinedBinaryPath(asset.rawFileName);
    if (!binaryPath || !fs.existsSync(binaryPath)) {
      return null;
    }
    return {
      filePath: binaryPath,
      mimeType: asset.mimeType || 'application/octet-stream',
      fileName: asset.fileName || asset.rawFileName,
    };
  }
  if (asset.dataUrl && asset.dataUrl.includes(',')) {
    const base64Part = asset.dataUrl.slice(asset.dataUrl.indexOf(',') + 1);
    return {
      buffer: Buffer.from(base64Part, 'base64'),
      mimeType: asset.mimeType || 'application/octet-stream',
      fileName: asset.fileName || `${asset.id}.bin`,
    };
  }
  return null;
}

export function listMediaAssets(): CmsMediaListItem[] {
  ensureStorageDirs();
  const entries = fs.readdirSync(MEDIA_DIR);
  const items: CmsMediaListItem[] = [];

  for (const name of entries) {
    if (!name.endsWith('.json')) continue;
    const mediaId = name.slice(0, -'.json'.length);
    const asset = readMediaAsset(mediaId);
    if (!asset) continue;

    let sizeBytes = typeof asset.sizeBytes === 'number' ? asset.sizeBytes : 0;
    if (!sizeBytes) {
      if (asset.rawFileName) {
        const bp = resolveConfinedBinaryPath(asset.rawFileName);
        if (bp && fs.existsSync(bp)) {
          try {
            sizeBytes = fs.statSync(bp).size;
          } catch {
            sizeBytes = 0;
          }
        }
      } else if (asset.dataUrl) {
        sizeBytes = Math.round((asset.dataUrl.length * 3) / 4);
      }
    }

    items.push({
      id: asset.id,
      mediaRef: `cms-media://${asset.id}`,
      kind: asset.kind,
      fileName: asset.fileName || asset.id,
      mimeType: asset.mimeType || 'application/octet-stream',
      url: `/api/media/${encodeURIComponent(asset.id)}/raw`,
      sizeBytes,
      createdAt: typeof asset.createdAt === 'string' ? asset.createdAt : new Date(0).toISOString(),
    });
  }

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function deleteMediaAsset(mediaId: string): boolean {
  const asset = readMediaAsset(mediaId);
  const metaPath = resolveConfinedMediaPath(mediaId);
  if (!asset || !metaPath) {
    return false;
  }

  if (asset.rawFileName) {
    const binaryPath = resolveConfinedBinaryPath(asset.rawFileName);
    if (binaryPath && fs.existsSync(binaryPath)) {
      try {
        fs.unlinkSync(binaryPath);
      } catch {
        // Ignore
      }
    }
  }

  if (fs.existsSync(metaPath)) {
    fs.unlinkSync(metaPath);
    return true;
  }
  return false;
}
