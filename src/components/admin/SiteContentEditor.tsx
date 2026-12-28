import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Grid,
  Layout,
  Mail,
  Move,
  Navigation,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { STUDIO_IMAGE_ASSETS } from '../../data/defaultCatalog';
import { DEFAULT_SITE_CONTENT } from '../../data/siteContentDefaults';
import { MailConfigStatus, uploadCmsMedia } from '../../lib/cmsService';
import { applyGlobalSiteFont, CURATED_GOOGLE_FONTS } from '../../lib/globalFont';
import {
  CmsSiteContent,
  FooterLinkItem,
  HeroFloatingButton,
  HomeActionTile,
  HomeTileIcon,
  LegalSectionItem,
  NavLinkItem,
  ServiceHubCard,
} from '../../types/cms';
import { KiaLogo, useResolvedMediaUrl, VehicleImage } from '../KiaLogo';
import { FormsEmailRoutingTab } from './FormsEmailRoutingTab';
import { CmsMediaField } from './MediaLibraryManager';

interface SiteContentEditorProps {
  initialContent: CmsSiteContent;
  mailStatus?: MailConfigStatus;
  onSave: (content: CmsSiteContent) => Promise<void>;
}

type ContentSubTab =
  | 'hero'
  | 'split_tiles'
  | 'nav_footer'
  | 'typography'
  | 'pages_legal'
  | 'forms_email';

