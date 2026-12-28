export type VehicleCategory = 'EV' | 'SUV' | 'MPV';
export type FuelType = 'Electric' | 'Petrol' | 'Diesel' | 'Hybrid';
export type OfferCategory = 'PRESS' | 'EVENTS' | 'OFFERS' | 'RECALLS';
export type FacilityType = 'Showroom' | 'Service Center' | 'Showroom & Service' | 'EV Charging Hub';
export type BookingType = 'test_drive' | 'service' | 'inquiry' | 'valuation' | 'custom_form';
export type BookingStatus = 'new' | 'contacted' | 'scheduled' | 'completed' | 'cancelled';
export type AdminRole = 'super_admin' | 'cms_editor';

export type Model3DStyle = 'suv' | 'compact_suv' | 'ev_crossover' | 'flagship_ev' | 'mpv';
export type InteriorTheme = 'dark' | 'dual_tone' | 'sage_xline';
export type HeroHighlightIcon = 'adas' | 'sunroof' | 'display' | 'battery' | 'shield';
export type VehicleActionIcon = 'brochure' | 'test_drive' | 'dealer' | 'quote' | 'link';
export type HomeTileIcon = 'steering' | 'map_pin' | 'book' | 'kia_logo' | 'calendar' | 'phone';

export interface VehicleSpecs {
  powertrain: string;
  power: string;
  rangeOrMileage: string;
  groundClearance: string;
  seating: string;
  safety: string;
}

export interface SpecOverride {
  category: string;
  label: string;
  value: string;
}

export interface VehicleVariant {
  name: string;
  priceNpr: number;
  transmission: string;
  powertrain: string;
  colors?: string[];
  features?: string[];
  specsButtonLabel?: string;
  specOverrides?: SpecOverride[];
  dimensions?: VehicleDimensions;
  specCategories?: SpecCategory[];
}

export interface Spin360Frame {
  url: string;
  fileName?: string;
}

export interface VehicleColor {
  name: string;
  hex: string;
  spin360Frames?: Spin360Frame[];
}

export interface HeroHighlightItem {
  icon: HeroHighlightIcon;
  label: string;
  customIconUrl?: string;
}

export interface SafetyBadgeConfig {
  enabled: boolean;
  title: string;
  adultScore: string;
  childScore: string;
}

export interface VehicleActionButton {
  id: string;
  label: string;
  link: string;
  icon: VehicleActionIcon;
  customIconUrl?: string;
}

export interface VehicleDimensions {
  length: string;
  width: string;
  height: string;
}

export interface ExploreHotspot {
  title: string;
  description: string;
  imageUrl: string;
}

export interface FeatureBulletItem {
  text: string;
  imageUrl: string;
  caption?: string;
}

export interface FeatureSection {
  kicker: string;
  heading: string;
  theme: 'light' | 'dark';
  imagePosition: 'left' | 'right';
  caption: string;
  items: FeatureBulletItem[];
}

export interface VideoShowcaseConfig {
  title: string;
  thumbnailUrl: string;
  videoUrl?: string;
}

export interface GalleryItem {
  url: string;
  category: 'Exterior' | 'Interior';
  caption: string;
}

export interface SpecRow {
  label: string;
  value: string;
}

export interface SpecCategory {
  title: string;
  rows: SpecRow[];
}

