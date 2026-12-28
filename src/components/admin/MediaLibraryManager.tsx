import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { deleteCmsMedia, listCmsMedia, uploadCmsMedia } from '../../lib/cmsService';
import { CmsMediaKind, CmsMediaListItem } from '../../types/cms';
import { useResolvedMediaUrl } from '../KiaLogo';

export type MediaFilterGroup = 'all' | 'image' | 'video' | 'pdf' | 'icon' | 'font';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inferKindFromFile(file: File, preferredKind?: CmsMediaKind): CmsMediaKind {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
  if (
    file.type.startsWith('video/') ||
    name.endsWith('.mp4') ||
    name.endsWith('.webm') ||
    name.endsWith('.mov') ||
    name.endsWith('.m4v') ||
    name.endsWith('.ogg')
  ) {
    return 'video';
  }
  if (
    name.endsWith('.woff2') ||
    name.endsWith('.woff') ||
    name.endsWith('.ttf') ||
    name.endsWith('.otf')
  ) {
    return 'font';
  }
  if (preferredKind) return preferredKind;
  if (name.endsWith('.svg') || name.endsWith('.ico')) return 'icon';
  return 'vehicle_photo';
}

function matchesFilterGroup(item: CmsMediaListItem, group: MediaFilterGroup): boolean {
  if (group === 'all') return true;
  if (group === 'image') {
    return (
      item.kind === 'hero' ||
      item.kind === 'vehicle_photo' ||
      item.kind === 'vehicle_3d' ||
      item.kind === 'logo' ||
      item.kind === 'icon' ||
      item.mimeType.startsWith('image/')
    );
  }
  if (group === 'video') return item.kind === 'video' || item.mimeType.startsWith('video/');
  if (group === 'pdf') return item.kind === 'pdf' || item.mimeType === 'application/pdf';
  if (group === 'icon') return item.kind === 'icon' || item.kind === 'logo';
  if (group === 'font') return item.kind === 'font';
  return true;
}

export function getAcceptForMediaKind(kind: CmsMediaKind | 'any'): string {
  switch (kind) {
    case 'pdf':
      return '.pdf,application/pdf';
    case 'video':
      return '.mp4,.webm,.mov,.m4v,.ogg,video/*';
    case 'font':
      return '.woff2,.woff,.ttf,.otf';
    case 'icon':
    case 'logo':
      return '.svg,.png,.webp,.jpg,.jpeg,.ico,image/*';
    case 'any':
      return 'image/*,video/*,.pdf,.woff2,.woff,.ttf,.otf,.svg,.ico';
    default:
      return 'image/*';
  }
}

interface MediaLibraryManagerProps {
  mode?: 'full' | 'picker';
  initialFilter?: MediaFilterGroup;
  preferredUploadKind?: CmsMediaKind;
  onSelect?: (item: CmsMediaListItem) => void;
  onClose?: () => void;
}