export function SiteContentEditor({
  initialContent,
  mailStatus,
  onSave,
}: SiteContentEditorProps) {
  const [subTab, setSubTab] = useState<ContentSubTab>('hero');
  const [draft, setDraft] = useState<CmsSiteContent>(initialContent);
  const [selectedBtnId, setSelectedBtnId] = useState<string>(
    initialContent.homepage.heroButtons[0]?.id || '',
  );
  const [draggingBtnId, setDraggingBtnId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');

  const heroCanvasRef = useRef<HTMLDivElement | null>(null);
  const heroUploadRef = useRef<HTMLInputElement | null>(null);
  const splitUploadRef = useRef<HTMLInputElement | null>(null);
  const logoDarkUploadRef = useRef<HTMLInputElement | null>(null);
  const logoLightUploadRef = useRef<HTMLInputElement | null>(null);
  const fontUploadRef = useRef<HTMLInputElement | null>(null);

  const previewDarkLogo = useResolvedMediaUrl(draft.navigation.logoUrl);
  const previewLightLogo = useResolvedMediaUrl(draft.navigation.logoLightUrl);

  useEffect(() => {
    setDraft(initialContent);
    if (
      initialContent.homepage.heroButtons.length > 0 &&
      !initialContent.homepage.heroButtons.some((b) => b.id === selectedBtnId)
    ) {
      setSelectedBtnId(initialContent.homepage.heroButtons[0].id);
    }
  }, [initialContent]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      await applyGlobalSiteFont(draft.theme);
    } finally {
      setSaving(false);
    }
  };

  const handleMediaFileUpload = async (
    file: File | undefined,
    kind: 'hero' | 'logo' | 'font',
    targetKey: string,
    onSuccess: (uploaded: { mediaRef: string; fileName: string }) => void,
  ) => {
    if (!file) return;
    setUploadError('');
    setUploadingKey(targetKey);
    try {
      const uploaded = await uploadCmsMedia(file, kind);
      onSuccess({ mediaRef: uploaded.mediaRef, fileName: uploaded.fileName });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingKey(null);
    }
  };

  // Interactive drag/click placement on the Hero Banner canvas
  const updateButtonCoordsFromPointer = (btnId: string, clientX: number, clientY: number) => {
    const rect = heroCanvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    const posX = Math.round(Math.max(8, Math.min(92, rawX)));
    const posY = Math.round(Math.max(15, Math.min(88, rawY)));
    setDraft((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        heroButtons: prev.homepage.heroButtons.map((b) =>
          b.id === btnId ? { ...b, posX, posY } : b,
        ),
      },
    }));
  };

  const updateHeroButton = (idx: number, patch: Partial<HeroFloatingButton>) => {
    setDraft((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        heroButtons: prev.homepage.heroButtons.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
      },
    }));
  };

  const updateActionTile = (idx: number, patch: Partial<HomeActionTile>) => {
    setDraft((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        actionTiles: prev.homepage.actionTiles.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
      },
    }));
  };

  const updateNavList = (
    key: 'buyLinks' | 'serviceLinks' | 'discoverLinks',
    idx: number,
    patch: Partial<NavLinkItem>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        [key]: prev.navigation[key].map((item, i) => (i === idx ? { ...item, ...patch } : item)),
      },
    }));
  };

  const updateFooterList = (
    key: 'serviceLinks' | 'aboutLinks',
    idx: number,
    patch: Partial<FooterLinkItem>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      footer: {
        ...prev.footer,
        [key]: prev.footer[key].map((item, i) => (i === idx ? { ...item, ...patch } : item)),
      },
    }));
  };

  const updateServiceCard = (idx: number, patch: Partial<ServiceHubCard>) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        serviceHubCards: prev.pages.serviceHubCards.map((c, i) =>
          i === idx ? { ...c, ...patch } : c,
        ),
      },
    }));
  };

  const updateLegalList = (
    key: 'termsSections' | 'privacySections',
    idx: number,
    patch: Partial<LegalSectionItem>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [key]: prev.pages[key].map((sec, i) => (i === idx ? { ...sec, ...patch } : sec)),
      },
    }));
  };

  const tabs: { id: ContentSubTab; label: string; icon: React.ElementType }[] = [
    { id: 'hero', label: 'Hero Banner & Placement', icon: Layout },
    { id: 'split_tiles', label: 'Split Photo & Action Tiles', icon: Grid },
    { id: 'nav_footer', label: 'Header Logo, Menu & Footer', icon: Navigation },
    { id: 'typography', label: 'Custom Font & Typography', icon: Type },
    { id: 'pages_legal', label: 'Subpages & Legal Copy', icon: FileText },
    { id: 'forms_email', label: 'Forms & Email Routing', icon: Mail },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
          {tabs.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#05141F] text-white'
                    : 'bg-[#F5F6F8] text-[#37434D] hover:text-[#05141F]'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_SITE_CONTENT)}
            className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:border-[#05141F] hover:text-[#05141F]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-4 sm:px-5 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Publishing...' : 'Publish Live Site Changes'}
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-[#BB162B] flex items-center justify-between">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError('')}
            className="text-[11px] font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 1: HERO BANNER & INTERACTIVE BUTTON PLACEMENT */}
      {/* ==================================================================== */}
      {subTab === 'hero' && (
        <div className="space-y-6">
          {/* Interactive Visual Drag-to-Position Canvas */}
          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#05141F]">
                  Interactive Hero Banner Placement Studio
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Drag any button directly on the preview below (or click anywhere while a button is selected) to set its exact <code className="font-mono">X% / Y%</code> live placement.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = `hero-btn-${Date.now()}`;
                  setDraft((prev) => ({
                    ...prev,
                    homepage: {
                      ...prev.homepage,
                      heroButtons: [
                        ...prev.homepage.heroButtons,
                        {
                          id,
                          label: 'Explore New Model',
                          badgeText: '',
                          link: '/vehicles/kia-ev6/features',
                          posX: 50,
                          posY: 72,
                          bgColor: '#05141F',
                        },
                      ],
                    },
                  }));
                  setSelectedBtnId(id);
                }}
                className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3.5 py-2 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Hero Button
              </button>
            </div>

            {/* Hero Background Image Controls (with Direct Upload!) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#F5F6F8] p-3.5 border border-slate-200 items-end">
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Upload Hero Banner Image
                </label>
                <input
                  ref={heroUploadRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    void handleMediaFileUpload(file, 'hero', 'hero_banner', ({ mediaRef }) => {
                      setDraft((prev) => ({
                        ...prev,
                        homepage: { ...prev.homepage, heroImageUrl: mediaRef },
                      }));
                    });
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingKey === 'hero_banner'}
                  onClick={() => heroUploadRef.current?.click()}
                  className="w-full h-9 inline-flex items-center justify-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKey === 'hero_banner' ? 'Uploading Image...' : 'Upload Hero Image'}
                </button>
              </div>
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Or Studio Preset
                </label>
                <select
                  value={
                    STUDIO_IMAGE_ASSETS.some((a) => a.url === draft.homepage.heroImageUrl)
                      ? draft.homepage.heroImageUrl
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setDraft((prev) => ({
                        ...prev,
                        homepage: { ...prev.homepage, heroImageUrl: e.target.value },
                      }));
                    }
                  }}
                  className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                >
                  <option value="">Custom / Uploaded Image</option>
                  {STUDIO_IMAGE_ASSETS.map((a) => (
                    <option key={a.url} value={a.url}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Hero Image URL / Uploaded Ref
                </label>
                <input
                  type="text"
                  value={draft.homepage.heroImageUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      homepage: { ...prev.homepage, heroImageUrl: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Alt Text
                </label>
                <input
                  type="text"
                  value={draft.homepage.heroAlt}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      homepage: { ...prev.homepage, heroAlt: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                />
              </div>
            </div>

            {/* Live Draggable 16:9 Hero Canvas */}
            <div
              ref={heroCanvasRef}
              onPointerMove={(e) => {
                if (draggingBtnId) {
                  updateButtonCoordsFromPointer(draggingBtnId, e.clientX, e.clientY);
                }
              }}
              onPointerUp={() => setDraggingBtnId(null)}
              onPointerLeave={() => setDraggingBtnId(null)}
              onClick={(e) => {
                if (!draggingBtnId && selectedBtnId) {
                  updateButtonCoordsFromPointer(selectedBtnId, e.clientX, e.clientY);
                }
              }}
              className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-[#05141F] border border-slate-300 select-none touch-none cursor-crosshair"
            >
              <VehicleImage
                src={draft.homepage.heroImageUrl}
                alt={draft.homepage.heroAlt}
                className="h-full w-full object-cover pointer-events-none"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/30" />

              {/* Subtle Placement Grid Overlay */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-4 grid-rows-4">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} className="border border-white/10" />
                ))}
              </div>

              {draft.homepage.heroButtons.map((btn) => {
                const isSelected = selectedBtnId === btn.id;
                return (
                  <div
                    key={btn.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedBtnId(btn.id);
                      setDraggingBtnId(btn.id);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedBtnId(btn.id);
                    }}
                    style={{
                      left: `${btn.posX}%`,
                      top: `${btn.posY}%`,
                      backgroundColor: btn.bgColor || '#3A3533',
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing touch-none px-3 py-1.5 sm:px-5 sm:py-2.5 text-[10px] sm:text-xs font-semibold text-white shadow-xl flex items-center gap-1.5 sm:gap-2 border-2 transition-shadow whitespace-nowrap ${
                      isSelected ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/30'
                    }`}
                  >
                    <Move className="w-3.5 h-3.5 opacity-80" />
                    <span>{btn.label || 'Button'}</span>
                    {btn.badgeText && (
                      <span className="bg-[#C81E2B] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                        {btn.badgeText}
                      </span>
                    )}
                    <span className="ml-1 font-mono text-[10px] text-white/75">
                      ({btn.posX}%, {btn.posY}%)
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Detailed Controls for Each Hero Floating Button */}
            <div className="space-y-3">
              {draft.homepage.heroButtons.map((btn, idx) => (
                <div
                  key={btn.id}
                  onClick={() => setSelectedBtnId(btn.id)}
                  className={`border p-4 space-y-3 transition-colors ${
                    selectedBtnId === btn.id
                      ? 'border-[#05141F] bg-white ring-1 ring-[#05141F]/15'
                      : 'border-slate-200 bg-[#F5F6F8]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#05141F]">
                      Hero Button #{idx + 1} {selectedBtnId === btn.id ? '(Selected on Canvas)' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDraft((prev) => ({
                          ...prev,
                          homepage: {
                            ...prev.homepage,
                            heroButtons: prev.homepage.heroButtons.filter((_, i) => i !== idx),
                          },
                        }));
                      }}
                      className="text-xs text-[#BB162B] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Button Label
                      </label>
                      <input
                        type="text"
                        value={btn.label}
                        onChange={(e) => updateHeroButton(idx, { label: e.target.value })}
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Badge (e.g., NEW)
                      </label>
                      <input
                        type="text"
                        value={btn.badgeText}
                        onChange={(e) => updateHeroButton(idx, { badgeText: e.target.value })}
                        placeholder="Optional"
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Destination Link
                      </label>
                      <input
                        type="text"
                        value={btn.link}
                        onChange={(e) => updateHeroButton(idx, { link: e.target.value })}
                        placeholder="/vehicles/... or https://..."
                        className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Button Color
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={btn.bgColor}
                          onChange={(e) => updateHeroButton(idx, { bgColor: e.target.value })}
                          className="h-9 w-10 border border-slate-300 p-0.5 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={btn.bgColor}
                          onChange={(e) => updateHeroButton(idx, { bgColor: e.target.value })}
                          className="h-9 flex-1 min-w-0 px-2 text-[11px] font-mono border border-slate-300 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fine-Tune Placement Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                        <span>Horizontal Placement (Left → Right)</span>
                        <span className="font-mono font-bold text-[#05141F]">{btn.posX}%</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={92}
                        value={btn.posX}
                        onChange={(e) => updateHeroButton(idx, { posX: Number(e.target.value) })}
                        className="w-full accent-[#05141F]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                        <span>Vertical Placement (Top → Bottom)</span>
                        <span className="font-mono font-bold text-[#05141F]">{btn.posY}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={88}
                        value={btn.posY}
                        onChange={(e) => updateHeroButton(idx, { posY: Number(e.target.value) })}
                        className="w-full accent-[#05141F]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 2: SPLIT PHOTO & 2×2 ACTION TILES */}
      {/* ==================================================================== */}
      {subTab === 'split_tiles' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#05141F]">Homepage Split Left Photo</h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-3 aspect-[4/3] bg-[#05141F] overflow-hidden">
                <VehicleImage
                  src={draft.homepage.splitImageUrl}
                  alt={draft.homepage.splitImageAlt}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="md:col-span-9 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="shrink-0">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Upload Photo
                      </label>
                      <input
                        ref={splitUploadRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          void handleMediaFileUpload(file, 'hero', 'split_photo', ({ mediaRef }) => {
                            setDraft((prev) => ({
                              ...prev,
                              homepage: { ...prev.homepage, splitImageUrl: mediaRef },
                            }));
                          });
                        }}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingKey === 'split_photo'}
                        onClick={() => splitUploadRef.current?.click()}
                        className="h-9 px-3 inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] text-white text-xs font-semibold"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingKey === 'split_photo' ? 'Uploading...' : 'Upload'}
                      </button>
                    </div>
                    <div className="flex-1">
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Studio Image Preset
                      </label>
                      <select
                        value={
                          STUDIO_IMAGE_ASSETS.some((a) => a.url === draft.homepage.splitImageUrl)
                            ? draft.homepage.splitImageUrl
                            : ''
                        }
                        onChange={(e) => {
                          if (e.target.value) {
                            setDraft((prev) => ({
                              ...prev,
                              homepage: { ...prev.homepage, splitImageUrl: e.target.value },
                            }));
                          }
                        }}
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                      >
                        <option value="">Custom / Uploaded</option>
                        {STUDIO_IMAGE_ASSETS.map((a) => (
                          <option key={a.url} value={a.url}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Click Destination Link
                    </label>
                    <input
                      type="text"
                      value={draft.homepage.splitImageLink}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          homepage: { ...prev.homepage, splitImageLink: e.target.value },
                        }))
                      }
                      className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Image URL
                    </label>
                    <input
                      type="text"
                      value={draft.homepage.splitImageUrl}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          homepage: { ...prev.homepage, splitImageUrl: e.target.value },
                        }))
                      }
                      className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Alt Text
                    </label>
                    <input
                      type="text"
                      value={draft.homepage.splitImageAlt}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          homepage: { ...prev.homepage, splitImageAlt: e.target.value },
                        }))
                      }
                      className="w-full h-9 px-2.5 text-xs border border-slate-300"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#05141F]">
                Homepage 2×2 Right Action Tiles ({draft.homepage.actionTiles.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    homepage: {
                      ...prev.homepage,
                      actionTiles: [
                        ...prev.homepage.actionTiles,
                        {
                          id: `tile-${Date.now()}`,
                          title: 'New Action Tile',
                          link: '/contact-us',
                          icon: 'calendar',
                          bgColor: '#05141F',
                          textColor: '#FFFFFF',
                          underline: false,
                        },
                      ],
                    },
                  }))
                }
                className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tile
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.homepage.actionTiles.map((tile, idx) => (
                <div key={tile.id} className="border border-slate-200 bg-[#F5F6F8] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#05141F]">Tile #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          homepage: {
                            ...prev.homepage,
                            actionTiles: prev.homepage.actionTiles.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-xs text-[#BB162B] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={tile.title}
                        onChange={(e) => updateActionTile(idx, { title: e.target.value })}
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Icon
                      </label>
                      <select
                        value={tile.icon}
                        onChange={(e) =>
                          updateActionTile(idx, { icon: e.target.value as HomeTileIcon })
                        }
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                      >
                        <option value="steering">Steering Wheel</option>
                        <option value="map_pin">Dealer Map Pin</option>
                        <option value="book">Brochure Book</option>
                        <option value="kia_logo">Kia Logo Tile</option>
                        <option value="calendar">Calendar</option>
                        <option value="phone">Phone</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Destination Link
                    </label>
                    <input
                      type="text"
                      value={tile.link}
                      onChange={(e) => updateActionTile(idx, { link: e.target.value })}
                      className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-xs">
                      BG:
                      <input
                        type="color"
                        value={tile.bgColor}
                        onChange={(e) => updateActionTile(idx, { bgColor: e.target.value })}
                        className="h-7 w-8 border border-slate-300 cursor-pointer"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs">
                      Text:
                      <input
                        type="color"
                        value={tile.textColor}
                        onChange={(e) => updateActionTile(idx, { textColor: e.target.value })}
                        className="h-7 w-8 border border-slate-300 cursor-pointer"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tile.underline}
                        onChange={(e) => updateActionTile(idx, { underline: e.target.checked })}
                        className="accent-[#05141F]"
                      />
                      Underline Title
                    </label>
                  </div>
                  <div className="pt-2 border-t border-slate-200 space-y-2.5">
                    <CmsMediaField
                      compact
                      kind="hero"
                      label="Tile Background Image (Optional — overlays tile color)"
                      value={tile.bgImageUrl || ''}
                      onChange={(val) => updateActionTile(idx, { bgImageUrl: val })}
                      placeholder="Upload image or choose from Media Library"
                    />
                    <CmsMediaField
                      compact
                      kind="icon"
                      label="Custom Uploaded Icon (Optional — overrides preset icon)"
                      value={tile.customIconUrl || ''}
                      onChange={(val) => updateActionTile(idx, { customIconUrl: val })}
                      placeholder="Upload PNG/SVG icon or choose from Media Library"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 3: HEADER LOGO, NAVIGATION MENU & FOOTER */}
      {/* ==================================================================== */}
      {subTab === 'nav_footer' && (
        <div className="space-y-6">
          {/* Header Logo Upload & Sizing Studio */}
          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#05141F]">
                  Header Logo Upload &amp; Brand Mark Settings
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload a custom PNG, SVG, or WebP logo for the website header (and an optional white/light variant for transparent hero headers &amp; the dark footer). Leave blank to use the default Kia wordmark.
                </p>
              </div>
              {(draft.navigation.logoUrl || draft.navigation.logoLightUrl) && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: {
                        ...prev.navigation,
                        logoUrl: '',
                        logoLightUrl: '',
                        logoHeightPx: 24,
                      },
                    }))
                  }
                  className="text-xs font-semibold text-[#BB162B] hover:underline"
                >
                  Reset to Default Kia Logo
                </button>
              )}
            </div>

            {/* Live Header Logo Preview (White Bar + Dark/Hero Overlay) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Standard Header Logo (White Background)
                  </span>
                  <input
                    ref={logoDarkUploadRef}
                    type="file"
                    accept="image/png,image/svg+xml,image/webp,image/jpeg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      void handleMediaFileUpload(file, 'logo', 'logo_dark', ({ mediaRef }) => {
                        setDraft((prev) => ({
                          ...prev,
                          navigation: { ...prev.navigation, logoUrl: mediaRef },
                        }));
                      });
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingKey === 'logo_dark'}
                    onClick={() => logoDarkUploadRef.current?.click()}
                    className="inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] text-white px-3 py-1.5 text-[11px] font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingKey === 'logo_dark' ? 'Uploading...' : 'Upload Logo'}
                  </button>
                </div>
                <div className="flex h-16 items-center justify-center border border-dashed border-slate-200 bg-white px-4">
                  {previewDarkLogo ? (
                    <img
                      src={previewDarkLogo}
                      alt="Header Logo Preview"
                      style={{ height: `${draft.navigation.logoHeightPx || 24}px` }}
                      className="w-auto max-w-[220px] object-contain"
                    />
                  ) : (
                    <KiaLogo
                      className="w-auto text-[#05141F]"
                      style={{ height: `${draft.navigation.logoHeightPx || 24}px` }}
                    />
                  )}
                </div>
                <input
                  type="text"
                  value={draft.navigation.logoUrl || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: { ...prev.navigation, logoUrl: e.target.value },
                    }))
                  }
                  placeholder="Uploaded ref or https://... logo URL"
                  className="w-full h-8 px-2.5 text-[11px] font-mono border border-slate-300"
                />
              </div>

              <div className="border border-slate-800 bg-[#05141F] p-4 space-y-3 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Light / White Logo (Over Hero &amp; Footer — Optional)
                  </span>
                  <input
                    ref={logoLightUploadRef}
                    type="file"
                    accept="image/png,image/svg+xml,image/webp,image/jpeg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      void handleMediaFileUpload(file, 'logo', 'logo_light', ({ mediaRef }) => {
                        setDraft((prev) => ({
                          ...prev,
                          navigation: { ...prev.navigation, logoLightUrl: mediaRef },
                        }));
                      });
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingKey === 'logo_light'}
                    onClick={() => logoLightUploadRef.current?.click()}
                    className="inline-flex items-center gap-1.5 bg-white text-[#05141F] hover:bg-slate-200 px-3 py-1.5 text-[11px] font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingKey === 'logo_light' ? 'Uploading...' : 'Upload Light Logo'}
                  </button>
                </div>
                <div className="flex h-16 items-center justify-center border border-dashed border-white/20 bg-[#0B1B29] px-4">
                  {previewLightLogo || previewDarkLogo ? (
                    <img
                      src={previewLightLogo || previewDarkLogo}
                      alt="Light Header Logo Preview"
                      style={{ height: `${draft.navigation.logoHeightPx || 24}px` }}
                      className="w-auto max-w-[220px] object-contain"
                    />
                  ) : (
                    <KiaLogo
                      className="w-auto text-white"
                      style={{ height: `${draft.navigation.logoHeightPx || 24}px` }}
                    />
                  )}
                </div>
                <input
                  type="text"
                  value={draft.navigation.logoLightUrl || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: { ...prev.navigation, logoLightUrl: e.target.value },
                    }))
                  }
                  placeholder="Optional light logo ref or URL"
                  className="w-full h-8 px-2.5 text-[11px] font-mono border border-white/20 bg-white/10 text-white placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-3 text-xs font-semibold text-[#05141F]">
                <span>Header Logo Height:</span>
                <input
                  type="range"
                  min={16}
                  max={48}
                  value={draft.navigation.logoHeightPx || 24}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: { ...prev.navigation, logoHeightPx: Number(e.target.value) },
                    }))
                  }
                  className="w-40 accent-[#05141F]"
                />
                <span className="font-mono text-slate-600">{draft.navigation.logoHeightPx || 24}px</span>
              </label>
            </div>
          </div>

          {/* Header Labels */}
          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#05141F]">Header Menu &amp; Dropdown Settings</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ['vehicleLabel', 'Vehicle Tab'],
                  ['buyLabel', 'Buy Tab'],
                  ['serviceLabel', 'Service Tab'],
                  ['discoverLabel', 'Discover Tab'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft.navigation[field]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        navigation: { ...prev.navigation, [field]: e.target.value },
                      }))
                    }
                    className="w-full h-9 px-2.5 text-xs border border-slate-300"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Vehicle Drawer Title
                </label>
                <input
                  type="text"
                  value={draft.navigation.vehicleMenuTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: { ...prev.navigation, vehicleMenuTitle: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Vehicle Drawer CTA Label
                </label>
                <input
                  type="text"
                  value={draft.navigation.vehicleMenuCtaLabel}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: { ...prev.navigation, vehicleMenuCtaLabel: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Vehicle Drawer CTA Link
                </label>
                <input
                  type="text"
                  value={draft.navigation.vehicleMenuCtaLink}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: { ...prev.navigation, vehicleMenuCtaLink: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
                />
              </div>
            </div>

            {/* Dropdown Link Groups */}
            {(
              [
                ['buyLinks', 'Buy Dropdown Links'],
                ['serviceLinks', 'Service Dropdown Links'],
                ['discoverLinks', 'Discover Kia Dropdown Links'],
              ] as const
            ).map(([listKey, heading]) => (
              <div key={listKey} className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#05141F]">{heading}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        navigation: {
                          ...prev.navigation,
                          [listKey]: [
                            ...prev.navigation[listKey],
                            { label: 'New Link', desc: 'Short description', link: '/' },
                          ],
                        },
                      }))
                    }
                    className="text-xs font-semibold text-[#BB162B] hover:underline"
                  >
                    + Add Link
                  </button>
                </div>
                {draft.navigation[listKey].map((item, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border border-slate-100 sm:border-0 p-2 sm:p-0 bg-[#F9FAFB] sm:bg-transparent">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateNavList(listKey, idx, { label: e.target.value })}
                      placeholder="Label"
                      className="sm:col-span-3 h-8 px-2 text-xs border border-slate-300 bg-white"
                    />
                    <input
                      type="text"
                      value={item.desc}
                      onChange={(e) => updateNavList(listKey, idx, { desc: e.target.value })}
                      placeholder="Subtitle"
                      className="sm:col-span-4 h-8 px-2 text-xs border border-slate-300 bg-white"
                    />
                    <div className="sm:col-span-5 flex items-center gap-2">
                      <input
                        type="text"
                        value={item.link}
                        onChange={(e) => updateNavList(listKey, idx, { link: e.target.value })}
                        placeholder="/route"
                        className="flex-1 min-w-0 h-8 px-2 text-xs font-mono border border-slate-300 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            navigation: {
                              ...prev.navigation,
                              [listKey]: prev.navigation[listKey].filter((_, i) => i !== idx),
                            },
                          }))
                        }
                        aria-label="Remove navigation link"
                        className="p-1.5 text-slate-400 hover:text-[#BB162B] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Footer Editor */}
          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#05141F]">Footer Copy, Links &amp; Socials</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Footer Brand Description
                </label>
                <textarea
                  rows={2}
                  value={draft.footer.description}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, description: e.target.value },
                    }))
                  }
                  className="w-full p-2.5 text-xs border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Copyright Line
                </label>
                <input
                  type="text"
                  value={draft.footer.copyrightText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, copyrightText: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs border border-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {(
                [
                  ['serviceHeading', 'serviceLinks', 'Column 1 (Service)'],
                  ['aboutHeading', 'aboutLinks', 'Column 2 (About Kia)'],
                ] as const
              ).map(([headingKey, listKey, colLabel]) => (
                <div key={listKey} className="border border-slate-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#05141F]">{colLabel}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            [listKey]: [
                              ...prev.footer[listKey],
                              { label: 'Footer Link', link: '/' },
                            ],
                          },
                        }))
                      }
                      className="text-xs font-semibold text-[#BB162B] hover:underline"
                    >
                      + Add Link
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draft.footer[headingKey]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        footer: { ...prev.footer, [headingKey]: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2.5 text-xs font-bold border border-slate-300 bg-[#F5F6F8]"
                  />
                  {draft.footer[listKey].map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border border-slate-100 sm:border-0 p-2 sm:p-0 bg-[#F9FAFB] sm:bg-transparent">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => updateFooterList(listKey, idx, { label: e.target.value })}
                        className="sm:col-span-5 h-8 px-2 text-xs border border-slate-300 bg-white"
                      />
                      <div className="sm:col-span-7 flex items-center gap-2">
                        <input
                          type="text"
                          value={item.link}
                          onChange={(e) => updateFooterList(listKey, idx, { link: e.target.value })}
                          className="flex-1 min-w-0 h-8 px-2 text-xs font-mono border border-slate-300 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              footer: {
                                ...prev.footer,
                                [listKey]: prev.footer[listKey].filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          aria-label="Remove footer link"
                          className="p-1.5 text-slate-400 hover:text-[#BB162B] shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs font-bold text-[#05141F] mb-1">
                Social Media URLs &amp; Custom Icons
              </p>
              <p className="text-[11px] text-slate-500 mb-3">
                Set each social link and optionally upload a custom PNG/SVG icon (or pick from Media Library).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(['facebook', 'instagram', 'tiktok', 'youtube', 'linkedin', 'x'] as const).map(
                  (platform) => (
                    <div key={platform} className="border border-slate-200 bg-[#F9FAFB] p-3 space-y-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-600">
                        {platform} URL
                      </label>
                      <input
                        type="text"
                        value={draft.footer.socialLinks[platform]}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              socialLinks: {
                                ...prev.footer.socialLinks,
                                [platform]: e.target.value,
                              },
                            },
                          }))
                        }
                        className="w-full h-8 px-2.5 text-xs font-mono border border-slate-300 bg-white"
                      />
                      <CmsMediaField
                        compact
                        kind="icon"
                        label={`Custom ${platform} Icon (Optional)`}
                        value={draft.footer.socialIcons?.[platform] || ''}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              socialIcons: {
                                ...(prev.footer.socialIcons || {}),
                                [platform]: val,
                              },
                            },
                          }))
                        }
                        placeholder="Upload icon or pick from library"
                      />
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 4: ALL SUBPAGES & LEGAL DOCUMENTS */}
      {/* ==================================================================== */}
      {subTab === 'pages_legal' && (
        <div className="space-y-6">
          {/* Subpage Titles & Buttons */}
          <div className="bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#05141F]">
              EMI, Evaluate, Brochure, Service, Dealers, News &amp; Contact Page Copy
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  ['emiTitle', 'EMI Page Title'],
                  ['emiPreviewPlaceholder', 'EMI Preview Placeholder'],
                  ['emiParametersTitle', 'EMI Parameters Heading'],
                  ['emiParametersSubtitle', 'EMI Parameters Subtitle'],
                  ['emiCalculateLabel', 'EMI Calculate Button'],
                  ['emiBookOnlineLabel', 'EMI Book Online Button'],
                  ['emiBookOnlineLink', 'EMI Book Online Link'],
                  ['emiResetLabel', 'EMI Reset Button'],
                  ['evaluateBadge', 'Evaluate Top Badge'],
                  ['evaluateTitle', 'Evaluate Page Title'],
                  ['evaluateSubtitle', 'Evaluate Page Subtitle'],
                  ['evaluateCustomerHeading', 'Evaluate Customer Section'],
                  ['evaluateVehicleHeading', 'Evaluate Vehicle Section'],
                  ['brochureTitle', 'Brochure Page Title'],
                  ['brochureSubtitle', 'Brochure Subtitle'],
                  ['brochureButtonLabel', 'Default Brochure CTA'],
                  ['serviceHubTitle', 'Service Hub Title'],
                  ['serviceCentersTitle', 'Service Centers Title'],
                  ['serviceCentersSearchLabel', 'Service Centers Search Label'],
                  ['serviceCentersSearchPlaceholder', 'Service Centers Search Hint'],
                  ['serviceCentersProvinceLabel', 'Service Centers Province Label'],
                  ['serviceCentersBookLabel', 'Service Centers CTA'],
                  ['bookServiceTitle', 'Book Service Page Title'],
                  ['serviceEnquiryTitle', 'Service Enquiry Title'],
                  ['dealersTitle', 'Find a Dealer Title'],
                  ['dealersSearchLabel', 'Dealers Search Label'],
                  ['dealersSearchPlaceholder', 'Dealers Search Hint'],
                  ['dealersProvinceLabel', 'Dealers Province Label'],
                  ['newsTitle', 'News & PR Title'],
                  ['newsSubtitle', 'News & PR Subtitle'],
                  ['contactTitle', 'Contact Us Title'],
                  ['contactSubtitle', 'Contact Us Subtitle'],
                  ['testDriveTitle', 'Test Drive Page Title'],
                  ['testDriveSubtitle', 'Test Drive Subtitle'],
                  ['quoteTitle', 'Request a Quote Title'],
                  ['quoteSubtitle', 'Request a Quote Subtitle'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft.pages[field]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        pages: { ...prev.pages, [field]: e.target.value },
                      }))
                    }
                    className="w-full h-9 px-2.5 text-xs border border-slate-300"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Service Toll-Free Banner Intro Text
              </label>
              <input
                type="text"
                value={draft.pages.tollFreeIntro}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    pages: { ...prev.pages, tollFreeIntro: e.target.value },
                  }))
                }
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>

            {/* Service Hub 3 Cards */}
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <h3 className="text-xs font-bold text-[#05141F]">Service &amp; Support Hub Cards</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {draft.pages.serviceHubCards.map((card, idx) => (
                  <div key={card.id} className="border border-slate-200 bg-[#F5F6F8] p-3 space-y-2">
                    <input
                      type="text"
                      value={card.title}
                      onChange={(e) => updateServiceCard(idx, { title: e.target.value })}
                      placeholder="Card Title"
                      className="w-full h-8 px-2 text-xs font-semibold border border-slate-300 bg-white"
                    />
                    <input
                      type="text"
                      value={card.desc}
                      onChange={(e) => updateServiceCard(idx, { desc: e.target.value })}
                      placeholder="Card Description"
                      className="w-full h-8 px-2 text-xs border border-slate-300 bg-white"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={card.cta}
                        onChange={(e) => updateServiceCard(idx, { cta: e.target.value })}
                        placeholder="CTA Label"
                        className="h-8 px-2 text-xs border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        value={card.link}
                        onChange={(e) => updateServiceCard(idx, { link: e.target.value })}
                        placeholder="/route"
                        className="h-8 px-2 text-xs font-mono border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Terms of Use & Privacy Policy Editors */}
          {(
            [
              ['termsTitle', 'termsTocHeading', 'termsIntro', 'termsSections', 'Terms of Use Document'],
              [
                'privacyTitle',
                'privacyTocHeading',
                'privacyIntro',
                'privacySections',
                'Privacy Policy Document',
              ],
            ] as const
          ).map(([titleKey, tocKey, introKey, listKey, docHeading]) => (
            <div key={listKey} className="bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <h2 className="text-sm font-bold text-[#05141F]">{docHeading}</h2>
                  <input
                    type="text"
                    value={draft.pages[titleKey]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        pages: { ...prev.pages, [titleKey]: e.target.value },
                      }))
                    }
                    placeholder="Document Title"
                    className="h-8 px-2.5 text-xs border border-slate-300"
                  />
                  <input
                    type="text"
                    value={draft.pages[tocKey]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        pages: { ...prev.pages, [tocKey]: e.target.value },
                      }))
                    }
                    placeholder="TOC Heading"
                    className="h-8 px-2.5 text-xs border border-slate-300"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      pages: {
                        ...prev.pages,
                        [listKey]: [
                          ...prev.pages[listKey],
                          {
                            id: `sec-${Date.now()}`,
                            title: 'New Legal Section',
                            paragraphs: ['Enter section text here.'],
                          },
                        ],
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3 py-1.5 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Section
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Intro Paragraphs (optional — separate paragraphs with a blank line)
                </label>
                <textarea
                  rows={3}
                  value={draft.pages[introKey].join('\n\n')}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      pages: {
                        ...prev.pages,
                        [introKey]: e.target.value
                          .split(/\n\s*\n/)
                          .map((p) => p.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                  className="w-full p-2.5 text-xs border border-slate-300"
                />
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {draft.pages[listKey].map((sec, idx) => (
                  <div key={sec.id || idx} className="border border-slate-200 bg-[#F5F6F8] p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) => updateLegalList(listKey, idx, { title: e.target.value })}
                        className="h-8 flex-1 px-2.5 text-xs font-semibold border border-slate-300 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            pages: {
                              ...prev.pages,
                              [listKey]: prev.pages[listKey].filter((_, i) => i !== idx),
                            },
                          }))
                        }
                        className="p-1.5 text-slate-400 hover:text-[#BB162B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={sec.paragraphs.join('\n\n')}
                      onChange={(e) =>
                        updateLegalList(listKey, idx, {
                          paragraphs: e.target.value
                            .split(/\n\s*\n/)
                            .map((p) => p.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full p-2 text-xs border border-slate-300 bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 6: FORMS & EMAIL ROUTING + CUSTOM FORM BUILDER */}
      {/* ==================================================================== */}
      {subTab === 'forms_email' && (
        <FormsEmailRoutingTab draft={draft} setDraft={setDraft} mailStatus={mailStatus} />
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 5: GLOBAL CUSTOM FONT & TYPOGRAPHY */}
      {/* ==================================================================== */}
      {subTab === 'typography' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-5 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-[#05141F]">
                Global Website Typography &amp; Custom Font Manager
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose a curated Google Font, paste any Google Fonts stylesheet, or upload your own custom font file (<code className="font-mono">.woff2</code>, <code className="font-mono">.woff</code>, <code className="font-mono">.ttf</code>, <code className="font-mono">.otf</code>). Applies to headings, navigation, body copy, forms, and buttons across the entire website.
              </p>
            </div>

            {/* Font Source Mode Switcher */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'default',
                    title: 'Default Kia Typography',
                    desc: 'Plus Jakarta Sans display + DM Sans body',
                  },
                  {
                    id: 'google',
                    title: 'Google Font Family',
                    desc: 'Pick a preset or enter any Google Font',
                  },
                  {
                    id: 'custom_upload',
                    title: 'Upload Custom Font File',
                    desc: 'Upload .woff2, .woff, .ttf, or .otf',
                  },
                ] as const
              ).map((mode) => {
                const selected = draft.theme.fontMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      const nextTheme = { ...draft.theme, fontMode: mode.id };
                      setDraft((prev) => ({ ...prev, theme: nextTheme }));
                      void applyGlobalSiteFont(nextTheme);
                    }}
                    className={`border p-4 text-left transition ${
                      selected
                        ? 'border-[#05141F] bg-[#05141F] text-white'
                        : 'border-slate-200 bg-[#F5F6F8] text-[#05141F] hover:border-[#05141F]'
                    }`}
                  >
                    <p className="text-xs font-bold">{mode.title}</p>
                    <p className={`mt-1 text-[11px] ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                      {mode.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Google Fonts Picker */}
            {draft.theme.fontMode === 'google' && (
              <div className="space-y-4 border border-slate-200 bg-[#F5F6F8] p-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-2">
                    Quick Curated Font Presets
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CURATED_GOOGLE_FONTS.map((fontName) => {
                      const active = draft.theme.fontFamily === fontName;
                      return (
                        <button
                          key={fontName}
                          type="button"
                          onClick={() => {
                            const nextTheme = {
                              ...draft.theme,
                              fontMode: 'google' as const,
                              fontFamily: fontName,
                              googleFontUrl: '',
                            };
                            setDraft((prev) => ({ ...prev, theme: nextTheme }));
                            void applyGlobalSiteFont(nextTheme);
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold border transition ${
                            active
                              ? 'bg-[#05141F] text-white border-[#05141F]'
                              : 'bg-white text-[#05141F] border-slate-300 hover:border-[#05141F]'
                          }`}
                        >
                          {fontName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Google Font Family Name
                    </label>
                    <input
                      type="text"
                      value={draft.theme.fontFamily}
                      onChange={(e) => {
                        const nextTheme = { ...draft.theme, fontFamily: e.target.value };
                        setDraft((prev) => ({ ...prev, theme: nextTheme }));
                      }}
                      onBlur={() => void applyGlobalSiteFont(draft.theme)}
                      placeholder="e.g., Montserrat, Poppins, Noto Sans"
                      className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Optional Google Fonts CSS2 URL
                    </label>
                    <input
                      type="text"
                      value={draft.theme.googleFontUrl}
                      onChange={(e) => {
                        const nextTheme = { ...draft.theme, googleFontUrl: e.target.value };
                        setDraft((prev) => ({ ...prev, theme: nextTheme }));
                      }}
                      onBlur={() => void applyGlobalSiteFont(draft.theme)}
                      placeholder="https://fonts.googleapis.com/css2?family=..."
                      className="w-full h-9 px-3 text-xs font-mono border border-slate-300 bg-white"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void applyGlobalSiteFont(draft.theme)}
                  className="bg-[#05141F] text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-[#BB162B]"
                >
                  Preview Font Live
                </button>
              </div>
            )}

            {/* Custom Uploaded Font File */}
            {draft.theme.fontMode === 'custom_upload' && (
              <div className="space-y-4 border border-slate-200 bg-[#F5F6F8] p-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Custom Font File (.woff2, .woff, .ttf, .otf — no file size limit)
                    </label>
                    <input
                      ref={fontUploadRef}
                      type="file"
                      accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void handleMediaFileUpload(
                          file,
                          'font',
                          'custom_font',
                          ({ mediaRef, fileName }) => {
                            const inferredName = fileName
                              .replace(/\.[^.]+$/, '')
                              .replace(/[_-]+/g, ' ')
                              .trim() || 'KiaCustomFont';
                            const nextTheme = {
                              ...draft.theme,
                              fontMode: 'custom_upload' as const,
                              fontFamily: inferredName,
                              customFontMediaRef: mediaRef,
                              customFontFileName: fileName,
                            };
                            setDraft((prev) => ({ ...prev, theme: nextTheme }));
                            void applyGlobalSiteFont(nextTheme);
                          },
                        );
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingKey === 'custom_font'}
                      onClick={() => fontUploadRef.current?.click()}
                      className="w-full h-9 inline-flex items-center justify-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-semibold"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingKey === 'custom_font' ? 'Uploading Font...' : 'Upload Custom Font File'}
                    </button>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Custom Font Display Name
                    </label>
                    <input
                      type="text"
                      value={draft.theme.fontFamily}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, fontFamily: e.target.value },
                        }))
                      }
                      placeholder="e.g., Kia Signature"
                      className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Uploaded File
                    </label>
                    <div className="h-9 px-2.5 flex items-center bg-white border border-slate-300 text-[11px] font-mono text-slate-600 truncate">
                      {draft.theme.customFontFileName || 'No font uploaded yet'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Global Font Size, Heading Scale & Line Height Controls */}
            <div className="border border-slate-200 bg-[#F5F6F8] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[#05141F]">
                    Global Font Size &amp; Typography Scale
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Adjust base body font size, display heading scale, and line height across the entire website.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { label: 'Compact (14px)', size: 14, scale: 0.95, lh: 1.45 },
                      { label: 'Standard (16px)', size: 16, scale: 1.0, lh: 1.5 },
                      { label: 'Large (18px)', size: 18, scale: 1.05, lh: 1.55 },
                      { label: 'Extra Large (20px)', size: 20, scale: 1.1, lh: 1.6 },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const nextTheme = {
                          ...draft.theme,
                          baseFontSizePx: preset.size,
                          headingScale: preset.scale,
                          lineHeight: preset.lh,
                        };
                        setDraft((prev) => ({ ...prev, theme: nextTheme }));
                        void applyGlobalSiteFont(nextTheme);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-semibold border transition ${
                        (draft.theme.baseFontSizePx || 16) === preset.size
                          ? 'bg-[#05141F] text-white border-[#05141F]'
                          : 'bg-white text-[#05141F] border-slate-300 hover:border-[#05141F]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#05141F]">Base Font Size</span>
                    <span className="font-mono font-bold text-[#BB162B]">
                      {draft.theme.baseFontSizePx || 16}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={22}
                    step={1}
                    value={draft.theme.baseFontSizePx || 16}
                    onChange={(e) => {
                      const nextTheme = {
                        ...draft.theme,
                        baseFontSizePx: Number(e.target.value),
                      };
                      setDraft((prev) => ({ ...prev, theme: nextTheme }));
                      void applyGlobalSiteFont(nextTheme);
                    }}
                    className="w-full accent-[#05141F]"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>12px</span>
                    <span>16px (Default)</span>
                    <span>22px</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#05141F]">Heading Scale</span>
                    <span className="font-mono font-bold text-[#BB162B]">
                      {(draft.theme.headingScale || 1).toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.35}
                    step={0.05}
                    value={draft.theme.headingScale || 1}
                    onChange={(e) => {
                      const nextTheme = {
                        ...draft.theme,
                        headingScale: Number(e.target.value),
                      };
                      setDraft((prev) => ({ ...prev, theme: nextTheme }));
                      void applyGlobalSiteFont(nextTheme);
                    }}
                    className="w-full accent-[#05141F]"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>0.80×</span>
                    <span>1.00× (Default)</span>
                    <span>1.35×</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#05141F]">Body Line Height</span>
                    <span className="font-mono font-bold text-[#BB162B]">
                      {(draft.theme.lineHeight || 1.5).toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={2.0}
                    step={0.05}
                    value={draft.theme.lineHeight || 1.5}
                    onChange={(e) => {
                      const nextTheme = {
                        ...draft.theme,
                        lineHeight: Number(e.target.value),
                      };
                      setDraft((prev) => ({ ...prev, theme: nextTheme }));
                      void applyGlobalSiteFont(nextTheme);
                    }}
                    className="w-full accent-[#05141F]"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>1.20 Tight</span>
                    <span>1.50 Normal</span>
                    <span>2.00 Airy</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Typography Preview Card */}
            <div className="border border-slate-200 bg-white p-6 space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                LIVE SITE TYPOGRAPHY PREVIEW · ACTIVE:{' '}
                {draft.theme.fontMode === 'default'
                  ? 'Plus Jakarta Sans / DM Sans (Default)'
                  : draft.theme.fontFamily || 'Custom Font'}{' '}
                · {draft.theme.baseFontSizePx || 16}px · Heading {(draft.theme.headingScale || 1).toFixed(2)}×
              </p>
              <h3 className="text-3xl font-bold tracking-tight text-[#05141F]">
                Movement that inspires — Kia Nepal
              </h3>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                Explore The Kia Syros EV, The All-New K3 Seltos, EV6, and EV9 across 14 authorized showrooms and 16 service centers nationwide. Click &ldquo;Publish Live Site Changes&rdquo; above to save this font and size for all visitors.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="bg-[#05141F] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white">
                  Book a Test Drive
                </span>
                <span className="border border-[#05141F] px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#05141F]">
                  NPR 59,90,000
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