export interface Vehicle {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: VehicleCategory;
  fuelType: FuelType;
  startingPriceNpr: number;
  imageUrl: string;
  description: string;
  specs: VehicleSpecs;
  variants: VehicleVariant[];
  colors: VehicleColor[];
  highlights: string[];
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  // Extended 100% CMS-editable vehicle catalog fields
  exterior3dImageUrl?: string;
  spin360Frames?: Spin360Frame[];
  spin360Rows?: number;
  spin360Reverse?: boolean;
  model3dStyle?: Model3DStyle;
  interiorTheme?: InteriorTheme;
  heroHighlights?: HeroHighlightItem[];
  safetyBadge?: SafetyBadgeConfig;
  actionButtons?: VehicleActionButton[];
  dimensions?: VehicleDimensions;
  exploreHeading?: string;
  exploreSlides?: ExploreHotspot[];
  featureSections?: FeatureSection[];
  videoShowcase?: VideoShowcaseConfig;
  trimSectionTitle?: string;
  gallery?: GalleryItem[];
  specCategories?: SpecCategory[];
  brochureButtonLabel?: string;
  brochureUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetVehicleSlug: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Offer {
  id: string;
  title: string;
  category: OfferCategory;
  summary: string;
  details: string;
  highlightMetric: string;
  validUntil: string;
  imageUrl?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Showroom {
  id: string;
  name: string;
  city: string;
  province: string;
  facilityType: FacilityType;
  address: string;
  phone: string;
  email: string;
  hours: string;
  contactPerson: string;
  lat: number;
  lng: number;
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Booking {
  id: string;
  type: BookingType;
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
  status: BookingStatus;
  adminNotes: string;
  submittedByUid: string;
  formKey?: string;
  formTitle?: string;
  routedToEmail?: string;
  emailStatus?: 'sent' | 'skipped_not_configured' | 'failed';
  extraFields?: Record<string, string>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  distributorName: string;
  hotline: string;
  ntcTollFree: string;
  ncellTollFree: string;
  supportEmail: string;
  headquarters: string;
  announcementEnabled: boolean;
  announcementText: string;
  evWarrantyHighlight: string;
  // Storefront Favicon & SEO Metadata
  faviconUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogImageUrl?: string;
  canonicalUrl?: string;
  robotsDirective?: string;
  twitterHandle?: string;
  googleSiteVerification?: string;
  themeColor?: string;
  seeded: boolean;
  updatedAt?: unknown;
}

// ============================================================================
// Full Live-Site CMS Content (Homepage, Navigation, Footer, Pages & Legal)
// Stored at cmsPages/site_content
// ============================================================================
export interface HeroFloatingButton {
  id: string;
  label: string;
  badgeText: string;
  link: string;
  posX: number; // 5–95 (% from left)
  posY: number; // 15–90 (% from top)
  bgColor: string;
}

export interface HomeActionTile {
  id: string;
  title: string;
  link: string;
  icon: HomeTileIcon;
  customIconUrl?: string;
  bgImageUrl?: string;
  bgColor: string;
  textColor: string;
  underline: boolean;
}

export interface NavLinkItem {
  label: string;
  desc: string;
  link: string;
}

export interface FooterLinkItem {
  label: string;
  link: string;
}

export interface ServiceHubCard {
  id: string;
  title: string;
  desc: string;
  cta: string;
  link: string;
  icon: 'map_pin' | 'calendar' | 'message';
  customIconUrl?: string;
}

export interface LegalSectionItem {
  id: string;
  title: string;
  paragraphs: string[];
}

export type BuiltInFormKey =
  | 'contact'
  | 'test_drive'
  | 'sale_enquiry'
  | 'book_service'
  | 'service_enquiry'
  | 'evaluate';

export type CustomFieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'number'
  | 'date'
  | 'select'
  | 'radio'
  | 'textarea'
  | 'checkbox'
  | 'section_heading';

export type CmsFormFieldWidth = 'full' | 'half' | 'third';

export type CmsFormDynamicSource =
  | 'none'
  | 'vehicles'
  | 'showrooms'
  | 'service_centers'
  | 'nepal_provinces'
  | 'nepal_districts'
  | 'years'
  | 'car_brands'
  | 'car_models'
  | 'service_types'
  | 'time_slots';

export type CmsFormFieldRole =
  | 'none'
  | 'fullName'
  | 'email'
  | 'phone'
  | 'vehicleName'
  | 'showroomName'
  | 'preferredDate'
  | 'registrationNumber'
  | 'serviceType'
  | 'message'
  | 'province'
  | 'district'
  | 'brand'
  | 'carModel'
  | 'modelYear'
  | 'mileage'
  | 'condition'
  | 'owners';

export interface CmsFormField {
  id: string;
  label: string;
  placeholder?: string;
  type: CustomFieldType;
  required?: boolean;
  options?: string[];
  width?: CmsFormFieldWidth;
  helpText?: string;
  dynamicSource?: CmsFormDynamicSource;
  mappedRole?: CmsFormFieldRole;
}

export interface CmsFormLayoutConfig {
  style: 'single_column' | 'two_column' | 'split_card' | 'compact_boxed';
  maxWidth: 'narrow' | 'standard' | 'wide';
  submitAlign: 'left' | 'center' | 'full';
  submitVariant: 'dark' | 'red' | 'outline';
  showPrivacyBox: boolean;
  sidePanelTitle?: string;
  sidePanelBody?: string;
}

export interface CmsFormConfig {
  key: string;
  name: string;
  title: string;
  subtitle: string;
  submitButtonLabel: string;
  privacyNotice: string;
  privacyCheckboxLabel: string;
  successHeading: string;
  successMessage: string;
  recipientEmail: string;
  ccEmail?: string;
  emailSubjectTemplate: string;
  sendAutoReply?: boolean;
  autoReplySubject?: string;
  autoReplyMessage?: string;
  sectionLabels?: Record<string, string>;
  layout?: CmsFormLayoutConfig;
  fields?: CmsFormField[];
  extraFields?: CmsFormField[];
}

export interface CmsCustomFormPage extends CmsFormConfig {
  slug: string;
  isActive: boolean;
  fields: CmsFormField[];
}

export type CmsMenuGroup = 'Buy' | 'Service' | 'Discover Kia' | 'Custom';

export interface CmsCustomPage {
  id: string;
  title: string;
  subtitle: string;
  slug: string; // clean route path e.g. "/ev-charging" or "/buy/corporate-fleet"
  menuGroup: CmsMenuGroup;
  menuDescription?: string;
  showInHeaderMenu?: boolean;
  showInFooter?: boolean;
  isActive: boolean;
  heroEnabled?: boolean;
  heroEyebrow?: string;
  heroImageUrl?: string;
  heroOverlayOpacity?: number;
  introText?: string;
  blocks: CmsPageBlock[];
  includeContactMap?: boolean;
  contactDetails?: CmsContactDetailsConfig;
  includeForm?: boolean;
  formConfig?: CmsFormConfig;
  createdAt?: string;
  updatedAt?: string;
}

export type CmsPageKey =
  | 'emi_calculator'
  | 'evaluate'
  | 'brochure'
  | 'test_drive'
  | 'sale_enquiry'
  | 'dealers'
  | 'service_hub'
  | 'service_centers'
  | 'book_service'
  | 'service_enquiry'
  | 'news'
  | 'contact'
  | 'terms'
  | 'privacy';

export type CmsPageBlockType =
  | 'rich_text'
  | 'image_text'
  | 'video'
  | 'cta_banner'
  | 'cards_grid'
  | 'faq';

export interface CmsPageBlockItem {
  id: string;
  title: string;
  description: string;
  iconUrl?: string;
  link?: string;
}

export interface CmsPageBlock {
  id: string;
  type: CmsPageBlockType;
  placement?: 'above' | 'below';
  theme?: 'light' | 'dark' | 'gray' | 'tinted';
  kicker?: string;
  eyebrow?: string;
  heading?: string;
  body?: string;
  imageUrl?: string;
  videoUrl?: string;
  imagePosition?: 'left' | 'right';
  ctaLabel?: string;
  ctaLink?: string;
  mediaUrl?: string;
  mediaPosition?: 'left' | 'right';
  buttonLabel?: string;
  buttonLink?: string;
  items?: CmsPageBlockItem[];
}

export interface CmsPageConfig {
  heroEnabled?: boolean;
  heroEyebrow?: string;
  heroImageUrl?: string;
  heroOverlayOpacity?: number;
  introText?: string;
  blocks?: CmsPageBlock[];
}

export interface CmsContactDetailItem {
  id: string;
  label: string;
  value: string;
  link?: string;
  href?: string;
  iconUrl?: string;
  iconType?: 'map_pin' | 'phone' | 'mail' | 'clock' | 'building' | 'globe';
  customIconUrl?: string;
}

export interface CmsContactDetailsConfig {
  enabled: boolean;
  sectionHeading: string;
  sectionEyebrow?: string;
  sectionTitle?: string;
  sectionSubtitle?: string;
  companyName: string;
  address: string;
  phone: string;
  tollFree: string;
  secondaryPhone?: string;
  email: string;
  hours: string;
  businessHours?: string;
  extraItems?: CmsContactDetailItem[];
  mapEnabled?: boolean;
  mapPinTitle: string;
  mapPinAddress: string;
  mapLat: number;
  mapLng: number;
  mapZoom: number;
  mapDirectionsUrl?: string;
  directionsLabel?: string;
}

export interface CmsSiteContent {
  homepage: {
    heroImageUrl: string;
    heroAlt: string;
    heroButtons: HeroFloatingButton[];
    splitImageUrl: string;
    splitImageAlt: string;
    splitImageLink: string;
    actionTiles: HomeActionTile[];
  };
  navigation: {
    logoUrl: string;
    logoLightUrl: string;
    logoHeightPx: number;
    vehicleLabel: string;
    buyLabel: string;
    serviceLabel: string;
    discoverLabel: string;
    vehicleMenuTitle: string;
    vehicleMenuCtaLabel: string;
    vehicleMenuCtaLink: string;
    buyLinks: NavLinkItem[];
    serviceLinks: NavLinkItem[];
    discoverLinks: NavLinkItem[];
  };
  theme: {
    fontMode: 'default' | 'google' | 'custom_upload';
    fontFamily: string;
    googleFontUrl: string;
    customFontMediaRef: string;
    customFontFileName: string;
    baseFontSizePx?: number;
    headingScale?: number;
    lineHeight?: number;
  };
  footer: {
    description: string;
    serviceHeading: string;
    serviceLinks: FooterLinkItem[];
    aboutHeading: string;
    aboutLinks: FooterLinkItem[];
    socialLinks: {
      facebook: string;
      instagram: string;
      tiktok: string;
      youtube: string;
      linkedin: string;
      x: string;
    };
    socialIcons?: {
      facebook?: string;
      instagram?: string;
      tiktok?: string;
      youtube?: string;
      linkedin?: string;
      x?: string;
    };
    copyrightText: string;
  };
  pages: {
    emiTitle: string;
    emiPreviewPlaceholder: string;
    emiParametersTitle: string;
    emiParametersSubtitle: string;
    emiCalculateLabel: string;
    emiBookOnlineLabel: string;
    emiBookOnlineLink: string;
    emiResetLabel: string;
    evaluateBadge: string;
    evaluateTitle: string;
    evaluateSubtitle: string;
    evaluateCustomerHeading: string;
    evaluateVehicleHeading: string;
    evaluateDisclaimer: string;
    evaluateResultTitle: string;
    evaluateExchangeCtaLabel: string;
    evaluateExchangeCtaLink: string;
    brochureTitle: string;
    brochureSubtitle: string;
    brochureButtonLabel: string;
    brochureDefaultPdfUrl?: string;
    serviceHubTitle: string;
    tollFreeIntro: string;
    serviceHubCards: ServiceHubCard[];
    serviceCentersTitle: string;
    serviceCentersSearchLabel: string;
    serviceCentersSearchPlaceholder: string;
    serviceCentersProvinceLabel: string;
    serviceCentersBookLabel: string;
    bookServiceTitle: string;
    bookServiceStep1Title: string;
    bookServiceStep2Title: string;
    bookServiceStep2Subtitle: string;
    bookServiceStep3Title: string;
    bookServiceAppointmentSubtitle: string;
    serviceEnquiryTitle: string;
    dealersTitle: string;
    dealersSearchLabel: string;
    dealersSearchPlaceholder: string;
    dealersProvinceLabel: string;
    newsTitle: string;
    newsSubtitle: string;
    contactTitle: string;
    contactSubtitle: string;
    contactDetails?: CmsContactDetailsConfig;
    testDriveTitle: string;
    testDriveSubtitle: string;
    quoteTitle: string;
    quoteSubtitle: string;
    termsTitle: string;
    termsIntro: string[];
    termsTocHeading: string;
    termsSections: LegalSectionItem[];
    privacyTitle: string;
    privacyTocHeading: string;
    privacyIntro: string[];
    privacySections: LegalSectionItem[];
    pageConfigs?: Partial<Record<CmsPageKey, CmsPageConfig>>;
    deletedPages?: CmsPageKey[];
  };
  forms: Record<BuiltInFormKey, CmsFormConfig>;
  customForms: CmsCustomFormPage[];
  customPages: CmsCustomPage[];
  updatedAt?: unknown;
}

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  createdAt?: string;
}

export interface AdminSessionUser {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  source: 'env' | 'db';
}

export type CmsMediaKind =
  | 'hero'
  | 'vehicle_3d'
  | 'vehicle_photo'
  | 'logo'
  | 'font'
  | 'pdf'
  | 'video'
  | 'icon';

export interface CmsMediaAsset {
  id: string;
  kind: CmsMediaKind;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  rawFileName?: string;
  sizeBytes?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CmsMediaListItem {
  id: string;
  mediaRef: string;
  kind: CmsMediaKind;
  fileName: string;
  mimeType: string;
  url: string;
  sizeBytes: number;
  createdAt: string;
}

export const SLUG_REGEX = /^[a-z0-9-]+$/;
export const PHONE_REGEX = /^[0-9+\-\s(),]{7,36}$/;
export const DOC_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const NEPAL_PROVINCES = [
  'Koshi Province',
  'Madhesh Province',
  'Bagmati Province',
  'Gandaki Province',
  'Lumbini Province',
  'Karnali Province',
  'Sudurpashchim Province',
] as const;

export const NEPAL_DISTRICTS_BY_PROVINCE: Record<string, string[]> = {
  'Koshi Province': ['Jhapa', 'Morang', 'Sunsari', 'Ilam', 'Dhankuta', 'Udayapur'],
  'Madhesh Province': ['Dhanusha', 'Parsa', 'Bara', 'Siraha', 'Saptari', 'Sarlahi'],
  'Bagmati Province': ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Chitwan', 'Makwanpur', 'Kavrepalanchok'],
  'Gandaki Province': ['Kaski', 'Tanahun', 'Syangja', 'Nawalpur', 'Gorkha', 'Baglung'],
  'Lumbini Province': ['Rupandehi', 'Banke', 'Dang', 'Kapilvastu', 'Palpa', 'Bardiya'],
  'Karnali Province': ['Surkhet', 'Dailekh', 'Jumla', 'Salyan'],
  'Sudurpashchim Province': ['Kailali', 'Kanchanpur', 'Doti', 'Dadeldhura'],
};

/**
 * Formats an amount in Nepali numbering system (e.g., NPR 59,90,000 or NPR 1,79,90,000)
 */
export function formatNpr(amount: number): string {
  if (!Number.isFinite(amount)) return 'NPR 0';
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(rounded);
  return `NPR ${formatted}`;
}

export function formatNprCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Price on request';
  if (amount >= 10000000) {
    return `NPR ${(amount / 10000000).toFixed(2)} Cr`;
  }
  return `NPR ${(amount / 100000).toFixed(2)} Lakh`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