export const MediaLibraryManager: React.FC<MediaLibraryManagerProps> = ({
  mode = 'full',
  initialFilter = 'all',
  preferredUploadKind,
  onSelect,
  onClose,
}) => {
  const [items, setItems] = useState<CmsMediaListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<MediaFilterGroup>(initialFilter);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadKindOverride, setUploadKindOverride] = useState<'auto' | CmsMediaKind>(
    preferredUploadKind || 'auto',
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listCmsMedia();
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load media library.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    let lastUploadedRef = '';
    try {
      for (const file of Array.from(files)) {
        const targetKind =
          uploadKindOverride === 'auto'
            ? inferKindFromFile(file, preferredUploadKind)
            : uploadKindOverride;
        const uploaded = await uploadCmsMedia(file, targetKind);
        lastUploadedRef = uploaded.mediaRef;
      }
      const fresh = await listCmsMedia();
      setItems(fresh);
      if (mode === 'picker' && onSelect && lastUploadedRef) {
        const matched = fresh.find((i) => i.mediaRef === lastUploadedRef);
        if (matched) onSelect(matched);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (item: CmsMediaListItem) => {
    setError(null);
    try {
      await deleteCmsMedia(item.id);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete media file.');
    }
  };

  const handleCopy = async (item: CmsMediaListItem) => {
    try {
      await navigator.clipboard.writeText(item.mediaRef);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (!matchesFilterGroup(item, filter)) return false;
      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.kind.toLowerCase().includes(q) ||
        item.mimeType.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const filterTabs: { id: MediaFilterGroup; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'All Media', icon: FolderOpen },
    { id: 'image', label: 'Images', icon: ImageIcon },
    { id: 'video', label: 'Videos', icon: Film },
    { id: 'pdf', label: 'PDF Brochures', icon: FileText },
    { id: 'icon', label: 'Icons & Logos', icon: Sparkles },
    { id: 'font', label: 'Fonts', icon: Type },
  ];

  const acceptAttr =
    uploadKindOverride === 'auto'
      ? getAcceptForMediaKind(preferredUploadKind || 'any')
      : getAcceptForMediaKind(uploadKindOverride);

  return (
    <div className="bg-white border border-slate-200 flex flex-col">
      {/* Header & Upload Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-[#05141F]">
            {mode === 'picker' ? 'Select or Upload from Media Library' : 'WordPress-Style Media Library'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload and manage Images, Videos (MP4/WebM/MOV), PDF Brochures, Custom Icons/Logos, and Fonts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadKindOverride}
            onChange={(e) => setUploadKindOverride(e.target.value as 'auto' | CmsMediaKind)}
            className="h-9 px-2.5 text-xs border border-slate-300 bg-white text-[#05141F] focus:border-[#05141F] focus:outline-none"
            title="Upload file type"
          >
            <option value="auto">Auto-Detect Type</option>
            <option value="vehicle_photo">Image / Photo</option>
            <option value="hero">Hero / Banner Image</option>
            <option value="icon">Custom Icon (SVG/PNG)</option>
            <option value="logo">Brand Logo</option>
            <option value="video">Video (MP4/WebM/MOV)</option>
            <option value="pdf">PDF Brochure</option>
            <option value="font">Custom Font (.woff2/.ttf/.otf)</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            multiple={mode === 'full'}
            accept={acceptAttr}
            onChange={(e) => void handleUploadFiles(e.target.files)}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-semibold px-3.5 py-2 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload Media'}
          </button>

          <button
            type="button"
            onClick={() => void loadLibrary()}
            disabled={loading}
            className="p-2 border border-slate-200 text-slate-600 hover:border-[#05141F] hover:text-[#05141F]"
            title="Refresh library"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 border border-slate-200 text-slate-600 hover:border-[#05141F] hover:text-[#05141F]"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="px-4 sm:px-5 py-3 bg-[#F8F9FA] border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            const count = items.filter((i) => matchesFilterGroup(i, tab.id)).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#05141F] text-white'
                    : 'bg-white border border-slate-200 text-[#37434D] hover:text-[#05141F]'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
                <span className={`font-mono text-[10px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search uploaded files..."
            className="w-full h-8 pl-8 pr-3 text-xs border border-slate-300 bg-white focus:border-[#05141F] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-4 border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#BB162B] font-medium">
          {error}
        </div>
      )}

      {/* Media Grid */}
      <div className={`p-4 sm:p-5 ${mode === 'picker' ? 'max-h-[60vh] overflow-y-auto' : ''}`}>
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">Loading uploaded media files...</div>
        ) : filteredItems.length === 0 ? (
          <div className="py-14 text-center border border-dashed border-slate-300 bg-[#FAFAFA] px-4">
            <FolderOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-semibold text-[#05141F]">No media files found</p>
            <p className="mt-1 text-xs text-slate-500">
              Click &ldquo;Upload Media&rdquo; to upload images, videos, PDF brochures, icons, or fonts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map((item) => {
              const isVideo = item.kind === 'video' || item.mimeType.startsWith('video/');
              const isPdf = item.kind === 'pdf' || item.mimeType === 'application/pdf';
              const isFont = item.kind === 'font';
              const isIconOrLogo = item.kind === 'icon' || item.kind === 'logo';

              return (
                <div
                  key={item.id}
                  className="border border-slate-200 bg-white flex flex-col justify-between overflow-hidden group hover:border-[#05141F] transition-colors"
                >
                  {/* Visual Preview */}
                  <div
                    onClick={() => mode === 'picker' && onSelect?.(item)}
                    className={`aspect-[16/10] bg-[#F5F6F8] relative flex items-center justify-center overflow-hidden ${
                      mode === 'picker' ? 'cursor-pointer' : ''
                    }`}
                  >
                    {isVideo ? (
                      <video
                        src={item.url}
                        muted
                        playsInline
                        preload="metadata"
                        controls={mode === 'full'}
                        className="w-full h-full object-cover bg-black"
                      />
                    ) : isPdf ? (
                      <div className="flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-12 h-12 bg-[#BB162B]/10 text-[#BB162B] flex items-center justify-center">
                          <FileText className="w-6 h-6" />
                        </div>
                        <span className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#05141F]">
                          PDF Document
                        </span>
                      </div>
                    ) : isFont ? (
                      <div className="flex flex-col items-center justify-center p-4 text-center">
                        <span className="text-3xl font-bold text-[#05141F]">Aa</span>
                        <span className="mt-1 text-[10px] font-mono text-slate-500 uppercase">
                          Web Font
                        </span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.fileName}
                        loading="lazy"
                        className={
                          isIconOrLogo
                            ? 'max-h-[72%] max-w-[72%] object-contain p-3'
                            : 'w-full h-full object-cover'
                        }
                      />
                    )}

                    <span className="absolute top-2 left-2 bg-[#05141F]/85 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                      {item.kind.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Metadata & Actions */}
                  <div className="p-3 space-y-2 border-t border-slate-100">
                    <div>
                      <p className="text-xs font-semibold text-[#05141F] truncate" title={item.fileName}>
                        {item.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {formatBytes(item.sizeBytes)} · {item.mimeType.split('/')[1] || item.kind}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      {mode === 'picker' && onSelect ? (
                        <button
                          type="button"
                          onClick={() => onSelect(item)}
                          className="flex-1 bg-[#05141F] hover:bg-[#BB162B] text-white text-[11px] font-semibold py-1.5 px-2.5 transition-colors"
                        >
                          Use This File
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopy(item)}
                            className="flex-1 inline-flex items-center justify-center gap-1 border border-slate-200 hover:border-[#05141F] text-[11px] font-medium py-1.5 px-2 text-[#05141F]"
                            title="Copy CMS media reference"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Copy Ref
                              </>
                            )}
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 border border-slate-200 hover:border-[#05141F] text-slate-600 hover:text-[#05141F]"
                            title="Open raw file"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            className="p-1.5 border border-slate-200 hover:border-[#BB162B] text-slate-500 hover:text-[#BB162B]"
                            title="Delete file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

interface CmsMediaFieldProps {
  label?: string;
  value: string;
  onChange: (nextVal: string) => void;
  kind: CmsMediaKind;
  placeholder?: string;
  helperText?: string;
  compact?: boolean;
}

/**
 * Reusable WordPress-style Media Field:
 * Accepts URL, direct upload (Image / Icon / PDF / Video / Font), OR pick from Media Library modal.
 */
export const CmsMediaField: React.FC<CmsMediaFieldProps> = ({
  label,
  value,
  onChange,
  kind,
  placeholder,
  helperText,
  compact = false,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resolved = useResolvedMediaUrl(value);

  const filterGroup: MediaFilterGroup =
    kind === 'pdf'
      ? 'pdf'
      : kind === 'video'
        ? 'video'
        : kind === 'font'
          ? 'font'
          : kind === 'icon' || kind === 'logo'
            ? 'icon'
            : 'image';

  const handleDirectUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const uploaded = await uploadCmsMedia(file, kind);
      onChange(uploaded.mediaRef);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#37434D]">
          {label}
        </label>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            placeholder ||
            (kind === 'pdf'
              ? 'Upload PDF brochure or paste https://.../brochure.pdf'
              : kind === 'video'
                ? 'Upload MP4/WebM video or paste video URL'
                : kind === 'icon'
                  ? 'Upload SVG/PNG icon or paste URL'
                  : 'Upload image or paste URL')
          }
          className={`flex-1 min-w-[160px] ${
            compact ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-xs'
          } border border-slate-300 bg-white text-[#05141F] focus:border-[#05141F] focus:outline-none`}
        />
        <input
          ref={inputRef}
          type="file"
          accept={getAcceptForMediaKind(kind)}
          onChange={(e) => void handleDirectUpload(e.target.files?.[0])}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className={`inline-flex items-center gap-1 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white font-semibold transition-colors whitespace-nowrap ${
            compact ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className={`inline-flex items-center gap-1 border border-slate-300 hover:border-[#05141F] bg-white text-[#05141F] font-semibold transition-colors whitespace-nowrap ${
            compact ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Library
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear"
            className={`${
              compact ? 'h-8 w-8' : 'h-9 w-9'
            } inline-flex items-center justify-center border border-slate-200 text-slate-500 hover:text-[#BB162B] hover:border-[#BB162B]`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Inline Preview Strip */}
      {resolved && (
        <div className="flex items-center gap-2.5 bg-[#F8F9FA] border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-600">
          {kind === 'pdf' ? (
            <>
              <FileText className="w-4 h-4 text-[#BB162B] shrink-0" />
              <span className="truncate flex-1 font-mono">PDF Attached</span>
              <a
                href={resolved}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#05141F] underline shrink-0"
              >
                Preview PDF
              </a>
            </>
          ) : kind === 'video' ? (
            <>
              <Film className="w-4 h-4 text-[#05141F] shrink-0" />
              <span className="truncate flex-1 font-mono">Video Attached</span>
              <a
                href={resolved}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#05141F] underline shrink-0"
              >
                Open Video
              </a>
            </>
          ) : (
            <>
              <img
                src={resolved}
                alt="Preview"
                className={`${
                  kind === 'icon' || kind === 'logo' ? 'h-7 w-7 object-contain bg-white p-0.5' : 'h-9 w-14 object-cover'
                } border border-slate-200 shrink-0`}
              />
              <span className="truncate flex-1 font-mono">{value}</span>
            </>
          )}
        </div>
      )}

      {helperText && <p className="text-[11px] text-slate-500">{helperText}</p>}
      {err && <p className="text-[11px] font-medium text-[#BB162B]">{err}</p>}

      {pickerOpen && (
        <div className="fixed inset-0 z-[80] bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl">
            <MediaLibraryManager
              mode="picker"
              initialFilter={filterGroup}
              preferredUploadKind={kind}
              onSelect={(item) => {
                onChange(item.mediaRef);
                setPickerOpen(false);
              }}
              onClose={() => setPickerOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
