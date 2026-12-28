import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Image as ImageIcon,
  Layers,
  Link2,
  ListChecks,
  Plus,
  Sliders,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STUDIO_IMAGE_ASSETS } from '../../data/defaultCatalog';
import {
  resolveVariantCard,
  resolveVariantSpecifications,
  resolveVehicleContent,
} from '../../data/vehicleRichData';
import { uploadCmsMedia } from '../../lib/cmsService';
import {
  CmsMediaKind,
  ExploreHotspot,
  FeatureBulletItem,
  FeatureSection,
  FuelType,
  GalleryItem,
  HeroHighlightIcon,
  HeroHighlightItem,
  InteriorTheme,
  Model3DStyle,
  SafetyBadgeConfig,
  slugify,
  SpecCategory,
  SpecOverride,
  Spin360Frame,
  Vehicle,
  VehicleActionButton,
  VehicleActionIcon,
  VehicleCategory,
  VehicleColor,
  VehicleDimensions,
  VehicleVariant,
  VideoShowcaseConfig,
} from '../../types/cms';
import { VehicleImage } from '../KiaLogo';
import { CmsMediaField } from './MediaLibraryManager';
import { Spin360Uploader } from './Spin360Uploader';

interface VehicleEditorModalProps {
  isOpen: boolean;
  initialVehicle: Vehicle | null;
  onClose: () => void;
  onSave: (
    payload: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}

type EditorTab = 'basics' | 'buttons' | 'features' | 'trims' | 'specs';

interface VehicleEditorForm {
  name: string;
  slug: string;
  tagline: string;
  category: VehicleCategory;
  fuelType: FuelType;
  startingPriceNpr: number;
  imageUrl: string;
  description: string;
  specs: Vehicle['specs'];
  variants: VehicleVariant[];
  colors: VehicleColor[];
  highlightsText: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  exterior3dImageUrl: string;
  spin360Frames: Spin360Frame[];
  spin360Rows: number;
  spin360Reverse: boolean;
  model3dStyle: Model3DStyle;
  interiorTheme: InteriorTheme;
  heroHighlights: HeroHighlightItem[];
  safetyBadge: SafetyBadgeConfig;
  actionButtons: VehicleActionButton[];
  dimensions: VehicleDimensions;
  exploreHeading: string;
  exploreSlides: ExploreHotspot[];
  featureSections: FeatureSection[];
  videoShowcase: VideoShowcaseConfig;
  trimSectionTitle: string;
  gallery: GalleryItem[];
  specCategories: SpecCategory[];
  brochureButtonLabel: string;
  brochureUrl: string;
}

function createNewVehicleForm(): VehicleEditorForm {
  const defaultImg = STUDIO_IMAGE_ASSETS[2].url;
  const altImg = STUDIO_IMAGE_ASSETS[0].url;
  const thirdImg = STUDIO_IMAGE_ASSETS[1].url;
  return {
    name: '',
    slug: '',
    tagline: 'Movement that inspires.',
    category: 'SUV',
    fuelType: 'Petrol',
    startingPriceNpr: 5490000,
    imageUrl: defaultImg,
    description:
      'Engineered for Nepal roads with refined craftsmanship, elevated ground clearance, and comprehensive Kia safety.',
    specs: {
      powertrain: '1.5L Smartstream Petrol',
      power: '115 PS · 144 Nm',
      rangeOrMileage: '17.0 km/l',
      groundClearance: '190 mm',
      seating: '5 Seater',
      safety: '6 Airbags · ESC · Hill-Start Assist',
    },
    variants: [
      {
        name: 'HTE',
        priceNpr: 5490000,
        transmission: '6-Speed Manual',
        powertrain: '1.5L Petrol',
        colors: ['#F3F4F6', '#14171A', '#525A61'],
        features: [
          '6 Airbags & Electronic Stability Control',
          'LED Star Map Daytime Running Lights',
          'Touchscreen Infotainment with Wireless CarPlay',
          'Rear AC Vents & Type-C Fast Chargers',
        ],
        specsButtonLabel: 'Specs',
        specOverrides: [],
      },
      {
        name: 'HTX',
        priceNpr: 6490000,
        transmission: 'IVT Automatic',
        powertrain: '1.5L Petrol',
        colors: ['#F3F4F6', '#14171A', '#525A61', '#8B2635'],
        features: [
          'Dual-Pane Panoramic Sunroof',
          'Dual 10.25-inch Connected Panoramic Displays',
          'Ventilated Front Seats & Ambient Lighting',
          '360-Degree Surround View Camera',
        ],
        specsButtonLabel: 'Specs',
        specOverrides: [],
      },
    ],
    colors: [
      { name: 'Glacier White Pearl', hex: '#F3F4F6' },
      { name: 'Aurora Black Pearl', hex: '#14171A' },
      { name: 'Pewter Olive', hex: '#585F56' },
      { name: 'Imperial Blue', hex: '#1E3A5F' },
    ],
    highlightsText:
      'Official Continental Trading Enterprises Nepal Warranty\n6 Airbags Standard\nPanoramic Connected Cockpit',
    featured: false,
    isActive: true,
    sortOrder: 10,
    exterior3dImageUrl: defaultImg,
    spin360Frames: [],
    spin360Rows: 1,
    spin360Reverse: false,
    model3dStyle: 'suv',
    interiorTheme: 'dark',
    heroHighlights: [
      { icon: 'adas', label: 'ADAS Level 2 Safety' },
      { icon: 'sunroof', label: 'Dual-Pane Sunroof' },
      { icon: 'display', label: 'Panoramic Display' },
    ],
    safetyBadge: {
      enabled: true,
      title: '5-Star Safety Rating',
      adultScore: 'Adult: 31.8 / 32',
      childScore: 'Child: 45 / 49',
    },
    actionButtons: [
      { id: 'brochure', label: 'Download Brochure', link: '/brochure', icon: 'brochure' },
      { id: 'test_drive', label: 'Book a Test Drive', link: '/test-drive', icon: 'test_drive' },
      { id: 'dealer', label: 'Find a Dealer', link: '/dealers', icon: 'dealer' },
      { id: 'quote', label: 'Request a Quote', link: '/sale-enquiry', icon: 'quote' },
    ],
    dimensions: {
      length: '4,365 mm',
      width: '1,800 mm',
      height: '1,645 mm',
    },
    exploreHeading: 'Explore Every Angle',
    exploreSlides: [
      {
        title: 'Digital Tiger Face & Star Map LEDs',
        description:
          'Bold geometric presence engineered with crisp LED illumination and wide muscular stance.',
        imageUrl: defaultImg,
      },
      {
        title: 'Command-Centric Panoramic Cabin',
        description:
          'Driver-focused digital cockpit paired with plush seating and intelligent cabin ergonomics.',
        imageUrl: altImg,
      },
    ],
    featureSections: [
      {
        kicker: 'INTERIOR',
        heading: 'Crafted around you.',
        theme: 'light',
        imagePosition: 'left',
        caption: 'Dual-tone cabin craftsmanship with panoramic display',
        items: [
          {
            text: 'Dual 12.3-inch Panoramic Connected Displays',
            imageUrl: defaultImg,
            caption: 'Seamless digital cluster and navigation screen',
          },
          {
            text: 'Dual-Pane Panoramic Sunroof with Electric Shade',
            imageUrl: altImg,
            caption: 'Expansive natural light across both rows',
          },
          {
            text: '64-Color Ambient Mood Lighting',
            imageUrl: thirdImg,
            caption: 'Customizable cabin glow synced to drive mode',
          },
        ],
      },
      {
        kicker: 'SAFETY',
        heading: 'Confidence on every road.',
        theme: 'dark',
        imagePosition: 'right',
        caption: 'High-strength body shell and active driver assistance',
        items: [
          {
            text: '6 Airbags, ESC, VSM & Hill-Start Assist Control',
            imageUrl: altImg,
            caption: 'Standard all-round protection across all variants',
          },
          {
            text: '360-Degree Surround View Monitor & Blind-Spot View',
            imageUrl: defaultImg,
            caption: 'Effortless urban parking and highway lane changes',
          },
        ],
      },
    ],
    videoShowcase: {
      title: 'Official Model Showcase Film',
      thumbnailUrl: defaultImg,
      videoUrl: '',
    },
    trimSectionTitle: 'Meet the Family',
    gallery: [
      { url: defaultImg, category: 'Exterior', caption: 'Front three-quarter studio view' },
      { url: altImg, category: 'Interior', caption: 'Panoramic driver cockpit' },
      { url: thirdImg, category: 'Exterior', caption: 'Signature profile silhouette' },
    ],
    specCategories: [
      {
        title: 'Powertrain & Performance',
        rows: [
          { label: 'Engine / Motor', value: '1.5L Smartstream Petrol' },
          { label: 'Max Power & Torque', value: '115 PS · 144 Nm' },
          { label: 'Range / Fuel Efficiency', value: '17.0 km/l' },
        ],
      },
      {
        title: 'Dimensions & Capacity',
        rows: [
          { label: 'Overall Length × Width × Height', value: '4,365 × 1,800 × 1,645 mm' },
          { label: 'Ground Clearance', value: '190 mm' },
          { label: 'Seating Capacity', value: '5 Seater' },
        ],
      },
      {
        title: 'Safety & Driver Assistance',
        rows: [
          { label: 'Standard Safety Suite', value: '6 Airbags · ESC · Hill-Start Assist' },
          { label: 'Braking System', value: 'All-Wheel Disc Brakes with ABS & EBD' },
        ],
      },
    ],
    brochureButtonLabel: 'DOWNLOAD BROCHURE',
    brochureUrl: '',
  };
}

function vehicleToForm(vehicle: Vehicle): VehicleEditorForm {
  const resolved = resolveVehicleContent(vehicle);
  const enrichedVariants = vehicle.variants.map((v, idx) => {
    const resolvedCard = resolveVariantCard(vehicle, idx);
    return {
      ...v,
      colors: v.colors && v.colors.length > 0 ? [...v.colors] : [...resolvedCard.colors],
      features: v.features && v.features.length > 0 ? [...v.features] : [...resolvedCard.features],
      specsButtonLabel: v.specsButtonLabel || resolvedCard.specsButtonLabel || 'Specs',
      specOverrides: v.specOverrides ? v.specOverrides.map((o) => ({ ...o })) : [],
      dimensions: v.dimensions ? { ...v.dimensions } : undefined,
      specCategories:
        v.specCategories && v.specCategories.length > 0
          ? v.specCategories.map((cat) => ({
              title: cat.title,
              rows: (cat.rows || []).map((r) => ({ ...r })),
            }))
          : undefined,
    };
  });

  return {
    name: vehicle.name,
    slug: vehicle.slug,
    tagline: vehicle.tagline,
    category: vehicle.category,
    fuelType: vehicle.fuelType,
    startingPriceNpr: vehicle.startingPriceNpr,
    imageUrl: vehicle.imageUrl,
    description: vehicle.description,
    specs: { ...vehicle.specs },
    variants: enrichedVariants,
    colors: vehicle.colors.map((c) => ({
      ...c,
      ...(c.spin360Frames ? { spin360Frames: c.spin360Frames.map((f) => ({ ...f })) } : {}),
    })),
    highlightsText: vehicle.highlights.join('\n'),
    featured: vehicle.featured,
    isActive: vehicle.isActive,
    sortOrder: vehicle.sortOrder,
    exterior3dImageUrl: resolved.exterior3dImageUrl,
    spin360Frames: resolved.spin360Frames.map((f) => ({ ...f })),
    spin360Rows: resolved.spin360Rows,
    spin360Reverse: resolved.spin360Reverse,
    model3dStyle: resolved.model3dStyle,
    interiorTheme: resolved.interiorTheme,
    heroHighlights: resolved.heroHighlights.map((h) => ({ ...h })),
    safetyBadge: { ...resolved.safetyBadge },
    actionButtons: resolved.actionButtons.map((b) => ({ ...b })),
    dimensions: { ...resolved.dimensions },
    exploreHeading: resolved.exploreHeading,
    exploreSlides: resolved.exploreSlides.map((s) => ({ ...s })),
    featureSections: resolved.featureSections.map((sec) => ({
      ...sec,
      items: sec.items.map((item) => ({ ...item })),
    })),
    videoShowcase: { ...resolved.videoShowcase },
    trimSectionTitle: resolved.trimSectionTitle,
    gallery: resolved.gallery.map((g) => ({ ...g })),
    specCategories: resolved.specCategories.map((cat) => ({
      title: cat.title,
      rows: cat.rows.map((r) => ({ ...r })),
    })),
    brochureButtonLabel: vehicle.brochureButtonLabel || 'DOWNLOAD BROCHURE',
    brochureUrl: vehicle.brochureUrl || '',
  };
}

function ImagePickerRow({
  value,
  onChange,
  label,
  compact = false,
  uploadKind = 'vehicle_photo',
}: {
  value: string;
  onChange: (nextUrl: string) => void;
  label?: string;
  compact?: boolean;
  uploadKind?: Exclude<CmsMediaKind, 'font'>;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const uploaded = await uploadCmsMedia(file, uploadKind);
      onChange(uploaded.mediaRef);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      {label && <label className="block text-[11px] font-medium text-[#37434D]">{label}</label>}
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <div className="h-9 w-14 shrink-0 overflow-hidden bg-[#05141F] border border-slate-200">
          <VehicleImage src={value} alt="Preview" className="h-full w-full object-cover" />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-[#05141F] bg-[#05141F] px-3 text-[11px] font-semibold text-white transition hover:bg-[#BB162B] hover:border-[#BB162B] disabled:opacity-60"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
        <select
          value={STUDIO_IMAGE_ASSETS.some((a) => a.url === value) ? value : ''}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          className="h-9 w-36 shrink-0 border border-slate-300 bg-white px-2 text-[11px] focus:border-[#05141F] focus:outline-none"
        >
          <option value="">Custom / Uploaded</option>
          {STUDIO_IMAGE_ASSETS.map((asset) => (
            <option key={asset.url} value={asset.url}>
              {asset.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..., /src/assets/..., or upload"
          className="h-9 flex-1 min-w-[160px] border border-slate-300 bg-white px-2.5 text-[11px] font-mono focus:border-[#05141F] focus:outline-none"
        />
      </div>
      {uploadError && <p className="text-[11px] text-[#BB162B]">{uploadError}</p>}
    </div>
  );
}

export function VehicleEditorModal({
  isOpen,
  initialVehicle,
  onClose,
  onSave,
}: VehicleEditorModalProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('basics');
  const [form, setForm] = useState<VehicleEditorForm>(createNewVehicleForm);
  const [expandedVariantIdx, setExpandedVariantIdx] = useState<number | null>(0);
  const [specTargetIdx, setSpecTargetIdx] = useState<number>(-1); // -1 = Base Model Specs, >=0 = specific trim index
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setActiveTab('basics');
    setExpandedVariantIdx(0);
    setSpecTargetIdx(-1);
    if (initialVehicle) {
      setForm(vehicleToForm(initialVehicle));
    } else {
      setForm(createNewVehicleForm());
    }
  }, [isOpen, initialVehicle]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const highlights = form.highlightsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (form.name.trim().length < 2) {
      setActiveTab('basics');
      setError('Model name is required.');
      return;
    }
    if (form.description.trim().length < 10) {
      setActiveTab('basics');
      setError('Description must be at least 10 characters.');
      return;
    }
    if (form.variants.length === 0) {
      setActiveTab('trims');
      setError('At least one variant is required.');
      return;
    }

    const cleanedSlug = slugify(form.slug || form.name);
    if (!cleanedSlug) {
      setActiveTab('basics');
      setError('Please enter a valid URL slug.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: form.name.trim(),
          slug: cleanedSlug,
          tagline: form.tagline.trim(),
          category: form.category,
          fuelType: form.fuelType,
          startingPriceNpr: Number(form.startingPriceNpr) || 0,
          imageUrl: form.imageUrl.trim(),
          description: form.description.trim(),
          specs: form.specs,
          variants: form.variants.map((v) => ({
            name: v.name.trim() || 'Variant',
            priceNpr: Number(v.priceNpr) || 0,
            transmission: v.transmission.trim() || 'Automatic',
            powertrain: v.powertrain.trim() || form.specs.powertrain,
            colors: (v.colors || []).filter(Boolean),
            features: (v.features || []).map((f) => f.trim()).filter(Boolean),
            specsButtonLabel: (v.specsButtonLabel || 'Specs').trim(),
            specOverrides: (v.specOverrides || []).filter(
              (o) => o.category.trim() && o.label.trim() && o.value.trim(),
            ),
            ...(v.dimensions
              ? {
                  dimensions: {
                    length: v.dimensions.length.trim(),
                    width: v.dimensions.width.trim(),
                    height: v.dimensions.height.trim(),
                  },
                }
              : {}),
            ...(Array.isArray(v.specCategories) && v.specCategories.length > 0
              ? {
                  specCategories: v.specCategories
                    .map((cat) => ({
                      title: cat.title.trim(),
                      rows: cat.rows.filter((r) => r.label.trim() && r.value.trim()),
                    }))
                    .filter((cat) => cat.title && cat.rows.length > 0),
                }
              : {}),
          })),
          colors: form.colors
            .filter((c) => c.name.trim())
            .map((c) => ({
              name: c.name.trim(),
              hex: c.hex,
              ...(c.spin360Frames && c.spin360Frames.length > 0
                ? { spin360Frames: c.spin360Frames.filter((f) => f.url.trim()) }
                : {}),
            })),
          highlights: highlights.length > 0 ? highlights : ['Official Kia Nepal Warranty'],
          featured: form.featured,
          isActive: form.isActive,
          sortOrder: Number(form.sortOrder) || 1,
          exterior3dImageUrl: form.exterior3dImageUrl.trim() || form.imageUrl.trim(),
          spin360Frames: form.spin360Frames.filter((f) => f.url.trim()),
          spin360Rows: Math.max(1, Math.min(12, Number(form.spin360Rows) || 1)),
          spin360Reverse: Boolean(form.spin360Reverse),
          model3dStyle: form.model3dStyle,
          interiorTheme: form.interiorTheme,
          heroHighlights: form.heroHighlights.filter((h) => h.label.trim()),
          safetyBadge: form.safetyBadge,
          actionButtons: form.actionButtons.filter((b) => b.label.trim() && b.link.trim()),
          dimensions: form.dimensions,
          exploreHeading: form.exploreHeading.trim() || `Explore ${form.name.trim()}`,
          exploreSlides: form.exploreSlides.filter((s) => s.title.trim()),
          featureSections: form.featureSections
            .map((sec) => ({
              ...sec,
              items: sec.items.filter((item) => item.text.trim()),
            }))
            .filter((sec) => sec.heading.trim() || sec.items.length > 0),
          videoShowcase: form.videoShowcase,
          trimSectionTitle: form.trimSectionTitle.trim() || 'Meet the Family',
          gallery: form.gallery.filter((g) => g.url.trim()),
          specCategories: form.specCategories
            .map((cat) => ({
              title: cat.title.trim(),
              rows: cat.rows.filter((r) => r.label.trim() && r.value.trim()),
            }))
            .filter((cat) => cat.title && cat.rows.length > 0),
          brochureButtonLabel: form.brochureButtonLabel.trim() || 'DOWNLOAD BROCHURE',
          brochureUrl: form.brochureUrl.trim(),
        },
        initialVehicle?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: EditorTab; label: string; icon: React.ElementType }[] = [
    { id: 'basics', label: '1. Basics & 360° Exterior', icon: Sliders },
    { id: 'buttons', label: '2. Buttons & Links', icon: Link2 },
    { id: 'features', label: '3. Explore & Feature Images', icon: ImageIcon },
    { id: 'trims', label: '4. Trim Family & Colors', icon: Layers },
    { id: 'specs', label: '5. Per-Trim Specs & Gallery', icon: ListChecks },
  ];

  // Helpers for Feature Sections
  const updateFeatureSection = (secIdx: number, updater: (sec: FeatureSection) => FeatureSection) => {
    setForm((f) => ({
      ...f,
      featureSections: f.featureSections.map((sec, idx) => (idx === secIdx ? updater(sec) : sec)),
    }));
  };

  const updateFeatureItem = (
    secIdx: number,
    itemIdx: number,
    patch: Partial<FeatureBulletItem>,
  ) => {
    updateFeatureSection(secIdx, (sec) => ({
      ...sec,
      items: sec.items.map((item, idx) => (idx === itemIdx ? { ...item, ...patch } : item)),
    }));
  };

  // Helpers for Variants
  const updateVariant = (idx: number, patch: Partial<VehicleVariant>) => {
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05141F]/70 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={initialVehicle ? `Edit ${initialVehicle.name}` : 'Add new vehicle'}
    >
      <div className="bg-white w-full max-w-6xl max-h-[96vh] sm:max-h-[94vh] flex flex-col border border-slate-200 shadow-2xl">
        {/* Sticky Modal Header */}
        <div className="bg-white border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#05141F] truncate">
              {initialVehicle ? `Full CMS Editor — ${initialVehicle.name}` : 'Create New Vehicle Catalog Entry'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-2">
              Edit 360° exterior images, action buttons &amp; links, per-feature-line images, trim cards, and per-model specifications.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vehicle editor"
            className="p-2 text-slate-500 hover:text-[#05141F] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5-Tab Bar */}
        <div className="bg-[#F5F6F8] border-b border-slate-200 px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 px-3.5 sm:px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#05141F] bg-white text-[#05141F]'
                    : 'border-transparent text-slate-600 hover:text-[#05141F]'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-[#BB162B] font-medium">
                {error}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 1: BASICS, 3D STUDIO, HERO HIGHLIGHTS, SAFETY & VIDEO */}
            {/* ============================================================== */}
            {activeTab === 'basics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      Model Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={form.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setForm((f) => ({
                          ...f,
                          name,
                          slug: initialVehicle ? f.slug : slugify(name),
                        }));
                      }}
                      placeholder="e.g., The All-New K3 Seltos"
                      className="w-full h-10 px-3 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={form.slug}
                      onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                      placeholder="the-all-new-k3-seltos"
                      className="w-full h-10 px-3 text-sm font-mono border border-slate-300 focus:border-[#05141F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      Starting Price (NPR) *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={200000000}
                      value={form.startingPriceNpr}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, startingPriceNpr: Number(e.target.value) }))
                      }
                      className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-slate-300 focus:border-[#05141F] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      Tagline / Hero Subheading *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={form.tagline}
                      onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                      className="w-full h-10 px-3 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, category: e.target.value as VehicleCategory }))
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 bg-white focus:border-[#05141F] focus:outline-none"
                    >
                      <option value="EV">EV</option>
                      <option value="SUV">SUV</option>
                      <option value="MPV">MPV</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      Fuel Type
                    </label>
                    <select
                      value={form.fuelType}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, fuelType: e.target.value as FuelType }))
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 bg-white focus:border-[#05141F] focus:outline-none"
                    >
                      <option value="Electric">Electric</option>
                      <option value="Petrol">Petrol</option>
                      <option value="Diesel">Diesel</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>
                </div>

                {/* Multi-Frame Numbered 360° Exterior Sequence Uploader */}
                <Spin360Uploader
                  vehicleName={form.name}
                  fallbackImageUrl={form.exterior3dImageUrl || form.imageUrl}
                  defaultFrames={form.spin360Frames}
                  colors={form.colors}
                  rows={form.spin360Rows}
                  reverseDirection={form.spin360Reverse}
                  onChangeDefaultFrames={(frames) => setForm((f) => ({ ...f, spin360Frames: frames }))}
                  onChangeColorFrames={(colorIdx, frames) =>
                    setForm((f) => ({
                      ...f,
                      colors: f.colors.map((c, idx) =>
                        idx === colorIdx ? { ...c, spin360Frames: frames } : c,
                      ),
                    }))
                  }
                  onChangeRows={(spin360Rows) => setForm((f) => ({ ...f, spin360Rows }))}
                  onChangeReverseDirection={(spin360Reverse) =>
                    setForm((f) => ({ ...f, spin360Reverse }))
                  }
                />

                {/* Fallback Single Exterior Photo (used if no 360° frames uploaded yet) */}
                <div className="p-4 bg-[#F5F6F8] border border-slate-200 space-y-3">
                  <ImagePickerRow
                    label="Fallback Exterior Photo (shown when no 360° image set is uploaded)"
                    value={form.exterior3dImageUrl}
                    uploadKind="vehicle_3d"
                    onChange={(url) => setForm((f) => ({ ...f, exterior3dImageUrl: url }))}
                  />
                  <ImagePickerRow
                    label="Main Hero & Catalog Photograph *"
                    value={form.imageUrl}
                    uploadKind="vehicle_photo"
                    onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#37434D] mb-1">
                    Vehicle Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={1200}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className="w-full p-3 text-sm border border-slate-300 focus:border-[#05141F] focus:outline-none"
                  />
                </div>

                {/* Quick Summary Specs */}
                <div>
                  <h3 className="text-xs font-bold text-[#05141F] mb-2.5 pb-1.5 border-b border-slate-200">
                    Quick Spec Highlights (Used in Brochures &amp; Header Cards)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        ['powertrain', 'Powertrain'],
                        ['power', 'Peak Output'],
                        ['rangeOrMileage', 'Range / Mileage'],
                        ['groundClearance', 'Ground Clearance'],
                        ['seating', 'Seating Capacity'],
                        ['safety', 'Safety Package'],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="block text-[11px] text-[#37434D] mb-1">{label}</label>
                        <input
                          type="text"
                          required
                          value={form.specs[field]}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              specs: { ...f.specs, [field]: e.target.value },
                            }))
                          }
                          className="w-full h-9 px-2.5 text-xs border border-slate-300 focus:border-[#05141F] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hero Highlight Strip + Safety Rating Badge */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#05141F]">
                        Hero Bottom Feature Badges ({form.heroHighlights.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            heroHighlights: [
                              ...f.heroHighlights,
                              { icon: 'shield', label: 'New Feature Highlight' },
                            ],
                          }))
                        }
                        className="text-xs font-semibold text-[#BB162B] hover:underline"
                      >
                        + Add Badge
                      </button>
                    </div>
                    <div className="space-y-2">
                      {form.heroHighlights.map((item, idx) => (
                        <div key={idx} className="space-y-1.5 border border-slate-100 bg-[#FAFAFA] p-2">
                          <div className="flex items-center gap-2">
                            <select
                              value={item.icon}
                              onChange={(e) => {
                                const next = [...form.heroHighlights];
                                next[idx] = {
                                  ...next[idx],
                                  icon: e.target.value as HeroHighlightIcon,
                                };
                                setForm((f) => ({ ...f, heroHighlights: next }));
                              }}
                              className="h-9 px-2 text-xs border border-slate-300 bg-white"
                            >
                              <option value="adas">ADAS Shield</option>
                              <option value="sunroof">Sunroof</option>
                              <option value="display">Display</option>
                              <option value="battery">EV Battery</option>
                              <option value="shield">Safety Shield</option>
                            </select>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => {
                                const next = [...form.heroHighlights];
                                next[idx] = { ...next[idx], label: e.target.value };
                                setForm((f) => ({ ...f, heroHighlights: next }));
                              }}
                              className="h-9 flex-1 px-2.5 text-xs border border-slate-300 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm((f) => ({
                                  ...f,
                                  heroHighlights: f.heroHighlights.filter((_, i) => i !== idx),
                                }))
                              }
                              className="p-2 text-slate-400 hover:text-[#BB162B]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <CmsMediaField
                            compact
                            kind="icon"
                            label="Custom Uploaded Icon (optional — overrides preset icon)"
                            value={item.customIconUrl || ''}
                            onChange={(val) => {
                              const next = [...form.heroHighlights];
                              next[idx] = { ...next[idx], customIconUrl: val };
                              setForm((f) => ({ ...f, heroHighlights: next }));
                            }}
                            placeholder="Upload PNG/SVG icon or pick from Media Library"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#05141F]">Hero Safety Rating Badge</h3>
                      <label className="inline-flex items-center gap-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={form.safetyBadge.enabled}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              safetyBadge: { ...f.safetyBadge, enabled: e.target.checked },
                            }))
                          }
                          className="accent-[#05141F]"
                        />
                        Show on Hero
                      </label>
                    </div>
                    <input
                      type="text"
                      value={form.safetyBadge.title}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          safetyBadge: { ...f.safetyBadge, title: e.target.value },
                        }))
                      }
                      placeholder="e.g., 5-Star Bharat NCAP Rating"
                      className="w-full h-9 px-2.5 text-xs border border-slate-300"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={form.safetyBadge.adultScore}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            safetyBadge: { ...f.safetyBadge, adultScore: e.target.value },
                          }))
                        }
                        placeholder="Adult: 31.8 / 32"
                        className="h-9 px-2.5 text-xs border border-slate-300"
                      />
                      <input
                        type="text"
                        value={form.safetyBadge.childScore}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            safetyBadge: { ...f.safetyBadge, childScore: e.target.value },
                          }))
                        }
                        placeholder="Child: 45 / 49"
                        className="h-9 px-2.5 text-xs border border-slate-300"
                      />
                    </div>
                  </div>
                </div>

                {/* Video Showcase + Brochure Controls */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-bold text-[#05141F]">
                      Video Showcase Section (Bottom of Features Tab)
                    </h3>
                    <input
                      type="text"
                      value={form.videoShowcase.title}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          videoShowcase: { ...f.videoShowcase, title: e.target.value },
                        }))
                      }
                      placeholder="Video Showcase Title"
                      className="w-full h-9 px-2.5 text-xs border border-slate-300"
                    />
                    <ImagePickerRow
                      label="Thumbnail Image"
                      value={form.videoShowcase.thumbnailUrl}
                      onChange={(url) =>
                        setForm((f) => ({
                          ...f,
                          videoShowcase: { ...f.videoShowcase, thumbnailUrl: url },
                        }))
                      }
                    />
                    <CmsMediaField
                      kind="video"
                      label="Showcase Video File (MP4 / WebM / MOV) or YouTube Embed URL"
                      value={form.videoShowcase.videoUrl || ''}
                      onChange={(val) =>
                        setForm((f) => ({
                          ...f,
                          videoShowcase: { ...f.videoShowcase, videoUrl: val },
                        }))
                      }
                      placeholder="Upload video file, pick from Media Library, or paste YouTube embed URL"
                    />
                  </div>

                  <div className="border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-bold text-[#05141F]">
                      Brochure Download Button, PDF Upload &amp; Highlights
                    </h3>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Download Brochure Button Text
                      </label>
                      <input
                        type="text"
                        value={form.brochureButtonLabel}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, brochureButtonLabel: e.target.value }))
                        }
                        placeholder="DOWNLOAD BROCHURE"
                        className="w-full h-9 px-2.5 text-xs border border-slate-300"
                      />
                    </div>
                    <CmsMediaField
                      kind="pdf"
                      label="Brochure PDF File (Upload PDF or Select from Media Library)"
                      value={form.brochureUrl}
                      onChange={(val) => setForm((f) => ({ ...f, brochureUrl: val }))}
                      placeholder="Upload .pdf file or paste https://... PDF URL (blank = auto-generated)"
                    />
                    <div>
                      <label className="block text-[11px] font-medium text-[#37434D] mb-1">
                        Brochure Bullet Highlights (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={form.highlightsText}
                        onChange={(e) => setForm((f) => ({ ...f, highlightsText: e.target.value }))}
                        className="w-full p-2.5 text-xs border border-slate-300"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: ACTION BUTTONS & LINKS */}
            {/* ============================================================== */}
            {activeTab === 'buttons' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#05141F]">
                      Vehicle Page Action Buttons &amp; Destination Links
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Controls the horizontal utility action bar below the vehicle hero banner. Supports internal hash routes (e.g., <code className="font-mono">#/brochure</code>, <code className="font-mono">#/test-drive</code>) or full external URLs (<code className="font-mono">https://...</code>).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        actionButtons: [
                          ...f.actionButtons,
                          {
                            id: `btn-${Date.now()}`,
                            label: 'New Action Button',
                            link: '#/contact-us',
                            icon: 'link',
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#BB162B]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Button
                  </button>
                </div>

                <div className="space-y-3">
                  {form.actionButtons.map((btn, idx) => (
                    <div
                      key={btn.id || idx}
                      className="bg-[#F5F6F8] border border-slate-200 p-3.5 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                            Preset Icon
                          </label>
                          <select
                            value={btn.icon}
                            onChange={(e) => {
                              const next = [...form.actionButtons];
                              next[idx] = { ...next[idx], icon: e.target.value as VehicleActionIcon };
                              setForm((f) => ({ ...f, actionButtons: next }));
                            }}
                            className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                          >
                            <option value="brochure">Brochure / Book</option>
                            <option value="test_drive">Test Drive / Steering</option>
                            <option value="dealer">Dealer / Map Pin</option>
                            <option value="quote">Quote / Calculator</option>
                            <option value="link">External / Custom Link</option>
                          </select>
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                            Button Label
                          </label>
                          <input
                            type="text"
                            value={btn.label}
                            onChange={(e) => {
                              const next = [...form.actionButtons];
                              next[idx] = { ...next[idx], label: e.target.value };
                              setForm((f) => ({ ...f, actionButtons: next }));
                            }}
                            className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                            Link / Route
                          </label>
                          <input
                            type="text"
                            value={btn.link}
                            onChange={(e) => {
                              const next = [...form.actionButtons];
                              next[idx] = { ...next[idx], link: e.target.value };
                              setForm((f) => ({ ...f, actionButtons: next }));
                            }}
                            placeholder="/test-drive or https://..."
                            className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 bg-white"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-0">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                actionButtons: f.actionButtons.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-2 text-slate-400 hover:text-[#BB162B]"
                            title="Delete button"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <CmsMediaField
                        compact
                        kind="icon"
                        label="Custom Uploaded Icon (optional — overrides preset icon)"
                        value={btn.customIconUrl || ''}
                        onChange={(val) => {
                          const next = [...form.actionButtons];
                          next[idx] = { ...next[idx], customIconUrl: val };
                          setForm((f) => ({ ...f, actionButtons: next }));
                        }}
                        placeholder="Upload PNG/SVG icon or select from Media Library"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: EXPLORE CAROUSEL & FEATURE SECTIONS (PER-LINE IMAGES!) */}
            {/* ============================================================== */}
            {activeTab === 'features' && (
              <div className="space-y-8">
                {/* Explore Hotspot Carousel */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#05141F]">
                        Explore Carousel Section
                      </h3>
                      <p className="text-xs text-slate-500">
                        Horizontal highlight carousel shown right below the 3D exterior/interior studio.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          exploreSlides: [
                            ...f.exploreSlides,
                            {
                              title: 'New Highlight Angle',
                              description: 'Describe this vehicle highlight.',
                              imageUrl: f.imageUrl || STUDIO_IMAGE_ASSETS[0].url,
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3 py-1.5 text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Explore Slide
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#37434D] mb-1">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      value={form.exploreHeading}
                      onChange={(e) => setForm((f) => ({ ...f, exploreHeading: e.target.value }))}
                      className="w-full h-9 px-3 text-xs border border-slate-300"
                    />
                  </div>

                  <div className="space-y-3">
                    {form.exploreSlides.map((slide, idx) => (
                      <div key={idx} className="border border-slate-200 bg-[#F5F6F8] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-slate-500">
                            Slide #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                exploreSlides: f.exploreSlides.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-xs text-[#BB162B] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={slide.title}
                            onChange={(e) => {
                              const next = [...form.exploreSlides];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setForm((f) => ({ ...f, exploreSlides: next }));
                            }}
                            placeholder="Slide Title"
                            className="h-9 px-2.5 text-xs border border-slate-300 bg-white"
                          />
                          <input
                            type="text"
                            value={slide.description}
                            onChange={(e) => {
                              const next = [...form.exploreSlides];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setForm((f) => ({ ...f, exploreSlides: next }));
                            }}
                            placeholder="Slide Description"
                            className="h-9 px-2.5 text-xs border border-slate-300 bg-white"
                          />
                        </div>
                        <ImagePickerRow
                          value={slide.imageUrl}
                          onChange={(url) => {
                            const next = [...form.exploreSlides];
                            next[idx] = { ...next[idx], imageUrl: url };
                            setForm((f) => ({ ...f, exploreSlides: next }));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Feature Sections (INTERIOR, COMFORT, TECHNOLOGY, SAFETY...) with Per-Line Images */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#05141F]">
                        Feature Sections (Per-Line Interactive Images)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Each feature line has its own editable photo and caption. Clicking a line on the live site switches to that exact photo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          featureSections: [
                            ...f.featureSections,
                            {
                              kicker: 'NEW SECTION',
                              heading: 'Section Headline.',
                              theme: f.featureSections.length % 2 === 0 ? 'light' : 'dark',
                              imagePosition: f.featureSections.length % 2 === 0 ? 'left' : 'right',
                              caption: 'Feature showcase caption',
                              items: [
                                {
                                  text: 'New feature highlight line',
                                  imageUrl: f.imageUrl || STUDIO_IMAGE_ASSETS[0].url,
                                  caption: 'Custom photo caption for this line',
                                },
                              ],
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 bg-[#BB162B] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#9B1022]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Feature Section
                    </button>
                  </div>

                  {form.featureSections.map((section, secIdx) => (
                    <div key={secIdx} className="border border-slate-300 bg-white">
                      {/* Section Header Controls */}
                      <div className="bg-[#05141F] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-bold tracking-wider uppercase">
                          Section #{secIdx + 1}: {section.kicker || 'UNTITLED'} — {section.heading}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              featureSections: f.featureSections.filter((_, i) => i !== secIdx),
                            }))
                          }
                          className="text-xs text-red-300 hover:text-white inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete Section
                        </button>
                      </div>

                      <div className="p-4 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Kicker (e.g., INTERIOR)
                            </label>
                            <input
                              type="text"
                              value={section.kicker}
                              onChange={(e) =>
                                updateFeatureSection(secIdx, (s) => ({
                                  ...s,
                                  kicker: e.target.value,
                                }))
                              }
                              className="w-full h-9 px-2.5 text-xs border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Heading
                            </label>
                            <input
                              type="text"
                              value={section.heading}
                              onChange={(e) =>
                                updateFeatureSection(secIdx, (s) => ({
                                  ...s,
                                  heading: e.target.value,
                                }))
                              }
                              className="w-full h-9 px-2.5 text-xs border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Background Theme
                            </label>
                            <select
                              value={section.theme}
                              onChange={(e) =>
                                updateFeatureSection(secIdx, (s) => ({
                                  ...s,
                                  theme: e.target.value as 'light' | 'dark',
                                }))
                              }
                              className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                            >
                              <option value="light">Light (#F7F7F7 / White)</option>
                              <option value="dark">Dark (#05141F Kia Navy)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Photo Position
                            </label>
                            <select
                              value={section.imagePosition}
                              onChange={(e) =>
                                updateFeatureSection(secIdx, (s) => ({
                                  ...s,
                                  imagePosition: e.target.value as 'left' | 'right',
                                }))
                              }
                              className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                            >
                              <option value="left">Image Left · Lines Right</option>
                              <option value="right">Lines Left · Image Right</option>
                            </select>
                          </div>
                        </div>

                        {/* Individual Feature Lines (EACH with its own editable Image!) */}
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-[#05141F]">
                              Feature Lines &amp; Individual Line Images ({section.items.length})
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                updateFeatureSection(secIdx, (s) => ({
                                  ...s,
                                  items: [
                                    ...s.items,
                                    {
                                      text: 'New feature line',
                                      imageUrl: form.imageUrl || STUDIO_IMAGE_ASSETS[0].url,
                                      caption: '',
                                    },
                                  ],
                                }))
                              }
                              className="text-xs font-semibold text-[#BB162B] hover:underline"
                            >
                              + Add Feature Line
                            </button>
                          </div>

                          {section.items.map((item, itemIdx) => (
                            <div
                              key={itemIdx}
                              className="border border-slate-200 bg-[#F5F6F8] p-3 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono font-bold text-slate-400 w-6">
                                  #{itemIdx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={item.text}
                                  onChange={(e) =>
                                    updateFeatureItem(secIdx, itemIdx, { text: e.target.value })
                                  }
                                  placeholder="Feature line text (clickable on live page)"
                                  className="h-9 flex-1 px-2.5 text-xs border border-slate-300 bg-white font-medium"
                                />
                                <input
                                  type="text"
                                  value={item.caption || ''}
                                  onChange={(e) =>
                                    updateFeatureItem(secIdx, itemIdx, { caption: e.target.value })
                                  }
                                  placeholder="Optional photo caption"
                                  className="h-9 w-56 px-2.5 text-xs border border-slate-300 bg-white"
                                />
                                <button
                                  type="button"
                                  disabled={section.items.length <= 1}
                                  onClick={() =>
                                    updateFeatureSection(secIdx, (s) => ({
                                      ...s,
                                      items: s.items.filter((_, i) => i !== itemIdx),
                                    }))
                                  }
                                  className="p-2 text-slate-400 hover:text-[#BB162B] disabled:opacity-30"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="pl-8">
                                <ImagePickerRow
                                  compact
                                  value={item.imageUrl}
                                  onChange={(url) =>
                                    updateFeatureItem(secIdx, itemIdx, { imageUrl: url })
                                  }
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 4: TRIM FAMILY CARDS & EXTERIOR COLORS */}
            {/* ============================================================== */}
            {activeTab === 'trims' && (
              <div className="space-y-6">
                {/* Exterior Colors for 3D Studio */}
                <div className="border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-[#05141F]">
                        Exterior Paint Swatches (Drives Interactive 3D Exterior Paint) ({form.colors.length}/10)
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={form.colors.length >= 10}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          colors: [...f.colors, { name: 'Steel Gray', hex: '#525A61' }],
                        }))
                      }
                      className="text-xs font-semibold text-[#BB162B] hover:underline"
                    >
                      + Add Color Swatch
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {form.colors.map((c, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-[#F5F6F8] p-2 border border-slate-200">
                        <input
                          type="color"
                          value={c.hex}
                          onChange={(e) => {
                            const next = [...form.colors];
                            next[idx] = { ...next[idx], hex: e.target.value };
                            setForm((f) => ({ ...f, colors: next }));
                          }}
                          className="h-8 w-9 border border-slate-300 p-0.5 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) => {
                            const next = [...form.colors];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setForm((f) => ({ ...f, colors: next }));
                          }}
                          className="flex-1 h-8 px-2 text-xs border border-slate-300 bg-white"
                        />
                        <button
                          type="button"
                          disabled={form.colors.length <= 1}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              colors: f.colors.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-1.5 text-slate-400 hover:text-[#BB162B] disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Trim Family Section Title + Variant Cards */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                      <label className="text-xs font-bold text-[#05141F] whitespace-nowrap">
                        Trim Section Heading:
                      </label>
                      <input
                        type="text"
                        value={form.trimSectionTitle}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, trimSectionTitle: e.target.value }))
                        }
                        className="h-9 flex-1 max-w-xs px-3 text-xs border border-slate-300"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={form.variants.length >= 15}
                      onClick={() => {
                        const newIdx = form.variants.length;
                        setForm((f) => ({
                          ...f,
                          variants: [
                            ...f.variants,
                            {
                              name: `Trim ${newIdx + 1}`,
                              priceNpr: f.startingPriceNpr,
                              transmission: 'Automatic',
                              powertrain: f.specs.powertrain,
                              colors: f.colors.slice(0, 4).map((c) => c.hex),
                              features: [
                                '6 Airbags & ESC Standard',
                                'Connected Touchscreen Infotainment',
                                'LED Headlamps & DRLs',
                              ],
                              specsButtonLabel: 'Specs',
                              specOverrides: [],
                            },
                          ],
                        }));
                        setExpandedVariantIdx(newIdx);
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#BB162B] disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Trim Card ({form.variants.length}/15)
                    </button>
                  </div>

                  <p className="text-xs text-slate-500">
                    Each trim card displays its price, color dots, feature bullets, and a &ldquo;Specs &gt;&rdquo; button that opens the Specification tab pre-selected to that exact trim.
                  </p>

                  <div className="space-y-3">
                    {form.variants.map((variant, idx) => {
                      const expanded = expandedVariantIdx === idx;
                      return (
                        <div key={idx} className="border border-slate-300 bg-white">
                          <div className="bg-[#F5F6F8] px-4 py-3 flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setExpandedVariantIdx(expanded ? null : idx)}
                              className="flex items-center gap-2.5 text-left flex-1"
                            >
                              {expanded ? (
                                <ChevronUp className="w-4 h-4 text-slate-500" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                              )}
                              <span className="text-xs font-bold text-[#05141F]">
                                {variant.name || `Variant ${idx + 1}`}
                              </span>
                              <span className="text-xs font-mono text-slate-500">
                                NPR {(Number(variant.priceNpr) || 0).toLocaleString('en-IN')}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                · {(variant.features || []).length} card bullets ·{' '}
                                {(variant.specOverrides || []).length} spec overrides
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={form.variants.length <= 1}
                              onClick={() =>
                                setForm((f) => ({
                                  ...f,
                                  variants: f.variants.filter((_, i) => i !== idx),
                                }))
                              }
                              className="p-1.5 text-slate-400 hover:text-[#BB162B] disabled:opacity-30"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {expanded && (
                            <div className="p-4 space-y-4 border-t border-slate-200">
                              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                                <div>
                                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                    Trim Name *
                                  </label>
                                  <input
                                    type="text"
                                    value={variant.name}
                                    onChange={(e) => updateVariant(idx, { name: e.target.value })}
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                    Price (NPR) *
                                  </label>
                                  <input
                                    type="number"
                                    value={variant.priceNpr}
                                    onChange={(e) =>
                                      updateVariant(idx, { priceNpr: Number(e.target.value) })
                                    }
                                    className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                    Transmission
                                  </label>
                                  <input
                                    type="text"
                                    value={variant.transmission}
                                    onChange={(e) =>
                                      updateVariant(idx, { transmission: e.target.value })
                                    }
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                    Powertrain
                                  </label>
                                  <input
                                    type="text"
                                    value={variant.powertrain}
                                    onChange={(e) =>
                                      updateVariant(idx, { powertrain: e.target.value })
                                    }
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                    Specs Button Label
                                  </label>
                                  <input
                                    type="text"
                                    value={variant.specsButtonLabel || 'Specs'}
                                    onChange={(e) =>
                                      updateVariant(idx, { specsButtonLabel: e.target.value })
                                    }
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300"
                                  />
                                </div>
                              </div>

                              {/* Trim Card Color Dots & Card Feature Bullets */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-[11px] font-bold text-[#05141F] mb-1">
                                    Trim Card Feature Bullets (one per line)
                                  </label>
                                  <textarea
                                    rows={5}
                                    value={(variant.features || []).join('\n')}
                                    onChange={(e) =>
                                      updateVariant(idx, {
                                        features: e.target.value.split('\n'),
                                      })
                                    }
                                    placeholder="One feature highlight per line..."
                                    className="w-full p-2.5 text-xs border border-slate-300"
                                  />
                                </div>

                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-[#05141F] mb-1">
                                      Available Color Dots on This Trim Card
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                      {form.colors.map((c) => {
                                        const included = (variant.colors || []).includes(c.hex);
                                        return (
                                          <button
                                            key={c.hex + c.name}
                                            type="button"
                                            onClick={() => {
                                              const current = variant.colors || [];
                                              const next = included
                                                ? current.filter((h) => h !== c.hex)
                                                : [...current, c.hex];
                                              updateVariant(idx, { colors: next });
                                            }}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] border ${
                                              included
                                                ? 'border-[#05141F] bg-[#05141F] text-white'
                                                : 'border-slate-300 bg-white text-slate-600'
                                            }`}
                                          >
                                            <span
                                              className="h-3 w-3 rounded-full border border-white/50"
                                              style={{ backgroundColor: c.hex }}
                                            />
                                            {c.name}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Variant-Specific Spec Overrides */}
                                  <div className="border-t border-slate-200 pt-3">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <label className="text-[11px] font-bold text-[#05141F]">
                                        Variant-Specific Spec Overrides (Optional)
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateVariant(idx, {
                                            specOverrides: [
                                              ...(variant.specOverrides || []),
                                              {
                                                category:
                                                  form.specCategories[0]?.title ||
                                                  'Powertrain & Performance',
                                                label: 'Transmission',
                                                value: variant.transmission,
                                              },
                                            ],
                                          })
                                        }
                                        className="text-[11px] font-semibold text-[#BB162B] hover:underline"
                                      >
                                        + Add Spec Override
                                      </button>
                                    </div>
                                    <div className="space-y-1.5">
                                      {(variant.specOverrides || []).map(
                                        (ov: SpecOverride, ovIdx: number) => (
                                          <div key={ovIdx} className="grid grid-cols-12 gap-1.5">
                                            <input
                                              type="text"
                                              value={ov.category}
                                              onChange={(e) => {
                                                const next = [...(variant.specOverrides || [])];
                                                next[ovIdx] = { ...ov, category: e.target.value };
                                                updateVariant(idx, { specOverrides: next });
                                              }}
                                              placeholder="Category"
                                              className="col-span-4 h-8 px-2 text-[11px] border border-slate-300"
                                            />
                                            <input
                                              type="text"
                                              value={ov.label}
                                              onChange={(e) => {
                                                const next = [...(variant.specOverrides || [])];
                                                next[ovIdx] = { ...ov, label: e.target.value };
                                                updateVariant(idx, { specOverrides: next });
                                              }}
                                              placeholder="Spec Label"
                                              className="col-span-3 h-8 px-2 text-[11px] border border-slate-300"
                                            />
                                            <input
                                              type="text"
                                              value={ov.value}
                                              onChange={(e) => {
                                                const next = [...(variant.specOverrides || [])];
                                                next[ovIdx] = { ...ov, value: e.target.value };
                                                updateVariant(idx, { specOverrides: next });
                                              }}
                                              placeholder="Value for this trim"
                                              className="col-span-4 h-8 px-2 text-[11px] border border-slate-300"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                updateVariant(idx, {
                                                  specOverrides: (variant.specOverrides || []).filter(
                                                    (_, i) => i !== ovIdx,
                                                  ),
                                                })
                                              }
                                              className="col-span-1 flex items-center justify-center text-slate-400 hover:text-[#BB162B]"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 5: PER-TRIM SPECIFICATIONS, DIMENSIONS & GALLERY */}
            {/* ============================================================== */}
            {activeTab === 'specs' && (() => {
              const isTrimTarget = specTargetIdx >= 0 && specTargetIdx < form.variants.length;
              const activeTrim = isTrimTarget ? form.variants[specTargetIdx] : null;
              const activeTrimHasCustom = Boolean(
                activeTrim?.specCategories && activeTrim.specCategories.length > 0,
              );

              const activeDimensions: VehicleDimensions = isTrimTarget
                ? activeTrim?.dimensions || form.dimensions
                : form.dimensions;

              const activeSpecCategories: SpecCategory[] = isTrimTarget
                ? activeTrimHasCustom
                  ? activeTrim!.specCategories!
                  : []
                : form.specCategories;

              const setActiveDimensions = (patch: Partial<VehicleDimensions>) => {
                if (isTrimTarget && activeTrim) {
                  updateVariant(specTargetIdx, {
                    dimensions: { ...activeDimensions, ...patch },
                  });
                } else {
                  setForm((f) => ({
                    ...f,
                    dimensions: { ...f.dimensions, ...patch },
                  }));
                }
              };

              const setActiveSpecCategories = (next: SpecCategory[]) => {
                if (isTrimTarget) {
                  updateVariant(specTargetIdx, { specCategories: next });
                } else {
                  setForm((f) => ({ ...f, specCategories: next }));
                }
              };

              const initializeTrimFromBase = (targetIdx: number) => {
                const targetVariant = form.variants[targetIdx];
                if (!targetVariant) return;
                // Build a realistic pre-tailored copy using the same resolver as the live site
                const syntheticVehicle = {
                  id: initialVehicle?.id || 'draft',
                  slug: form.slug || 'draft',
                  name: form.name || 'Vehicle',
                  tagline: form.tagline,
                  category: form.category,
                  fuelType: form.fuelType,
                  startingPriceNpr: form.startingPriceNpr,
                  imageUrl: form.imageUrl,
                  description: form.description,
                  specs: form.specs,
                  variants: form.variants.map((v, idx) =>
                    idx === targetIdx ? { ...v, specCategories: undefined } : v,
                  ),
                  colors: form.colors,
                  highlights: form.highlightsText.split('\n').filter(Boolean),
                  featured: form.featured,
                  isActive: form.isActive,
                  sortOrder: form.sortOrder,
                  dimensions: form.dimensions,
                  specCategories: form.specCategories,
                } as Vehicle;
                const resolved = resolveVariantSpecifications(syntheticVehicle, targetIdx);
                updateVariant(targetIdx, {
                  dimensions: { ...resolved.dimensions },
                  specCategories: resolved.specCategories.map((c) => ({
                    title: c.title,
                    rows: c.rows.map((r) => ({ ...r })),
                  })),
                });
              };

              const copySpecsFromTrim = (sourceIdx: number) => {
                const src = form.variants[sourceIdx];
                if (!src || !isTrimTarget) return;
                const srcCats =
                  src.specCategories && src.specCategories.length > 0
                    ? src.specCategories
                    : form.specCategories;
                updateVariant(specTargetIdx, {
                  dimensions: { ...(src.dimensions || form.dimensions) },
                  specCategories: srcCats.map((c) => ({
                    title: c.title,
                    rows: c.rows.map((r) => ({ ...r })),
                  })),
                });
              };

              return (
                <div className="space-y-8">
                  {/* Per-Trim Specification Target Selector */}
                  <div className="border border-[#05141F] bg-white p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#05141F]">
                          Select Trim / Model to Edit Specifications (e.g., HTK+ vs HTX EV)
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Choose &ldquo;Base Model Defaults&rdquo; or pick any individual trim below to give that trim its own completely distinct dimensions and specification tables.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSpecTargetIdx(-1)}
                        className={`px-3 py-2 text-xs font-semibold border transition ${
                          specTargetIdx === -1
                            ? 'bg-[#05141F] text-white border-[#05141F]'
                            : 'bg-[#F5F6F8] text-[#05141F] border-slate-300 hover:border-[#05141F]'
                        }`}
                      >
                        Base Model Defaults ({form.specCategories.length} categories)
                      </button>

                      {form.variants.map((v, vIdx) => {
                        const hasCustom = Boolean(v.specCategories && v.specCategories.length > 0);
                        const selected = specTargetIdx === vIdx;
                        return (
                          <button
                            key={`${v.name}-${vIdx}`}
                            type="button"
                            onClick={() => setSpecTargetIdx(vIdx)}
                            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold border transition ${
                              selected
                                ? 'bg-[#BB162B] text-white border-[#BB162B]'
                                : 'bg-white text-[#05141F] border-slate-300 hover:border-[#05141F]'
                            }`}
                          >
                            <span>{v.name || `Trim #${vIdx + 1}`}</span>
                            <span
                              className={`px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                selected
                                  ? 'bg-white/20 text-white'
                                  : hasCustom
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {hasCustom ? 'Custom Specs' : 'Inherits Base'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {isTrimTarget && activeTrim && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 bg-[#F5F6F8] p-3">
                        <div className="text-xs text-[#05141F]">
                          Editing Trim:{' '}
                          <span className="font-bold">{activeTrim.name}</span>{' '}
                          <span className="text-slate-500">
                            ({activeTrim.powertrain} · {activeTrim.transmission})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => initializeTrimFromBase(specTargetIdx)}
                            className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3 py-1.5 text-[11px] font-semibold hover:bg-[#BB162B]"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            {activeTrimHasCustom
                              ? 'Re-Copy Base Specs'
                              : 'Customize Specs for This Trim'}
                          </button>
                          {form.variants.length > 1 && (
                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value !== '') {
                                  copySpecsFromTrim(Number(e.target.value));
                                }
                              }}
                              className="h-8 px-2 text-[11px] border border-slate-300 bg-white"
                            >
                              <option value="">Clone specs from another trim...</option>
                              {form.variants.map((other, oIdx) =>
                                oIdx === specTargetIdx ? null : (
                                  <option key={oIdx} value={oIdx}>
                                    Copy from {other.name || `Trim #${oIdx + 1}`}
                                  </option>
                                ),
                              )}
                            </select>
                          )}
                          {activeTrimHasCustom && (
                            <button
                              type="button"
                              onClick={() =>
                                updateVariant(specTargetIdx, {
                                  specCategories: undefined,
                                  dimensions: undefined,
                                })
                              }
                              className="border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:border-[#BB162B] hover:text-[#BB162B]"
                            >
                              Revert to Base
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Vehicle / Trim Dimensions Blueprint */}
                  <div className="border border-slate-200 bg-[#F5F6F8] p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#05141F]">
                      {isTrimTarget && activeTrim
                        ? `${activeTrim.name} — Dimensions Blueprint Strip`
                        : 'Base Model — Dimensions Blueprint Strip (Specification Tab)'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#37434D] mb-1">
                          Overall Length
                        </label>
                        <input
                          type="text"
                          value={activeDimensions.length}
                          onChange={(e) => setActiveDimensions({ length: e.target.value })}
                          className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#37434D] mb-1">
                          Overall Width
                        </label>
                        <input
                          type="text"
                          value={activeDimensions.width}
                          onChange={(e) => setActiveDimensions({ width: e.target.value })}
                          className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#37434D] mb-1">
                          Overall Height
                        </label>
                        <input
                          type="text"
                          value={activeDimensions.height}
                          onChange={(e) => setActiveDimensions({ height: e.target.value })}
                          className="w-full h-9 px-3 text-xs border border-slate-300 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Per-Trim or Base Specification Accordion Categories */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#05141F]">
                          {isTrimTarget && activeTrim
                            ? `${activeTrim.name} — Custom Specification Categories (${activeSpecCategories.length})`
                            : `Base Model Specification Categories (${activeSpecCategories.length})`}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {isTrimTarget && activeTrim
                            ? activeTrimHasCustom
                              ? `Showing independent specification tables saved exclusively for ${activeTrim.name}.`
                              : `${activeTrim.name} currently inherits Base Model specs (auto-tailored with its powertrain & features). Click "Customize Specs for This Trim" above or "+ Add Spec Category" to give it a fully independent spec sheet.`
                            : 'Default specification categories used by any trim that does not define its own custom trim specs.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSpecCategories([
                            ...activeSpecCategories,
                            {
                              title: 'New Specification Category',
                              rows: [{ label: 'Feature / Metric', value: 'Standard' }],
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#BB162B]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Spec Category
                      </button>
                    </div>

                    {isTrimTarget && !activeTrimHasCustom && (
                      <div className="border border-dashed border-slate-300 bg-[#F5F6F8] p-6 text-center space-y-3">
                        <p className="text-xs text-slate-600">
                          <strong>{activeTrim?.name}</strong> is currently inheriting Base Model specs. Click below to copy the base specs into <strong>{activeTrim?.name}</strong> so you can edit every category and row specifically for this trim.
                        </p>
                        <button
                          type="button"
                          onClick={() => initializeTrimFromBase(specTargetIdx)}
                          className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-4 py-2 text-xs font-semibold hover:bg-[#BB162B]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy Base Specs &amp; Customize {activeTrim?.name}
                        </button>
                      </div>
                    )}

                    {activeSpecCategories.map((cat, catIdx) => (
                      <div key={catIdx} className="border border-slate-300 bg-white p-4 space-y-3">
                        <div className="flex items-center gap-3">
                          <input
                            type="text"
                            value={cat.title}
                            onChange={(e) => {
                              const next = [...activeSpecCategories];
                              next[catIdx] = { ...next[catIdx], title: e.target.value };
                              setActiveSpecCategories(next);
                            }}
                            className="h-9 flex-1 px-3 text-xs font-bold border border-slate-300 bg-[#F5F6F8]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...activeSpecCategories];
                              next[catIdx] = {
                                ...next[catIdx],
                                rows: [...next[catIdx].rows, { label: '', value: '' }],
                              };
                              setActiveSpecCategories(next);
                            }}
                            className="text-xs font-semibold text-[#05141F] border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                          >
                            + Row
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveSpecCategories(
                                activeSpecCategories.filter((_, i) => i !== catIdx),
                              )
                            }
                            className="p-2 text-slate-400 hover:text-[#BB162B]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-2">
                          {cat.rows.map((row, rowIdx) => (
                            <div key={rowIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                value={row.label}
                                onChange={(e) => {
                                  const next = [...activeSpecCategories];
                                  const rows = [...next[catIdx].rows];
                                  rows[rowIdx] = { ...rows[rowIdx], label: e.target.value };
                                  next[catIdx] = { ...next[catIdx], rows };
                                  setActiveSpecCategories(next);
                                }}
                                placeholder="Specification Label"
                                className="col-span-5 h-8 px-2.5 text-xs border border-slate-300"
                              />
                              <input
                                type="text"
                                value={row.value}
                                onChange={(e) => {
                                  const next = [...activeSpecCategories];
                                  const rows = [...next[catIdx].rows];
                                  rows[rowIdx] = { ...rows[rowIdx], value: e.target.value };
                                  next[catIdx] = { ...next[catIdx], rows };
                                  setActiveSpecCategories(next);
                                }}
                                placeholder="Specification Value"
                                className="col-span-6 h-8 px-2.5 text-xs border border-slate-300"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...activeSpecCategories];
                                  next[catIdx] = {
                                    ...next[catIdx],
                                    rows: next[catIdx].rows.filter((_, i) => i !== rowIdx),
                                  };
                                  setActiveSpecCategories(next);
                                }}
                                className="col-span-1 flex justify-center text-slate-400 hover:text-[#BB162B]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                {/* Gallery Items */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <h3 className="text-sm font-bold text-[#05141F]">
                      Photo Gallery Tab ({form.gallery.length} Photos)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          gallery: [
                            ...f.gallery,
                            {
                              url: f.imageUrl || STUDIO_IMAGE_ASSETS[0].url,
                              category: 'Exterior',
                              caption: 'Gallery image caption',
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 bg-[#05141F] text-white px-3 py-1.5 text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Gallery Photo
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {form.gallery.map((g, gIdx) => (
                      <div
                        key={gIdx}
                        className="border border-slate-200 bg-[#F5F6F8] p-3 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <select
                            value={g.category}
                            onChange={(e) => {
                              const next = [...form.gallery];
                              next[gIdx] = {
                                ...next[gIdx],
                                category: e.target.value as 'Exterior' | 'Interior',
                              };
                              setForm((f) => ({ ...f, gallery: next }));
                            }}
                            className="h-9 px-2.5 text-xs border border-slate-300 bg-white"
                          >
                            <option value="Exterior">Exterior</option>
                            <option value="Interior">Interior</option>
                          </select>
                          <input
                            type="text"
                            value={g.caption}
                            onChange={(e) => {
                              const next = [...form.gallery];
                              next[gIdx] = { ...next[gIdx], caption: e.target.value };
                              setForm((f) => ({ ...f, gallery: next }));
                            }}
                            placeholder="Photo caption"
                            className="h-9 flex-1 px-2.5 text-xs border border-slate-300 bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                gallery: f.gallery.filter((_, i) => i !== gIdx),
                              }))
                            }
                            className="p-2 text-slate-400 hover:text-[#BB162B]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <ImagePickerRow
                          compact
                          value={g.url}
                          onChange={(url) => {
                            const next = [...form.gallery];
                            next[gIdx] = { ...next[gIdx], url };
                            setForm((f) => ({ ...f, gallery: next }));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              );
            })()}
          </div>

          {/* Sticky Modal Footer */}
          <div className="bg-white border-t border-slate-200 px-4 py-3 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 shrink-0">
            <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-[#05141F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="accent-[#05141F]"
                />
                Published
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[#05141F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="accent-[#05141F]"
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[#05141F]">
                Order:
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                  className="w-16 h-8 px-2 font-mono border border-slate-300"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-[#37434D] hover:text-[#05141F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white text-xs font-semibold px-5 sm:px-6 py-2.5 transition-colors whitespace-nowrap"
              >
                {saving
                  ? 'Saving...'
                  : initialVehicle
                    ? 'Save All Vehicle Changes'
                    : 'Publish New Vehicle'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
