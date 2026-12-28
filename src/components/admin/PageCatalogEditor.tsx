import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  Film,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Layout,
  LayoutGrid,
  Mail,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  createDefaultCustomFormFields,
  DEFAULT_FORM_FIELDS_BY_KEY,
  DEFAULT_FORM_LAYOUT,
} from '../../data/siteContentDefaults';
import {
  BuiltInFormKey,
  CmsContactDetailItem,
  CmsContactDetailsConfig,
  CmsCustomPage,
  CmsFormConfig,
  CmsMenuGroup,
  CmsPageBlock,
  CmsPageBlockItem,
  CmsPageBlockType,
  CmsPageConfig,
  CmsPageKey,
  CmsSiteContent,
  LegalSectionItem,
  ServiceHubCard,
  Vehicle,
  slugify,
} from '../../types/cms';
import { GoogleLocationMap } from '../GoogleLocationMap';
import { FormSchemaEditor } from './FormSchemaEditor';
import { CmsMediaField } from './MediaLibraryManager';

interface PageCatalogEditorProps {
  siteContent: CmsSiteContent;
  vehicles: Vehicle[];
  onSaveSiteContent: (content: CmsSiteContent) => Promise<void>;
  onSaveVehicle: (
    payload: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}

type BuiltInMenuGroup = 'buy' | 'service' | 'discover';
type CatalogFilter = 'all' | 'buy' | 'service' | 'discover' | 'custom' | 'trash';

interface PageDefinition {
  key: CmsPageKey;
  menuGroup: BuiltInMenuGroup;
  menuLabel: string;
  name: string;
  route: string;
  description: string;
  formKey?: BuiltInFormKey;
}

const PAGE_DEFINITIONS: PageDefinition[] = [
  // BUY MENU
  {
    key: 'emi_calculator',
    menuGroup: 'buy',
    menuLabel: 'Buy Menu',
    name: 'EMI Calculator',
    route: '/buy/emi-calculator',
    description: 'Monthly vehicle financing calculator, headings, labels, and Book Online button.',
  },
  {
    key: 'evaluate',
    menuGroup: 'buy',
    menuLabel: 'Buy Menu',
    name: 'Evaluate Your Car',
    route: '/buy/evaluate',
    description:
      'Official Nepal market car valuation form, editable form layout & fields, disclaimer, and email routing.',
    formKey: 'evaluate',
  },
  {
    key: 'brochure',
    menuGroup: 'buy',
    menuLabel: 'Buy Menu',
    name: 'Download Brochure',
    route: '/brochure',
    description: 'Brochure catalog page copy plus PDF uploads for every vehicle model.',
  },
  {
    key: 'test_drive',
    menuGroup: 'buy',
    menuLabel: 'Buy Menu',
    name: 'Book a Test Drive',
    route: '/test-drive',
    description: 'Test drive booking page copy, editable form layout & fields, and email routing.',
    formKey: 'test_drive',
  },
  {
    key: 'sale_enquiry',
    menuGroup: 'buy',
    menuLabel: 'Buy Menu',
    name: 'Request a Quote',
    route: '/sale-enquiry',
    description: 'Sales quote request page, editable form layout & fields, and email routing.',
    formKey: 'sale_enquiry',
  },
  {
    key: 'dealers',
    menuGroup: 'buy',
    menuLabel: 'Buy Menu',
    name: 'Find a Dealer',
    route: '/dealers',
    description: 'Authorized Kia Nepal showroom locator search labels, filters, and custom sections.',
  },
  // SERVICE MENU
  {
    key: 'service_hub',
    menuGroup: 'service',
    menuLabel: 'Service Menu',
    name: 'Service & Support',
    route: '/service',
    description: 'Service hub title, toll-free copy, and action cards with custom icon uploads.',
  },
  {
    key: 'service_centers',
    menuGroup: 'service',
    menuLabel: 'Service Menu',
    name: 'Service Centers',
    route: '/service/centers',
    description: 'Workshop locator labels, search placeholders, and Book a Service button text.',
  },
  {
    key: 'book_service',
    menuGroup: 'service',
    menuLabel: 'Service Menu',
    name: 'Book a Service',
    route: '/service/book-a-service',
    description: 'Service appointment booking page copy, editable form layout & fields, and email routing.',
    formKey: 'book_service',
  },
  {
    key: 'service_enquiry',
    menuGroup: 'service',
    menuLabel: 'Service Menu',
    name: 'Service Enquiry',
    route: '/service/enquiry',
    description: 'After-sales enquiry page copy, editable form layout & fields, and email routing.',
    formKey: 'service_enquiry',
  },
  // DISCOVER KIA MENU
  {
    key: 'news',
    menuGroup: 'discover',
    menuLabel: 'Discover Kia Menu',
    name: 'News & PR',
    route: '/news',
    description: 'Press releases & newsroom header copy plus modular editorial content blocks.',
  },
  {
    key: 'contact',
    menuGroup: 'discover',
    menuLabel: 'Discover Kia Menu',
    name: 'Contact Us',
    route: '/contact-us',
    description:
      'Editable contact details, interactive Google Map pin location, and full drag/edit contact form.',
    formKey: 'contact',
  },
  {
    key: 'terms',
    menuGroup: 'discover',
    menuLabel: 'Discover Kia Menu',
    name: 'Terms of Use',
    route: '/terms-of-use',
    description: 'Legal clauses, table of contents heading, and introductory paragraphs.',
  },
  {
    key: 'privacy',
    menuGroup: 'discover',
    menuLabel: 'Discover Kia Menu',
    name: 'Privacy Policy',
    route: '/privacy-policy',
    description: 'Privacy policy sections, data governance clauses, and intro copy.',
  },
];

const DEFAULT_CONTACT_DETAILS: CmsContactDetailsConfig = {
  enabled: true,
  sectionHeading: 'Head Office & Flagship Showroom',
  companyName: 'Continental Trading Enterprises Pvt. Ltd.',
  address: 'Gairidhara, Kathmandu, Nepal',
  phone: '+977-1-4542000',
  tollFree: 'NTC: 1810-5000-123 | Ncell: 980-1571-037',
  email: 'customercare@kia.com.np',
  hours: 'Sun – Fri: 9:30 AM – 6:00 PM',
  mapLat: 27.7172,
  mapLng: 85.324,
  mapZoom: 15,
  mapPinTitle: 'Kia Nepal — Continental Trading Enterprises',
  mapPinAddress: 'Gairidhara, Kathmandu 44600, Nepal',
  mapDirectionsUrl: '',
  extraItems: [],
};

function createEmptyBlock(type: CmsPageBlockType): CmsPageBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'image_text':
      return {
        id,
        type,
        placement: 'below',
        theme: 'light',
        kicker: 'HIGHLIGHT',
        heading: 'Built for Every Journey in Nepal',
        body: 'Share detailed model insights, ownership benefits, or service guarantees alongside an uploaded photo.',
        imageUrl: '',
        imagePosition: 'left',
        ctaLabel: 'Learn More',
        ctaLink: '/contact-us',
      };
    case 'video':
      return {
        id,
        type,
        placement: 'below',
        theme: 'dark',
        kicker: 'VIDEO FEATURE',
        heading: 'Watch the Official Overview',
        body: 'Upload an MP4/WebM video file directly or paste a YouTube embed URL.',
        imageUrl: '',
        videoUrl: '',
      };
    case 'cta_banner':
      return {
        id,
        type,
        placement: 'below',
        theme: 'light',
        kicker: 'READY TO EXPERIENCE KIA?',
        heading: 'Schedule Your Visit Today',
        body: 'Connect with our authorized team for personalized guidance, test drives, or genuine parts support.',
        ctaLabel: 'Contact Kia Nepal',
        ctaLink: '/contact-us',
      };
    case 'cards_grid':
      return {
        id,
        type,
        placement: 'below',
        theme: 'gray',
        kicker: 'KEY BENEFITS',
        heading: 'Why Choose Official Kia Nepal',
        items: [
          {
            id: `card-${Date.now()}-1`,
            title: 'Genuine Kia Parts',
            description: 'Factory-engineered components backed by official Nepal warranty.',
            iconUrl: '',
            link: '',
          },
          {
            id: `card-${Date.now()}-2`,
            title: 'Certified EV Technicians',
            description: 'High-voltage trained specialists across our nationwide service network.',
            iconUrl: '',
            link: '',
          },
          {
            id: `card-${Date.now()}-3`,
            title: 'Nationwide Support',
            description: 'Dedicated toll-free helpline and 16 authorized workshops across Nepal.',
            iconUrl: '',
            link: '/service/centers',
          },
        ],
      };
    case 'faq':
      return {
        id,
        type,
        placement: 'below',
        theme: 'light',
        kicker: 'FAQ',
        heading: 'Frequently Asked Questions',
        items: [
          {
            id: `faq-${Date.now()}-1`,
            title: 'What documents are required for financing or test drive?',
            description: 'Please bring a valid Nepalese driving license and citizenship certificate.',
          },
        ],
      };
    case 'rich_text':
    default:
      return {
        id,
        type: 'rich_text',
        placement: 'below',
        theme: 'light',
        kicker: 'OVERVIEW',
        heading: 'Custom Content Section',
        body: 'Write any custom copy, announcements, or guidelines for this page.',
      };
  }
}

function createDefaultEmbeddedForm(pageId: string, pageTitle: string): CmsFormConfig {
  return {
    key: `page_${pageId}`,
    name: pageTitle || 'Page Enquiry Form',
    title: 'Send Us an Enquiry',
    subtitle: 'Fill out the form below and our authorized Kia Nepal team will reach out shortly.',
    submitButtonLabel: 'SUBMIT ENQUIRY',
    privacyNotice:
      'Your personal information is being collected by Kia Nepal so that we can respond to your request in accordance with our Privacy Policy.',
    privacyCheckboxLabel: 'I agree to the',
    successHeading: 'Submission Received',
    successMessage: 'Thank you for reaching out. Our team has received your enquiry.',
    recipientEmail: 'info@kia.com.np',
    ccEmail: '',
    emailSubjectTemplate: `[Kia Nepal] ${pageTitle || 'Page Enquiry'} — {{fullName}}`,
    sendAutoReply: true,
    autoReplySubject: 'Thank you for contacting Kia Nepal',
    autoReplyMessage:
      'Thank you, {{fullName}}. We have received your enquiry and will respond shortly.',
    layout: { ...DEFAULT_FORM_LAYOUT },
    fields: createDefaultCustomFormFields(),
    extraFields: [],
  };
}

function createNewCustomPage(): CmsCustomPage {
  const id = `cpage-${Date.now()}`;
  const now = new Date().toISOString();
  return {
    id,
    title: 'New Custom Page',
    subtitle: 'Add a short subtitle or overview for visitors.',
    slug: `/custom-page-${String(Date.now()).slice(-4)}`,
    menuGroup: 'Custom',
    menuDescription: 'Explore our latest Kia Nepal offering.',
    showInHeaderMenu: false,
    showInFooter: false,
    isActive: true,
    heroEnabled: true,
    heroEyebrow: 'KIA NEPAL',
    heroImageUrl: '',
    heroOverlayOpacity: 55,
    introText: '',
    blocks: [createEmptyBlock('rich_text')],
    includeContactMap: false,
    contactDetails: { ...DEFAULT_CONTACT_DETAILS },
    includeForm: false,
    formConfig: createDefaultEmbeddedForm(id, 'New Custom Page'),
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeCustomSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => slugify(seg))
    .filter(Boolean)
    .join('/');
  return cleaned ? `/${cleaned}` : '/custom-page';
}

function menuGroupToFilter(group: CmsMenuGroup): 'buy' | 'service' | 'discover' | 'custom' {
  switch (group) {
    case 'Buy':
      return 'buy';
    case 'Service':
      return 'service';
    case 'Discover Kia':
      return 'discover';
    default:
      return 'custom';
  }
}

function getPagePrimaryTitle(content: CmsSiteContent, key: CmsPageKey): string {
  const p = content.pages;
  const f = content.forms;
  switch (key) {
    case 'emi_calculator':
      return p.emiTitle;
    case 'evaluate':
      return p.evaluateTitle;
    case 'brochure':
      return p.brochureTitle;
    case 'test_drive':
      return f.test_drive.title || p.testDriveTitle;
    case 'sale_enquiry':
      return f.sale_enquiry.title || p.quoteTitle;
    case 'dealers':
      return p.dealersTitle;
    case 'service_hub':
      return p.serviceHubTitle;
    case 'service_centers':
      return p.serviceCentersTitle;
    case 'book_service':
      return f.book_service.title || p.bookServiceTitle;
    case 'service_enquiry':
      return f.service_enquiry.title || p.serviceEnquiryTitle;
    case 'news':
      return p.newsTitle;
    case 'contact':
      return f.contact.title || p.contactTitle;
    case 'terms':
      return p.termsTitle;
    case 'privacy':
      return p.privacyTitle;
  }
}

/* ============================================================================
 * REUSABLE BLOCKS BUILDER PANEL (Shared by Built-In Pages & Custom Pages)
 * ========================================================================== */
function BlocksBuilderPanel({
  blocks,
  pageName,
  onChange,
}: {
  blocks: CmsPageBlock[];
  pageName: string;
  onChange: (next: CmsPageBlock[]) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="bg-[#F5F6F8] border border-slate-200 p-4 space-y-3">
        <p className="text-xs font-bold text-[#05141F]">
          Add a WordPress Content Block to {pageName}
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { type: 'rich_text', label: 'Rich Text', icon: FileText },
              { type: 'image_text', label: 'Image + Text Split', icon: ImageIcon },
              { type: 'video', label: 'Video Showcase', icon: Film },
              { type: 'cta_banner', label: 'CTA Banner', icon: Sparkles },
              { type: 'cards_grid', label: 'Icon Cards Grid', icon: LayoutGrid },
              { type: 'faq', label: 'FAQ Accordion', icon: HelpCircle },
            ] as const
          ).map((bt) => (
            <button
              key={bt.type}
              type="button"
              onClick={() => onChange([...blocks, createEmptyBlock(bt.type)])}
              className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:border-[#05141F] hover:bg-[#05141F] hover:text-white px-3 py-2 text-xs font-semibold text-[#05141F] transition-colors"
            >
              <bt.icon className="w-3.5 h-3.5" />+ {bt.label}
            </button>
          ))}
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="border border-dashed border-slate-300 py-12 text-center text-xs text-slate-500">
          No custom blocks added yet. Use the buttons above to add Rich Text, Image+Text, Video, CTA
          Banner, Icon Cards, or FAQ blocks anywhere on this page.
        </div>
      ) : (
        <div className="space-y-4">
          {blocks.map((block, bIdx) => {
            const patchBlock = (patch: Partial<CmsPageBlock>) => {
              onChange(blocks.map((b, i) => (i === bIdx ? { ...b, ...patch } : b)));
            };

            const moveBlock = (dir: -1 | 1) => {
              const targetIdx = bIdx + dir;
              if (targetIdx < 0 || targetIdx >= blocks.length) return;
              const next = [...blocks];
              [next[bIdx], next[targetIdx]] = [next[targetIdx], next[bIdx]];
              onChange(next);
            };

            return (
              <div key={block.id} className="border border-slate-300 bg-white">
                <div className="bg-[#05141F] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Block #{bIdx + 1}: {block.type.replace('_', ' ')} —{' '}
                    {block.heading || 'Untitled'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={bIdx === 0}
                      onClick={() => moveBlock(-1)}
                      className="p-1 hover:bg-white/15 disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === blocks.length - 1}
                      onClick={() => moveBlock(1)}
                      className="p-1 hover:bg-white/15 disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(blocks.filter((_, i) => i !== bIdx))}
                      className="p-1 text-red-300 hover:text-white"
                      title="Delete Block"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Position on Page
                      </label>
                      <select
                        value={block.placement || 'below'}
                        onChange={(e) =>
                          patchBlock({
                            placement: e.target.value as 'above' | 'below',
                          })
                        }
                        className="w-full h-9 px-2 text-xs border border-slate-300 bg-white"
                      >
                        <option value="above">Above Main Section / Form</option>
                        <option value="below">Below Main Section / Form</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Theme
                      </label>
                      <select
                        value={block.theme || 'light'}
                        onChange={(e) =>
                          patchBlock({
                            theme: e.target.value as 'light' | 'dark' | 'gray',
                          })
                        }
                        className="w-full h-9 px-2 text-xs border border-slate-300 bg-white"
                      >
                        <option value="light">White Background</option>
                        <option value="gray">Soft Mist Gray</option>
                        <option value="dark">Kia Midnight Dark</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Eyebrow / Kicker
                      </label>
                      <input
                        type="text"
                        value={block.kicker || ''}
                        onChange={(e) => patchBlock({ kicker: e.target.value })}
                        className="w-full h-9 px-2.5 text-xs border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Heading
                      </label>
                      <input
                        type="text"
                        value={block.heading || ''}
                        onChange={(e) => patchBlock({ heading: e.target.value })}
                        className="w-full h-9 px-2.5 text-xs border border-slate-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Body Copy
                    </label>
                    <textarea
                      rows={3}
                      value={block.body || ''}
                      onChange={(e) => patchBlock({ body: e.target.value })}
                      className="w-full p-2.5 text-xs border border-slate-300"
                    />
                  </div>

                  {(block.type === 'image_text' || block.type === 'video') && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <CmsMediaField
                        kind="hero"
                        label={
                          block.type === 'video'
                            ? 'Poster Thumbnail Image (Optional)'
                            : 'Section Image'
                        }
                        value={block.imageUrl || ''}
                        onChange={(val) => patchBlock({ imageUrl: val })}
                      />
                      {block.type === 'video' ? (
                        <CmsMediaField
                          kind="video"
                          label="Video File (MP4/WebM/MOV) or YouTube Embed URL"
                          value={block.videoUrl || ''}
                          onChange={(val) => patchBlock({ videoUrl: val })}
                        />
                      ) : (
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Image Side
                          </label>
                          <select
                            value={block.imagePosition || 'left'}
                            onChange={(e) =>
                              patchBlock({
                                imagePosition: e.target.value as 'left' | 'right',
                              })
                            }
                            className="w-full h-9 px-2 text-xs border border-slate-300 bg-white"
                          >
                            <option value="left">Image Left · Text Right</option>
                            <option value="right">Text Left · Image Right</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {(block.type === 'rich_text' ||
                    block.type === 'image_text' ||
                    block.type === 'cta_banner') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          CTA Button Label (Optional)
                        </label>
                        <input
                          type="text"
                          value={block.ctaLabel || ''}
                          onChange={(e) => patchBlock({ ctaLabel: e.target.value })}
                          className="w-full h-9 px-2.5 text-xs border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          CTA Destination Link
                        </label>
                        <input
                          type="text"
                          value={block.ctaLink || ''}
                          onChange={(e) => patchBlock({ ctaLink: e.target.value })}
                          placeholder="/test-drive or https://..."
                          className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
                        />
                      </div>
                    </div>
                  )}

                  {(block.type === 'cards_grid' || block.type === 'faq') && (
                    <div className="pt-2 border-t border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#05141F]">
                          {block.type === 'faq' ? 'Questions & Answers' : 'Cards'} (
                          {(block.items || []).length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextItem: CmsPageBlockItem = {
                              id: `item-${Date.now()}`,
                              title:
                                block.type === 'faq' ? 'New Question?' : 'New Benefit Card',
                              description: 'Enter details here.',
                              iconUrl: '',
                              link: '',
                            };
                            patchBlock({ items: [...(block.items || []), nextItem] });
                          }}
                          className="text-xs font-semibold text-[#BB162B] hover:underline"
                        >
                          + Add Item
                        </button>
                      </div>

                      {(block.items || []).map((item, iIdx) => (
                        <div
                          key={item.id || iIdx}
                          className="border border-slate-200 bg-[#F9FAFB] p-3 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => {
                                const next = [...(block.items || [])];
                                next[iIdx] = { ...next[iIdx], title: e.target.value };
                                patchBlock({ items: next });
                              }}
                              placeholder={block.type === 'faq' ? 'Question' : 'Card Title'}
                              className="flex-1 h-8 px-2 text-xs font-semibold border border-slate-300 bg-white"
                            />
                            {block.type === 'cards_grid' && (
                              <input
                                type="text"
                                value={item.link || ''}
                                onChange={(e) => {
                                  const next = [...(block.items || [])];
                                  next[iIdx] = { ...next[iIdx], link: e.target.value };
                                  patchBlock({ items: next });
                                }}
                                placeholder="Optional link"
                                className="w-40 h-8 px-2 text-xs font-mono border border-slate-300 bg-white"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                patchBlock({
                                  items: (block.items || []).filter((_, idx) => idx !== iIdx),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-[#BB162B]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={item.description}
                            onChange={(e) => {
                              const next = [...(block.items || [])];
                              next[iIdx] = { ...next[iIdx], description: e.target.value };
                              patchBlock({ items: next });
                            }}
                            placeholder={block.type === 'faq' ? 'Answer' : 'Card description'}
                            className="w-full p-2 text-xs border border-slate-300 bg-white"
                          />
                          {block.type === 'cards_grid' && (
                            <CmsMediaField
                              compact
                              kind="icon"
                              label="Card Icon (Upload or Pick from Library)"
                              value={item.iconUrl || ''}
                              onChange={(val) => {
                                const next = [...(block.items || [])];
                                next[iIdx] = { ...next[iIdx], iconUrl: val };
                                patchBlock({ items: next });
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * REUSABLE CONTACT DETAILS + GOOGLE MAP PIN STUDIO
 * ========================================================================== */
function ContactMapStudioPanel({
  contactDetails,
  onChange,
  showEnabledToggle = true,
}: {
  contactDetails: CmsContactDetailsConfig;
  onChange: (patch: Partial<CmsContactDetailsConfig>) => void;
  showEnabledToggle?: boolean;
}) {
  const extraItems = contactDetails.extraItems || [];

  return (
    <div className="border border-slate-200 bg-white p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#BB162B]" />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#05141F]">
              Contact Details &amp; Google Map Pinned Location
            </h3>
            <p className="text-[11px] text-slate-500">
              Fully editable office details + interactive Google Map pin displayed on the live page.
            </p>
          </div>
        </div>
        {showEnabledToggle && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#05141F] cursor-pointer">
            <input
              type="checkbox"
              checked={contactDetails.enabled !== false}
              onChange={(e) => onChange({ enabled: e.target.checked })}
              className="accent-[#05141F]"
            />
            Show Contact Details &amp; Map Section
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Contact Info Fields */}
        <div className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Section Eyebrow
              </label>
              <input
                type="text"
                value={contactDetails.sectionHeading}
                onChange={(e) => onChange({ sectionHeading: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Company / Showroom Name
              </label>
              <input
                type="text"
                value={contactDetails.companyName}
                onChange={(e) => onChange({ companyName: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Street Address
            </label>
            <textarea
              rows={2}
              value={contactDetails.address}
              onChange={(e) => onChange({ address: e.target.value })}
              className="w-full p-2.5 text-xs border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={contactDetails.phone}
                onChange={(e) => onChange({ phone: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Toll-Free / Hotline
              </label>
              <input
                type="text"
                value={contactDetails.tollFree}
                onChange={(e) => onChange({ tollFree: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={contactDetails.email}
                onChange={(e) => onChange({ email: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Opening Hours
              </label>
              <input
                type="text"
                value={contactDetails.hours}
                onChange={(e) => onChange({ hours: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
          </div>

          {/* Extra Custom Contact Lines */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#05141F]">
                Additional Contact Lines ({extraItems.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextItem: CmsContactDetailItem = {
                    id: `cd-${Date.now()}`,
                    label: 'WhatsApp / Sales Desk',
                    value: '+977-9800000000',
                    iconUrl: '',
                    link: '',
                  };
                  onChange({ extraItems: [...extraItems, nextItem] });
                }}
                className="text-xs font-semibold text-[#BB162B] hover:underline"
              >
                + Add Line
              </button>
            </div>
            {extraItems.map((item, idx) => (
              <div key={item.id} className="border border-slate-200 bg-[#F9FAFB] p-2.5 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => {
                      const next = [...extraItems];
                      next[idx] = { ...next[idx], label: e.target.value };
                      onChange({ extraItems: next });
                    }}
                    placeholder="Label (e.g., WhatsApp)"
                    className="w-1/3 h-8 px-2 text-xs border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    value={item.value}
                    onChange={(e) => {
                      const next = [...extraItems];
                      next[idx] = { ...next[idx], value: e.target.value };
                      onChange({ extraItems: next });
                    }}
                    placeholder="Value"
                    className="flex-1 h-8 px-2 text-xs border border-slate-300 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        extraItems: extraItems.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1 text-slate-400 hover:text-[#BB162B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <CmsMediaField
                  compact
                  kind="icon"
                  label="Custom Icon (optional)"
                  value={item.iconUrl || ''}
                  onChange={(val) => {
                    const next = [...extraItems];
                    next[idx] = { ...next[idx], iconUrl: val };
                    onChange({ extraItems: next });
                  }}
                  placeholder="Upload icon or pick from Media Library"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Interactive Google Map Pin Picker */}
        <div className="lg:col-span-6 space-y-3">
          <GoogleLocationMap
            lat={contactDetails.mapLat}
            lng={contactDetails.mapLng}
            zoom={contactDetails.mapZoom}
            pinTitle={contactDetails.mapPinTitle || contactDetails.companyName}
            pinAddress={contactDetails.mapPinAddress || contactDetails.address}
            heightClass="h-[290px]"
            interactivePicker
            onPickLocation={(lat, lng) => onChange({ mapLat: lat, mapLng: lng })}
          />

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.000001"
                value={contactDetails.mapLat}
                onChange={(e) => onChange({ mapLat: Number(e.target.value) })}
                className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.000001"
                value={contactDetails.mapLng}
                onChange={(e) => onChange({ mapLng: Number(e.target.value) })}
                className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Map Zoom ({contactDetails.mapZoom})
              </label>
              <input
                type="range"
                min={6}
                max={19}
                value={contactDetails.mapZoom || 15}
                onChange={(e) => onChange({ mapZoom: Number(e.target.value) })}
                className="w-full mt-2 accent-[#05141F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Map Pin Label
              </label>
              <input
                type="text"
                value={contactDetails.mapPinTitle}
                onChange={(e) => onChange({ mapPinTitle: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Pin Info Address
              </label>
              <input
                type="text"
                value={contactDetails.mapPinAddress}
                onChange={(e) => onChange({ mapPinAddress: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Custom Google Maps Directions URL (Optional)
            </label>
            <input
              type="text"
              value={contactDetails.mapDirectionsUrl || ''}
              onChange={(e) => onChange({ mapDirectionsUrl: e.target.value })}
              placeholder="Auto-generated from Latitude & Longitude if left blank"
              className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MAIN PAGES CATALOG EDITOR
 * ========================================================================== */
export const PageCatalogEditor: React.FC<PageCatalogEditorProps> = ({
  siteContent,
  vehicles,
  onSaveSiteContent,
  onSaveVehicle,
}) => {
  const [groupFilter, setGroupFilter] = useState<CatalogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Built-in page modal state
  const [editingPageKey, setEditingPageKey] = useState<CmsPageKey | null>(null);
  const [modalTab, setModalTab] = useState<'hero' | 'content' | 'blocks'>('content');
  const [draft, setDraft] = useState<CmsSiteContent>(siteContent);

  // Custom page modal state (create or edit)
  const [customPageDraft, setCustomPageDraft] = useState<CmsCustomPage | null>(null);
  const [isNewCustomPage, setIsNewCustomPage] = useState(false);
  const [customModalTab, setCustomModalTab] = useState<'settings' | 'hero' | 'blocks' | 'modules'>(
    'settings',
  );

  // Inline deletion confirmation (never window.confirm)
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [savingVehicleId, setSavingVehicleId] = useState<string | null>(null);
  const [vehiclePdfDrafts, setVehiclePdfDrafts] = useState<Record<string, string>>({});
  const [modalMessage, setModalMessage] = useState<string | null>(null);

  const deletedBuiltInKeys = useMemo(
    () => new Set<CmsPageKey>(siteContent.pages.deletedPages || []),
    [siteContent.pages.deletedPages],
  );

  const customPages = useMemo(
    () => (Array.isArray(siteContent.customPages) ? siteContent.customPages : []),
    [siteContent.customPages],
  );

  const activeBuiltInDefs = useMemo(
    () => PAGE_DEFINITIONS.filter((p) => !deletedBuiltInKeys.has(p.key)),
    [deletedBuiltInKeys],
  );

  const deletedBuiltInDefs = useMemo(
    () => PAGE_DEFINITIONS.filter((p) => deletedBuiltInKeys.has(p.key)),
    [deletedBuiltInKeys],
  );

  const groupCounts = useMemo(() => {
    const buy =
      activeBuiltInDefs.filter((p) => p.menuGroup === 'buy').length +
      customPages.filter((p) => p.menuGroup === 'Buy').length;
    const service =
      activeBuiltInDefs.filter((p) => p.menuGroup === 'service').length +
      customPages.filter((p) => p.menuGroup === 'Service').length;
    const discover =
      activeBuiltInDefs.filter((p) => p.menuGroup === 'discover').length +
      customPages.filter((p) => p.menuGroup === 'Discover Kia').length;
    const customOnly = customPages.length;
    const all = activeBuiltInDefs.length + customPages.length;
    return { all, buy, service, discover, customOnly, trash: deletedBuiltInDefs.length };
  }, [activeBuiltInDefs, customPages, deletedBuiltInDefs.length]);

  const filteredBuiltInPages = useMemo(() => {
    if (groupFilter === 'custom' || groupFilter === 'trash') return [];
    const q = searchQuery.trim().toLowerCase();
    return activeBuiltInDefs.filter((p) => {
      if (groupFilter !== 'all' && p.menuGroup !== groupFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.route.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [activeBuiltInDefs, groupFilter, searchQuery]);

  const filteredCustomPages = useMemo(() => {
    if (groupFilter === 'trash') return [];
    const q = searchQuery.trim().toLowerCase();
    return customPages.filter((p) => {
      const fGroup = menuGroupToFilter(p.menuGroup);
      if (groupFilter === 'custom') {
        // show all custom pages regardless of menu group when Custom tab selected
      } else if (groupFilter !== 'all' && fGroup !== groupFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.subtitle || '').toLowerCase().includes(q)
      );
    });
  }, [customPages, groupFilter, searchQuery]);

  const openPageEditor = (key: CmsPageKey) => {
    setDraft(JSON.parse(JSON.stringify(siteContent)) as CmsSiteContent);
    const pdfMap: Record<string, string> = {};
    for (const v of vehicles) {
      pdfMap[v.id] = v.brochureUrl || '';
    }
    setVehiclePdfDrafts(pdfMap);
    setEditingPageKey(key);
    setModalTab('content');
    setModalMessage(null);
    setConfirmDeleteKey(null);
  };

  const openNewCustomPageModal = () => {
    setCustomPageDraft(createNewCustomPage());
    setIsNewCustomPage(true);
    setCustomModalTab('settings');
    setModalMessage(null);
    setConfirmDeleteKey(null);
  };

  const openEditCustomPageModal = (page: CmsCustomPage) => {
    const cloned = JSON.parse(JSON.stringify(page)) as CmsCustomPage;
    if (!cloned.contactDetails) {
      cloned.contactDetails = { ...DEFAULT_CONTACT_DETAILS };
    }
    if (!cloned.formConfig) {
      cloned.formConfig = createDefaultEmbeddedForm(cloned.id, cloned.title);
    }
    if (!Array.isArray(cloned.blocks)) {
      cloned.blocks = [];
    }
    setCustomPageDraft(cloned);
    setIsNewCustomPage(false);
    setCustomModalTab('settings');
    setModalMessage(null);
    setConfirmDeleteKey(null);
  };

  const handleDeleteBuiltInPage = async (key: CmsPageKey) => {
    setBusyActionId(`builtin:${key}`);
    setCatalogNotice(null);
    try {
      const nextDeleted = Array.from(
        new Set<CmsPageKey>([...(siteContent.pages.deletedPages || []), key]),
      );
      const nextContent: CmsSiteContent = {
        ...siteContent,
        pages: {
          ...siteContent.pages,
          deletedPages: nextDeleted,
        },
      };
      await onSaveSiteContent(nextContent);
      setConfirmDeleteKey(null);
      if (editingPageKey === key) setEditingPageKey(null);
      const def = PAGE_DEFINITIONS.find((d) => d.key === key);
      setCatalogNotice(
        `Removed "${def?.name || key}" from live site & menus. You can restore it anytime from the Deleted tab.`,
      );
    } catch (err) {
      setCatalogNotice(err instanceof Error ? err.message : 'Failed to delete page.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleRestoreBuiltInPage = async (key: CmsPageKey) => {
    setBusyActionId(`restore:${key}`);
    setCatalogNotice(null);
    try {
      const nextDeleted = (siteContent.pages.deletedPages || []).filter((k) => k !== key);
      const nextContent: CmsSiteContent = {
        ...siteContent,
        pages: {
          ...siteContent.pages,
          deletedPages: nextDeleted,
        },
      };
      await onSaveSiteContent(nextContent);
      const def = PAGE_DEFINITIONS.find((d) => d.key === key);
      setCatalogNotice(`Restored "${def?.name || key}" back to the live website.`);
    } catch (err) {
      setCatalogNotice(err instanceof Error ? err.message : 'Failed to restore page.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDeleteCustomPage = async (id: string) => {
    setBusyActionId(`custom:${id}`);
    setCatalogNotice(null);
    try {
      const target = customPages.find((p) => p.id === id);
      const nextContent: CmsSiteContent = {
        ...siteContent,
        customPages: customPages.filter((p) => p.id !== id),
      };
      await onSaveSiteContent(nextContent);
      setConfirmDeleteKey(null);
      if (customPageDraft?.id === id) setCustomPageDraft(null);
      setCatalogNotice(`Deleted custom page "${target?.title || id}" permanently.`);
    } catch (err) {
      setCatalogNotice(err instanceof Error ? err.message : 'Failed to delete custom page.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSaveCustomPage = async () => {
    if (!customPageDraft) return;
    const normalizedSlug = normalizeCustomSlug(customPageDraft.slug);
    const reservedPrefixes = ['/admin', '/api', '/media', '/vehicles', '/forms'];
    if (
      normalizedSlug === '/' ||
      reservedPrefixes.some(
        (prefix) => normalizedSlug === prefix || normalizedSlug.startsWith(`${prefix}/`),
      )
    ) {
      setModalMessage(
        `URL "${normalizedSlug}" is reserved by the system. Please choose a different page URL slug (e.g., /about-kia or /buy/corporate-sales).`,
      );
      setCustomModalTab('settings');
      return;
    }

    const duplicateSlug = customPages.some(
      (p) =>
        p.id !== customPageDraft.id &&
        normalizeCustomSlug(p.slug).toLowerCase() === normalizedSlug.toLowerCase(),
    );
    if (duplicateSlug) {
      setModalMessage(`Another custom page already uses "${normalizedSlug}". Choose a unique URL.`);
      setCustomModalTab('settings');
      return;
    }

    setSaving(true);
    setModalMessage(null);
    try {
      const now = new Date().toISOString();
      const finalized: CmsCustomPage = {
        ...customPageDraft,
        title: customPageDraft.title.trim() || 'Untitled Page',
        slug: normalizedSlug,
        updatedAt: now,
        createdAt: customPageDraft.createdAt || now,
        formConfig: customPageDraft.formConfig
          ? {
              ...customPageDraft.formConfig,
              key: customPageDraft.formConfig.key || `page_${customPageDraft.id}`,
              name: customPageDraft.formConfig.name || customPageDraft.title.trim() || 'Page Form',
            }
          : createDefaultEmbeddedForm(customPageDraft.id, customPageDraft.title),
      };

      const exists = customPages.some((p) => p.id === finalized.id);
      const nextCustomPages = exists
        ? customPages.map((p) => (p.id === finalized.id ? finalized : p))
        : [...customPages, finalized];

      await onSaveSiteContent({
        ...siteContent,
        customPages: nextCustomPages,
      });

      setModalMessage(`Saved & published "${finalized.title}" at ${finalized.slug}.`);
      setCatalogNotice(`Published custom page "${finalized.title}" (${finalized.slug}).`);
      window.setTimeout(() => setCustomPageDraft(null), 500);
    } catch (err) {
      setModalMessage(err instanceof Error ? err.message : 'Failed to save custom page.');
    } finally {
      setSaving(false);
    }
  };

  const activeDef = useMemo(
    () => PAGE_DEFINITIONS.find((d) => d.key === editingPageKey) || null,
    [editingPageKey],
  );

  const activePageCfg: CmsPageConfig & { blocks: CmsPageBlock[] } = useMemo(() => {
    if (!editingPageKey) return { heroEnabled: false, blocks: [] };
    const existing = draft.pages.pageConfigs?.[editingPageKey];
    return {
      heroEnabled: false,
      heroImageUrl: '',
      heroEyebrow: '',
      heroOverlayOpacity: 55,
      introText: '',
      ...(existing || {}),
      blocks: Array.isArray(existing?.blocks) ? existing.blocks : [],
    };
  }, [draft.pages.pageConfigs, editingPageKey]);

  const updateActivePageCfg = (
    updater: (prev: CmsPageConfig & { blocks: CmsPageBlock[] }) => CmsPageConfig,
  ) => {
    if (!editingPageKey) return;
    setDraft((prev) => {
      const existing = prev.pages.pageConfigs?.[editingPageKey];
      const current: CmsPageConfig & { blocks: CmsPageBlock[] } = {
        heroEnabled: false,
        heroImageUrl: '',
        heroEyebrow: '',
        heroOverlayOpacity: 55,
        introText: '',
        ...(existing || {}),
        blocks: Array.isArray(existing?.blocks) ? existing.blocks : [],
      };
      return {
        ...prev,
        pages: {
          ...prev.pages,
          pageConfigs: {
            ...(prev.pages.pageConfigs || {}),
            [editingPageKey]: updater(current),
          },
        },
      };
    });
  };

  const updateContactDetails = (patch: Partial<CmsContactDetailsConfig>) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        contactDetails: {
          ...DEFAULT_CONTACT_DETAILS,
          ...(prev.pages.contactDetails || {}),
          ...patch,
        },
      },
    }));
  };

  const handleSavePage = async () => {
    setSaving(true);
    setModalMessage(null);
    try {
      await onSaveSiteContent(draft);
      setModalMessage('Page changes published to the live website.');
      window.setTimeout(() => setEditingPageKey(null), 500);
    } catch (err) {
      setModalMessage(err instanceof Error ? err.message : 'Failed to save page.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVehiclePdf = async (v: Vehicle) => {
    setSavingVehicleId(v.id);
    try {
      const { id, createdAt, updatedAt, ...rest } = v;
      await onSaveVehicle(
        {
          ...rest,
          brochureUrl: (vehiclePdfDrafts[v.id] || '').trim(),
        },
        id,
      );
      setModalMessage(`Saved PDF brochure for ${v.name}.`);
    } catch (err) {
      setModalMessage(err instanceof Error ? err.message : `Failed to update ${v.name} PDF.`);
    } finally {
      setSavingVehicleId(null);
    }
  };

  const updateFormCfg = (formKey: BuiltInFormKey, next: CmsFormConfig) => {
    setDraft((prev) => ({
      ...prev,
      forms: {
        ...prev.forms,
        [formKey]: next,
      },
    }));
  };

  const renderBuiltInFormEditor = (formKey: BuiltInFormKey) => {
    const def = PAGE_DEFINITIONS.find((d) => d.formKey === formKey);
    return (
      <FormSchemaEditor
        formConfig={draft.forms[formKey]}
        defaultFields={DEFAULT_FORM_FIELDS_BY_KEY[formKey]}
        titleBadge={def?.route}
        onChange={(next) => updateFormCfg(formKey, next)}
      />
    );
  };

  const renderLegalEditor = (kind: 'terms' | 'privacy') => {
    const isTerms = kind === 'terms';
    const titleKey = isTerms ? 'termsTitle' : 'privacyTitle';
    const tocKey = isTerms ? 'termsTocHeading' : 'privacyTocHeading';
    const introKey = isTerms ? 'termsIntro' : 'privacyIntro';
    const sectionsKey = isTerms ? 'termsSections' : 'privacySections';
    const sections = draft.pages[sectionsKey];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Document Title
            </label>
            <input
              type="text"
              value={draft.pages[titleKey]}
              onChange={(e) =>
                setDraft((p) => ({ ...p, pages: { ...p.pages, [titleKey]: e.target.value } }))
              }
              className="w-full h-9 px-2.5 text-xs border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Table of Contents Heading
            </label>
            <input
              type="text"
              value={draft.pages[tocKey]}
              onChange={(e) =>
                setDraft((p) => ({ ...p, pages: { ...p.pages, [tocKey]: e.target.value } }))
              }
              className="w-full h-9 px-2.5 text-xs border border-slate-300"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
            Introductory Paragraphs (one paragraph per line)
          </label>
          <textarea
            rows={3}
            value={(draft.pages[introKey] || []).join('\n')}
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                pages: {
                  ...p.pages,
                  [introKey]: e.target.value.split('\n').filter((l) => l.trim()),
                },
              }))
            }
            className="w-full p-2.5 text-xs border border-slate-300"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#05141F]">
              Legal Clauses &amp; Sections ({sections.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                const next: LegalSectionItem = {
                  id: `sec-${Date.now()}`,
                  title: `${sections.length + 1}. New Clause`,
                  paragraphs: ['Enter clause text here.'],
                };
                setDraft((p) => ({
                  ...p,
                  pages: { ...p.pages, [sectionsKey]: [...p.pages[sectionsKey], next] },
                }));
              }}
              className="inline-flex items-center gap-1 bg-[#05141F] text-white px-3 py-1.5 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Section
            </button>
          </div>

          {sections.map((sec, idx) => (
            <div key={sec.id || idx} className="border border-slate-200 bg-[#F9FAFB] p-3.5 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={sec.title}
                  onChange={(e) => {
                    const next = [...sections];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setDraft((p) => ({ ...p, pages: { ...p.pages, [sectionsKey]: next } }));
                  }}
                  className="flex-1 h-9 px-2.5 text-xs font-bold border border-slate-300 bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      pages: {
                        ...p.pages,
                        [sectionsKey]: p.pages[sectionsKey].filter((_, i) => i !== idx),
                      },
                    }))
                  }
                  className="p-2 text-slate-400 hover:text-[#BB162B]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={(sec.paragraphs || []).join('\n')}
                onChange={(e) => {
                  const next = [...sections];
                  next[idx] = {
                    ...next[idx],
                    paragraphs: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                  };
                  setDraft((p) => ({ ...p, pages: { ...p.pages, [sectionsKey]: next } }));
                }}
                placeholder="One paragraph per line"
                className="w-full p-2.5 text-xs border border-slate-300 bg-white"
              />
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCustomPageCard = (cPage: CmsCustomPage) => {
    const deleteToken = `custom:${cPage.id}`;
    const isConfirming = confirmDeleteKey === deleteToken;
    const isBusy = busyActionId === deleteToken;
    const blockCount = cPage.blocks?.length || 0;

    return (
      <div
        key={cPage.id}
        className="bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-[#05141F] transition-colors"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-block bg-[#05141F] text-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                Custom · {cPage.menuGroup}
              </span>
              <span
                className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  cPage.isActive
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {cPage.isActive ? 'Published' : 'Draft'}
              </span>
            </div>
            <a
              href={cPage.slug}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-mono text-slate-400 hover:text-[#05141F] inline-flex items-center gap-1 shrink-0"
            >
              {cPage.slug}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <h4 className="mt-3 text-base font-bold text-[#05141F]">{cPage.title}</h4>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed line-clamp-2">
            {cPage.subtitle || cPage.menuDescription || 'Custom CMS page.'}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-500">
            {cPage.showInHeaderMenu && (
              <span className="bg-[#F5F6F8] border border-slate-200 px-1.5 py-0.5">Header Menu</span>
            )}
            {cPage.showInFooter && (
              <span className="bg-[#F5F6F8] border border-slate-200 px-1.5 py-0.5">Footer</span>
            )}
            {cPage.includeForm && (
              <span className="bg-[#F5F6F8] border border-slate-200 px-1.5 py-0.5 text-[#05141F]">
                Embedded Form
              </span>
            )}
            {cPage.includeContactMap && (
              <span className="bg-[#F5F6F8] border border-slate-200 px-1.5 py-0.5 text-[#05141F]">
                Google Map
              </span>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span>{cPage.heroEnabled ? 'Hero Banner On' : 'Standard Header'}</span>
              <span>·</span>
              <span>
                {blockCount} {blockCount === 1 ? 'block' : 'blocks'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteKey(isConfirming ? null : deleteToken)}
                className="p-2 border border-slate-200 text-slate-400 hover:border-[#BB162B] hover:text-[#BB162B] transition-colors"
                title="Delete Custom Page"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openEditCustomPageModal(cPage)}
                className="inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] text-white px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Page
              </button>
            </div>
          </div>

          {isConfirming && (
            <div className="bg-red-50 border border-red-200 px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#BB162B]">
                Permanently delete this page?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDeleteCustomPage(cPage.id)}
                  className="bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-2.5 py-1 text-[11px] font-semibold"
                >
                  {isBusy ? 'Deleting...' : 'Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteKey(null)}
                  className="bg-white border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderBuiltInPageCard = (pageDef: PageDefinition) => {
    const cfg = siteContent.pages.pageConfigs?.[pageDef.key];
    const blockCount = cfg?.blocks?.length || 0;
    const liveTitle = getPagePrimaryTitle(siteContent, pageDef.key);
    const deleteToken = `builtin:${pageDef.key}`;
    const isConfirming = confirmDeleteKey === deleteToken;
    const isBusy = busyActionId === deleteToken;

    return (
      <div
        key={pageDef.key}
        className="bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-[#05141F] transition-colors"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-block bg-[#F5F6F8] border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#37434D]">
                {pageDef.menuLabel}
              </span>
              {pageDef.formKey && (
                <span className="inline-block bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#05141F]">
                  Form Builder
                </span>
              )}
            </div>
            <a
              href={pageDef.route}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-mono text-slate-400 hover:text-[#05141F] inline-flex items-center gap-1 shrink-0"
            >
              {pageDef.route}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <h4 className="mt-3 text-base font-bold text-[#05141F]">{pageDef.name}</h4>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500 truncate">
            Live Title: &ldquo;{liveTitle}&rdquo;
          </p>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">{pageDef.description}</p>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span>{cfg?.heroEnabled ? 'Hero Banner On' : 'Standard Header'}</span>
              <span>·</span>
              <span>
                {blockCount} {blockCount === 1 ? 'custom block' : 'custom blocks'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteKey(isConfirming ? null : deleteToken)}
                className="p-2 border border-slate-200 text-slate-400 hover:border-[#BB162B] hover:text-[#BB162B] transition-colors"
                title={`Delete ${pageDef.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openPageEditor(pageDef.key)}
                className="inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] text-white px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Page
              </button>
            </div>
          </div>

          {isConfirming && (
            <div className="bg-red-50 border border-red-200 px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#BB162B]">
                Remove from live site &amp; menus?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDeleteBuiltInPage(pageDef.key)}
                  className="bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-2.5 py-1 text-[11px] font-semibold"
                >
                  {isBusy ? 'Removing...' : 'Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteKey(null)}
                  className="bg-white border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header, Create New Page CTA & Group Filters */}
      <div className="bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#05141F]">
              Pages Catalog (Create, Edit &amp; Delete Any Page)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Full WordPress-style page control: create new custom pages with any URL, delete or
              restore existing pages, edit every page&apos;s hero, content blocks, Google Map pin,
              and full form layout &amp; fields.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewCustomPageModal}
            className="inline-flex items-center justify-center gap-2 bg-[#BB162B] hover:bg-[#9B1022] text-white px-4 py-2.5 text-xs font-semibold transition-colors shrink-0"
          >
            <FilePlus2 className="w-4 h-4" />+ Create New Page
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
          {(
            [
              { id: 'all', label: `All Active (${groupCounts.all})` },
              { id: 'buy', label: `Buy Menu (${groupCounts.buy})` },
              { id: 'service', label: `Service Menu (${groupCounts.service})` },
              { id: 'discover', label: `Discover Kia (${groupCounts.discover})` },
              { id: 'custom', label: `Custom Pages (${groupCounts.customOnly})` },
              { id: 'trash', label: `Deleted / Trash (${groupCounts.trash})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                groupFilter === tab.id
                  ? tab.id === 'trash'
                    ? 'bg-[#BB162B] text-white'
                    : 'bg-[#05141F] text-white'
                  : 'bg-[#F5F6F8] text-[#37434D] hover:text-[#05141F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {catalogNotice && (
        <div className="bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center justify-between gap-3">
          <span>{catalogNotice}</span>
          <button
            type="button"
            onClick={() => setCatalogNotice(null)}
            className="text-[11px] font-bold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search Bar */}
      {groupFilter !== 'trash' && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pages by name or URL route..."
            className="w-full h-10 pl-9 pr-3 text-xs border border-slate-300 bg-white focus:border-[#05141F] focus:outline-none"
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* DELETED / TRASH VIEW (Restore Built-In Pages Anytime)             */}
      {/* ================================================================= */}
      {groupFilter === 'trash' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 p-4 text-xs text-slate-600">
            Deleted built-in pages are immediately hidden from your live storefront, header menu,
            and footer (returning a clean 404 page if visited directly). You can restore any of
            them with one click below.
          </div>
          {deletedBuiltInDefs.length === 0 ? (
            <div className="border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-500">
              No deleted pages in Trash. All built-in pages are currently active.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {deletedBuiltInDefs.map((pageDef) => {
                const isBusy = busyActionId === `restore:${pageDef.key}`;
                return (
                  <div
                    key={pageDef.key}
                    className="bg-white border border-red-200 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-bold uppercase text-[#BB162B]">
                          Deleted · {pageDef.menuLabel}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {pageDef.route}
                        </span>
                      </div>
                      <h4 className="mt-3 text-base font-bold text-[#05141F]">{pageDef.name}</h4>
                      <p className="mt-1 text-xs text-slate-500">{pageDef.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRestoreBuiltInPage(pageDef.key)}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-[#05141F] hover:bg-emerald-700 disabled:opacity-60 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isBusy ? 'Restoring...' : 'Restore Page to Live Site'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : groupFilter === 'custom' ? (
        /* CUSTOM PAGES TAB */
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Admin-Created Custom Pages ({filteredCustomPages.length})
            </h3>
          </div>
          {filteredCustomPages.length === 0 ? (
            <div className="border border-dashed border-slate-300 bg-white py-14 text-center space-y-3">
              <p className="text-xs text-slate-500">
                No custom pages created yet. Create a landing page, campaign page, about page, or
                custom form page with your own URL.
              </p>
              <button
                type="button"
                onClick={openNewCustomPageModal}
                className="inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] text-white px-4 py-2 text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Create Your First Custom Page
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCustomPages.map(renderCustomPageCard)}
            </div>
          )}
        </div>
      ) : (
        /* GROUPED CATALOG GRID (Built-In + Custom Pages by Menu Group) */
        <>
          {(
            [
              { key: 'buy', heading: 'Buy Menu Pages', customGroup: 'Buy' as CmsMenuGroup },
              {
                key: 'service',
                heading: 'Service Menu Pages',
                customGroup: 'Service' as CmsMenuGroup,
              },
              {
                key: 'discover',
                heading: 'Discover Kia Menu Pages',
                customGroup: 'Discover Kia' as CmsMenuGroup,
              },
              {
                key: 'custom',
                heading: 'Standalone Custom Pages',
                customGroup: 'Custom' as CmsMenuGroup,
              },
            ] as const
          ).map((section) => {
            const builtIns =
              section.key === 'custom'
                ? []
                : filteredBuiltInPages.filter((p) => p.menuGroup === section.key);
            const customs = filteredCustomPages.filter((p) => p.menuGroup === section.customGroup);
            if (builtIns.length === 0 && customs.length === 0) return null;

            return (
              <div key={section.key} className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  {section.heading}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {builtIns.map(renderBuiltInPageCard)}
                  {customs.map(renderCustomPageCard)}
                </div>
              </div>
            );
          })}

          {filteredBuiltInPages.length === 0 && filteredCustomPages.length === 0 && (
            <div className="border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-500">
              No pages match your current filter or search query.
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* FULL-SCREEN BUILT-IN PAGE EDITOR MODAL                            */}
      {/* ================================================================= */}
      {editingPageKey && activeDef && (
        <div
          className="fixed inset-0 z-50 bg-[#05141F]/70 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${activeDef.name}`}
        >
          <div className="bg-white w-full max-w-6xl max-h-[95vh] flex flex-col border border-slate-200 shadow-2xl">
            {/* Modal Header */}
            <div className="bg-white border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="bg-[#05141F] text-white text-[10px] font-bold uppercase px-2 py-0.5">
                    {activeDef.menuLabel}
                  </span>
                  <span className="text-xs font-mono text-slate-500">{activeDef.route}</span>
                </div>
                <h2 className="mt-1 text-base sm:text-lg font-bold text-[#05141F] truncate">
                  Page Editor — {activeDef.name}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeDef.route}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-semibold text-[#05141F] hover:border-[#05141F]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View Live
                </a>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePage()}
                  className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Publishing...' : 'Publish Page'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPageKey(null)}
                  className="p-2 text-slate-500 hover:text-[#05141F]"
                  aria-label="Close page editor"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Editor Tabs */}
            <div className="bg-[#F5F6F8] border-b border-slate-200 px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              {(
                [
                  { id: 'content', label: '1. Page Content & Form Builder', icon: Sliders },
                  { id: 'hero', label: '2. Optional Hero Banner & Intro', icon: Layout },
                  {
                    id: 'blocks',
                    label: `3. Custom Content Blocks (${activePageCfg.blocks.length})`,
                    icon: Blocks,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModalTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    modalTab === t.id
                      ? 'border-[#BB162B] text-[#05141F] bg-white'
                      : 'border-transparent text-slate-500 hover:text-[#05141F]'
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              ))}
            </div>

            {modalMessage && (
              <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 text-xs font-medium text-emerald-900 shrink-0">
                {modalMessage}
              </div>
            )}

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {/* TAB 1: PAGE CONTENT & MODULE SETTINGS */}
              {modalTab === 'content' && (
                <div className="space-y-6">
                  {/* EMI CALCULATOR */}
                  {editingPageKey === 'emi_calculator' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(
                        [
                          ['emiTitle', 'Page Title'],
                          ['emiPreviewPlaceholder', 'Vehicle Preview Placeholder Text'],
                          ['emiParametersTitle', 'Parameters Section Heading'],
                          ['emiParametersSubtitle', 'Parameters Subtitle'],
                          ['emiCalculateLabel', 'Calculate Button Label'],
                          ['emiResetLabel', 'Reset Button Label'],
                          ['emiBookOnlineLabel', 'Book Online Button Label'],
                          ['emiBookOnlineLink', 'Book Online Destination Link'],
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
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, [field]: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* EVALUATE YOUR CAR */}
                  {editingPageKey === 'evaluate' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {(
                          [
                            ['evaluateBadge', 'Top Market Data Badge'],
                            ['evaluateTitle', 'Page Title'],
                            ['evaluateSubtitle', 'Page Subtitle'],
                            ['evaluateCustomerHeading', 'Customer Details Section Heading'],
                            ['evaluateVehicleHeading', 'Vehicle Assessment Section Heading'],
                            ['evaluateResultTitle', 'Valuation Result Heading'],
                            ['evaluateExchangeCtaLabel', 'Exchange CTA Button Label'],
                            ['evaluateExchangeCtaLink', 'Exchange CTA Destination Link'],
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
                                setDraft((p) => ({
                                  ...p,
                                  pages: { ...p.pages, [field]: e.target.value },
                                }))
                              }
                              className="w-full h-9 px-2.5 text-xs border border-slate-300"
                            />
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Valuation Disclaimer Text
                        </label>
                        <textarea
                          rows={2}
                          value={draft.pages.evaluateDisclaimer}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              pages: { ...p.pages, evaluateDisclaimer: e.target.value },
                            }))
                          }
                          className="w-full p-2.5 text-xs border border-slate-300"
                        />
                      </div>
                      {renderBuiltInFormEditor('evaluate')}
                    </div>
                  )}

                  {/* DOWNLOAD BROCHURE + PER-VEHICLE PDF UPLOADS */}
                  {editingPageKey === 'brochure' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Page Title
                          </label>
                          <input
                            type="text"
                            value={draft.pages.brochureTitle}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, brochureTitle: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Subtitle
                          </label>
                          <input
                            type="text"
                            value={draft.pages.brochureSubtitle}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, brochureSubtitle: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Default Download Button Text
                          </label>
                          <input
                            type="text"
                            value={draft.pages.brochureButtonLabel}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, brochureButtonLabel: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                      </div>

                      <div className="border border-slate-200 bg-[#F9FAFB] p-4">
                        <CmsMediaField
                          kind="pdf"
                          label="Default Fallback Brochure PDF (used when a vehicle has no dedicated PDF)"
                          value={draft.pages.brochureDefaultPdfUrl || ''}
                          onChange={(val) =>
                            setDraft((p) => ({
                              ...p,
                              pages: { ...p.pages, brochureDefaultPdfUrl: val },
                            }))
                          }
                          placeholder="Upload a default PDF or choose from Media Library"
                        />
                      </div>

                      <div className="border border-slate-200 p-4 space-y-3">
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#05141F]">
                            Per-Vehicle Brochure PDF Files ({vehicles.length} models)
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Upload a dedicated PDF brochure for each model. Visitors clicking
                            &ldquo;Download Brochure&rdquo; will download that exact PDF file.
                          </p>
                        </div>

                        <div className="space-y-3">
                          {vehicles.map((v) => (
                            <div
                              key={v.id}
                              className="border border-slate-200 bg-[#F9FAFB] p-3 flex flex-col md:flex-row md:items-end gap-3"
                            >
                              <div className="flex-1 min-w-0">
                                <CmsMediaField
                                  compact
                                  kind="pdf"
                                  label={`${v.name} (${v.category}) — PDF Brochure`}
                                  value={vehiclePdfDrafts[v.id] ?? v.brochureUrl ?? ''}
                                  onChange={(val) =>
                                    setVehiclePdfDrafts((prev) => ({ ...prev, [v.id]: val }))
                                  }
                                  placeholder="Upload .pdf file or pick from Media Library"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={savingVehicleId === v.id}
                                onClick={() => void handleSaveVehiclePdf(v)}
                                className="h-9 shrink-0 bg-[#05141F] hover:bg-[#BB162B] disabled:opacity-60 text-white px-4 text-xs font-semibold"
                              >
                                {savingVehicleId === v.id ? 'Saving...' : 'Save Vehicle PDF'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* FIND A DEALER */}
                  {editingPageKey === 'dealers' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(
                        [
                          ['dealersTitle', 'Page Title'],
                          ['dealersSearchLabel', 'Search Field Label'],
                          ['dealersSearchPlaceholder', 'Search Placeholder'],
                          ['dealersProvinceLabel', 'Province Filter Label'],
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
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, [field]: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* SERVICE HUB */}
                  {editingPageKey === 'service_hub' && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Service Hub Title
                          </label>
                          <input
                            type="text"
                            value={draft.pages.serviceHubTitle}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, serviceHubTitle: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Toll-Free Banner Intro Text
                          </label>
                          <input
                            type="text"
                            value={draft.pages.tollFreeIntro}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, tollFreeIntro: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#05141F]">
                            Service Hub Cards ({draft.pages.serviceHubCards.length})
                          </h3>
                          <button
                            type="button"
                            onClick={() => {
                              const nextCard: ServiceHubCard = {
                                id: `svc-${Date.now()}`,
                                title: 'New Service Card',
                                desc: 'Short description for this service option.',
                                cta: 'EXPLORE',
                                link: '/service/book-a-service',
                                icon: 'calendar',
                                customIconUrl: '',
                              };
                              setDraft((p) => ({
                                ...p,
                                pages: {
                                  ...p.pages,
                                  serviceHubCards: [...p.pages.serviceHubCards, nextCard],
                                },
                              }));
                            }}
                            className="inline-flex items-center gap-1 bg-[#05141F] text-white px-3 py-1.5 text-xs font-semibold"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Card
                          </button>
                        </div>

                        {draft.pages.serviceHubCards.map((card, idx) => (
                          <div
                            key={card.id}
                            className="border border-slate-200 bg-[#F9FAFB] p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#05141F]">
                                Card #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    pages: {
                                      ...p.pages,
                                      serviceHubCards: p.pages.serviceHubCards.filter(
                                        (_, i) => i !== idx,
                                      ),
                                    },
                                  }))
                                }
                                className="text-xs text-[#BB162B] hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                              <input
                                type="text"
                                value={card.title}
                                onChange={(e) => {
                                  const next = [...draft.pages.serviceHubCards];
                                  next[idx] = { ...next[idx], title: e.target.value };
                                  setDraft((p) => ({
                                    ...p,
                                    pages: { ...p.pages, serviceHubCards: next },
                                  }));
                                }}
                                placeholder="Card Title"
                                className="h-9 px-2.5 text-xs border border-slate-300 bg-white"
                              />
                              <input
                                type="text"
                                value={card.cta}
                                onChange={(e) => {
                                  const next = [...draft.pages.serviceHubCards];
                                  next[idx] = { ...next[idx], cta: e.target.value };
                                  setDraft((p) => ({
                                    ...p,
                                    pages: { ...p.pages, serviceHubCards: next },
                                  }));
                                }}
                                placeholder="CTA Label"
                                className="h-9 px-2.5 text-xs border border-slate-300 bg-white"
                              />
                              <input
                                type="text"
                                value={card.link}
                                onChange={(e) => {
                                  const next = [...draft.pages.serviceHubCards];
                                  next[idx] = { ...next[idx], link: e.target.value };
                                  setDraft((p) => ({
                                    ...p,
                                    pages: { ...p.pages, serviceHubCards: next },
                                  }));
                                }}
                                placeholder="/service/..."
                                className="h-9 px-2.5 text-xs font-mono border border-slate-300 bg-white"
                              />
                              <select
                                value={card.icon}
                                onChange={(e) => {
                                  const next = [...draft.pages.serviceHubCards];
                                  next[idx] = {
                                    ...next[idx],
                                    icon: e.target.value as ServiceHubCard['icon'],
                                  };
                                  setDraft((p) => ({
                                    ...p,
                                    pages: { ...p.pages, serviceHubCards: next },
                                  }));
                                }}
                                className="h-9 px-2 text-xs border border-slate-300 bg-white"
                              >
                                <option value="map_pin">Map Pin Icon</option>
                                <option value="calendar">Calendar Icon</option>
                                <option value="message">Message Icon</option>
                              </select>
                            </div>
                            <input
                              type="text"
                              value={card.desc}
                              onChange={(e) => {
                                const next = [...draft.pages.serviceHubCards];
                                next[idx] = { ...next[idx], desc: e.target.value };
                                setDraft((p) => ({
                                  ...p,
                                  pages: { ...p.pages, serviceHubCards: next },
                                }));
                              }}
                              placeholder="Card description"
                              className="w-full h-9 px-2.5 text-xs border border-slate-300 bg-white"
                            />
                            <CmsMediaField
                              compact
                              kind="icon"
                              label="Custom Uploaded Icon (Optional — overrides preset icon)"
                              value={card.customIconUrl || ''}
                              onChange={(val) => {
                                const next = [...draft.pages.serviceHubCards];
                                next[idx] = { ...next[idx], customIconUrl: val };
                                setDraft((p) => ({
                                  ...p,
                                  pages: { ...p.pages, serviceHubCards: next },
                                }));
                              }}
                              placeholder="Upload PNG/SVG icon or choose from Media Library"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SERVICE CENTERS */}
                  {editingPageKey === 'service_centers' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(
                        [
                          ['serviceCentersTitle', 'Page Title'],
                          ['tollFreeIntro', 'Toll-Free Banner Text'],
                          ['serviceCentersSearchLabel', 'Search Field Label'],
                          ['serviceCentersSearchPlaceholder', 'Search Placeholder'],
                          ['serviceCentersProvinceLabel', 'Province Filter Label'],
                          ['serviceCentersBookLabel', 'Book Service Button Label'],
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
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, [field]: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* BOOK SERVICE / SERVICE ENQUIRY / TEST DRIVE / SALE ENQUIRY */}
                  {(editingPageKey === 'book_service' ||
                    editingPageKey === 'service_enquiry' ||
                    editingPageKey === 'test_drive' ||
                    editingPageKey === 'sale_enquiry') &&
                    activeDef.formKey && (
                      <div className="space-y-5">
                        {(editingPageKey === 'book_service' ||
                          editingPageKey === 'service_enquiry') && (
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Toll-Free Banner Text
                            </label>
                            <input
                              type="text"
                              value={draft.pages.tollFreeIntro}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  pages: { ...p.pages, tollFreeIntro: e.target.value },
                                }))
                              }
                              className="w-full h-9 px-2.5 text-xs border border-slate-300"
                            />
                          </div>
                        )}
                        {renderBuiltInFormEditor(activeDef.formKey)}
                      </div>
                    )}

                  {/* NEWS & PR */}
                  {editingPageKey === 'news' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            News Page Title
                          </label>
                          <input
                            type="text"
                            value={draft.pages.newsTitle}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, newsTitle: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            News Page Subtitle
                          </label>
                          <input
                            type="text"
                            value={draft.pages.newsSubtitle}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                pages: { ...p.pages, newsSubtitle: e.target.value },
                              }))
                            }
                            className="w-full h-9 px-2.5 text-xs border border-slate-300"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 bg-[#F5F6F8] border border-slate-200 p-3">
                        Tip: Individual press articles &amp; offers are managed in the &ldquo;Offers
                        &amp; News&rdquo; sidebar tab, and you can add hero banners, videos, or rich
                        sections to this page using Tabs 2 &amp; 3 above.
                      </p>
                    </div>
                  )}

                  {/* CONTACT US: CONTACT DETAILS + INTERACTIVE GOOGLE MAP PIN + FULL FORM BUILDER */}
                  {editingPageKey === 'contact' && (
                    <div className="space-y-6">
                      <ContactMapStudioPanel
                        contactDetails={{
                          ...DEFAULT_CONTACT_DETAILS,
                          ...(draft.pages.contactDetails || {}),
                        }}
                        onChange={updateContactDetails}
                      />
                      {renderBuiltInFormEditor('contact')}
                    </div>
                  )}

                  {/* TERMS OF USE / PRIVACY POLICY */}
                  {editingPageKey === 'terms' && renderLegalEditor('terms')}
                  {editingPageKey === 'privacy' && renderLegalEditor('privacy')}
                </div>
              )}

              {/* TAB 2: OPTIONAL HERO BANNER & INTRO */}
              {modalTab === 'hero' && (
                <div className="space-y-5 max-w-3xl">
                  <label className="flex items-center gap-2.5 text-xs font-bold text-[#05141F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(activePageCfg.heroEnabled)}
                      onChange={(e) =>
                        updateActivePageCfg((prev) => ({
                          ...prev,
                          heroEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#05141F]"
                    />
                    Enable Full-Width Hero Banner at Top of {activeDef.name}
                  </label>

                  <CmsMediaField
                    kind="hero"
                    label="Hero Banner Background Image"
                    value={activePageCfg.heroImageUrl || ''}
                    onChange={(val) =>
                      updateActivePageCfg((prev) => ({ ...prev, heroImageUrl: val }))
                    }
                    placeholder="Upload a banner photo or pick from Media Library"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Hero Eyebrow Label
                      </label>
                      <input
                        type="text"
                        value={activePageCfg.heroEyebrow || ''}
                        onChange={(e) =>
                          updateActivePageCfg((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                        }
                        placeholder="e.g., KIA NEPAL OFFICIAL"
                        className="w-full h-9 px-2.5 text-xs border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Dark Overlay Opacity ({activePageCfg.heroOverlayOpacity ?? 55}%)
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={85}
                        value={activePageCfg.heroOverlayOpacity ?? 55}
                        onChange={(e) =>
                          updateActivePageCfg((prev) => ({
                            ...prev,
                            heroOverlayOpacity: Number(e.target.value),
                          }))
                        }
                        className="w-full mt-2 accent-[#05141F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Top Introductory Copy (Shown inside Hero Banner, or as intro strip if Hero is
                      off)
                    </label>
                    <textarea
                      rows={3}
                      value={activePageCfg.introText || ''}
                      onChange={(e) =>
                        updateActivePageCfg((prev) => ({ ...prev, introText: e.target.value }))
                      }
                      placeholder="Optional welcome message or announcement for this page..."
                      className="w-full p-2.5 text-xs border border-slate-300"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: WORDPRESS CUSTOM CONTENT BLOCKS BUILDER */}
              {modalTab === 'blocks' && (
                <BlocksBuilderPanel
                  blocks={activePageCfg.blocks}
                  pageName={activeDef.name}
                  onChange={(blocks) => updateActivePageCfg((prev) => ({ ...prev, blocks }))}
                />
              )}
            </div>

            {/* Modal Sticky Footer */}
            <div className="bg-white border-t border-slate-200 px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div>
                {confirmDeleteKey === `modal-builtin:${activeDef.key}` ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#BB162B]">
                      Remove {activeDef.name} from live site?
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteBuiltInPage(activeDef.key)}
                      className="bg-[#BB162B] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(null)}
                      className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteKey(`modal-builtin:${activeDef.key}`)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#BB162B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete This Page
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingPageKey(null)}
                  className="border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-[#05141F] hover:text-[#05141F]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePage()}
                  className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-5 py-2 text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Publishing...' : 'Publish Live Page Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* FULL-SCREEN CUSTOM PAGE CREATOR & EDITOR MODAL                    */}
      {/* ================================================================= */}
      {customPageDraft && (
        <div
          className="fixed inset-0 z-50 bg-[#05141F]/70 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={isNewCustomPage ? 'Create New Page' : `Edit ${customPageDraft.title}`}
        >
          <div className="bg-white w-full max-w-6xl max-h-[95vh] flex flex-col border border-slate-200 shadow-2xl">
            {/* Modal Header */}
            <div className="bg-white border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="bg-[#BB162B] text-white text-[10px] font-bold uppercase px-2 py-0.5">
                    {isNewCustomPage ? 'New Custom Page' : `Custom · ${customPageDraft.menuGroup}`}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {normalizeCustomSlug(customPageDraft.slug)}
                  </span>
                </div>
                <h2 className="mt-1 text-base sm:text-lg font-bold text-[#05141F] truncate">
                  {customPageDraft.title || 'Untitled Custom Page'}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!isNewCustomPage && customPageDraft.isActive && (
                  <a
                    href={normalizeCustomSlug(customPageDraft.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-semibold text-[#05141F] hover:border-[#05141F]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Live
                  </a>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveCustomPage()}
                  className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Publishing...' : isNewCustomPage ? 'Create & Publish Page' : 'Save Page'}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomPageDraft(null)}
                  className="p-2 text-slate-500 hover:text-[#05141F]"
                  aria-label="Close custom page editor"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Editor Tabs */}
            <div className="bg-[#F5F6F8] border-b border-slate-200 px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              {(
                [
                  { id: 'settings', label: '1. Page URL, Menu & Status', icon: Globe },
                  { id: 'hero', label: '2. Hero Banner & Intro', icon: Layout },
                  {
                    id: 'blocks',
                    label: `3. Content Blocks (${customPageDraft.blocks.length})`,
                    icon: Blocks,
                  },
                  {
                    id: 'modules',
                    label: `4. Embedded Form & Map${
                      customPageDraft.includeForm || customPageDraft.includeContactMap
                        ? ' (Active)'
                        : ''
                    }`,
                    icon: Mail,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCustomModalTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    customModalTab === t.id
                      ? 'border-[#BB162B] text-[#05141F] bg-white'
                      : 'border-transparent text-slate-500 hover:text-[#05141F]'
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              ))}
            </div>

            {modalMessage && (
              <div
                className={`border-b px-6 py-2.5 text-xs font-medium shrink-0 ${
                  modalMessage.toLowerCase().includes('reserved') ||
                  modalMessage.toLowerCase().includes('already uses') ||
                  modalMessage.toLowerCase().includes('failed')
                    ? 'bg-red-50 border-red-200 text-[#BB162B]'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {modalMessage}
              </div>
            )}

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {/* TAB 1: SETTINGS, URL & MENU VISIBILITY */}
              {customModalTab === 'settings' && (
                <div className="space-y-5 max-w-4xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Page Title *
                      </label>
                      <input
                        type="text"
                        value={customPageDraft.title}
                        onChange={(e) => {
                          const title = e.target.value;
                          setCustomPageDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  title,
                                  slug:
                                    isNewCustomPage && prev.slug.startsWith('/custom-page-')
                                      ? `/${slugify(title) || 'custom-page'}`
                                      : prev.slug,
                                }
                              : prev,
                          );
                        }}
                        placeholder="e.g., Corporate Fleet Sales"
                        className="w-full h-10 px-3 text-xs font-semibold border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Clean URL Route (No #) *
                      </label>
                      <input
                        type="text"
                        value={customPageDraft.slug}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, slug: e.target.value } : prev,
                          )
                        }
                        onBlur={() =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, slug: normalizeCustomSlug(prev.slug) } : prev,
                          )
                        }
                        placeholder="/buy/corporate-fleet or /about-kia"
                        className="w-full h-10 px-3 text-xs font-mono border border-slate-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Page Subtitle / Lead Description
                    </label>
                    <textarea
                      rows={2}
                      value={customPageDraft.subtitle}
                      onChange={(e) =>
                        setCustomPageDraft((prev) =>
                          prev ? { ...prev, subtitle: e.target.value } : prev,
                        )
                      }
                      placeholder="Short summary displayed under the page title."
                      className="w-full p-2.5 text-xs border border-slate-300"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Menu Group / Section
                      </label>
                      <select
                        value={customPageDraft.menuGroup}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, menuGroup: e.target.value as CmsMenuGroup } : prev,
                          )
                        }
                        className="w-full h-10 px-3 text-xs border border-slate-300 bg-white"
                      >
                        <option value="Buy">Buy Menu</option>
                        <option value="Service">Service Menu</option>
                        <option value="Discover Kia">Discover Kia Menu</option>
                        <option value="Custom">Standalone Custom Page</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Mega-Menu Short Caption (if shown in Header Menu)
                      </label>
                      <input
                        type="text"
                        value={customPageDraft.menuDescription || ''}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, menuDescription: e.target.value } : prev,
                          )
                        }
                        placeholder="Short caption shown under the link in the dropdown menu"
                        className="w-full h-10 px-3 text-xs border border-slate-300"
                      />
                    </div>
                  </div>

                  <div className="border border-slate-200 bg-[#F9FAFB] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customPageDraft.isActive}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, isActive: e.target.checked } : prev,
                          )
                        }
                        className="mt-0.5 h-4 w-4 accent-[#05141F]"
                      />
                      <span>
                        <strong className="block text-[#05141F]">Published / Live</strong>
                        <span className="text-[11px] text-slate-500">
                          Uncheck to keep this page as a private draft.
                        </span>
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(customPageDraft.showInHeaderMenu)}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, showInHeaderMenu: e.target.checked } : prev,
                          )
                        }
                        className="mt-0.5 h-4 w-4 accent-[#05141F]"
                      />
                      <span>
                        <strong className="block text-[#05141F]">Auto-Add to Header Menu</strong>
                        <span className="text-[11px] text-slate-500">
                          Shows automatically under the selected menu group.
                        </span>
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(customPageDraft.showInFooter)}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, showInFooter: e.target.checked } : prev,
                          )
                        }
                        className="mt-0.5 h-4 w-4 accent-[#05141F]"
                      />
                      <span>
                        <strong className="block text-[#05141F]">Auto-Add to Footer</strong>
                        <span className="text-[11px] text-slate-500">
                          Lists a direct link in the website footer.
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: HERO BANNER & INTRO */}
              {customModalTab === 'hero' && (
                <div className="space-y-5 max-w-3xl">
                  <label className="flex items-center gap-2.5 text-xs font-bold text-[#05141F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(customPageDraft.heroEnabled)}
                      onChange={(e) =>
                        setCustomPageDraft((prev) =>
                          prev ? { ...prev, heroEnabled: e.target.checked } : prev,
                        )
                      }
                      className="h-4 w-4 accent-[#05141F]"
                    />
                    Enable Full-Width Hero Banner at Top of Page
                  </label>

                  <CmsMediaField
                    kind="hero"
                    label="Hero Banner Background Image"
                    value={customPageDraft.heroImageUrl || ''}
                    onChange={(val) =>
                      setCustomPageDraft((prev) => (prev ? { ...prev, heroImageUrl: val } : prev))
                    }
                    placeholder="Upload a banner photo or pick from Media Library"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Hero Eyebrow Label
                      </label>
                      <input
                        type="text"
                        value={customPageDraft.heroEyebrow || ''}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, heroEyebrow: e.target.value } : prev,
                          )
                        }
                        placeholder="e.g., KIA NEPAL"
                        className="w-full h-9 px-2.5 text-xs border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Dark Overlay Opacity ({customPageDraft.heroOverlayOpacity ?? 55}%)
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={85}
                        value={customPageDraft.heroOverlayOpacity ?? 55}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev
                              ? { ...prev, heroOverlayOpacity: Number(e.target.value) }
                              : prev,
                          )
                        }
                        className="w-full mt-2 accent-[#05141F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Introductory Copy
                    </label>
                    <textarea
                      rows={3}
                      value={customPageDraft.introText || ''}
                      onChange={(e) =>
                        setCustomPageDraft((prev) =>
                          prev ? { ...prev, introText: e.target.value } : prev,
                        )
                      }
                      placeholder="Optional welcome message or announcement for this page..."
                      className="w-full p-2.5 text-xs border border-slate-300"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: CONTENT BLOCKS */}
              {customModalTab === 'blocks' && (
                <BlocksBuilderPanel
                  blocks={customPageDraft.blocks}
                  pageName={customPageDraft.title || 'this page'}
                  onChange={(blocks) =>
                    setCustomPageDraft((prev) => (prev ? { ...prev, blocks } : prev))
                  }
                />
              )}

              {/* TAB 4: OPTIONAL EMBEDDED FORM BUILDER & GOOGLE MAP */}
              {customModalTab === 'modules' && (
                <div className="space-y-6">
                  {/* Embedded Form Toggle + Full FormSchemaEditor */}
                  <div className="border border-slate-200 bg-[#F9FAFB] p-4 space-y-4">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#05141F] block">
                          Embed Interactive Form (with Layout, Custom Fields &amp; Email Routing)
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Turn this on to place a fully editable form with SMTP email routing
                          directly on this page.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(customPageDraft.includeForm)}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  includeForm: e.target.checked,
                                  formConfig:
                                    prev.formConfig ||
                                    createDefaultEmbeddedForm(prev.id, prev.title),
                                }
                              : prev,
                          )
                        }
                        className="h-4 w-4 accent-[#05141F]"
                      />
                    </label>

                    {customPageDraft.includeForm && customPageDraft.formConfig && (
                      <FormSchemaEditor
                        formConfig={customPageDraft.formConfig}
                        defaultFields={createDefaultCustomFormFields()}
                        titleBadge={normalizeCustomSlug(customPageDraft.slug)}
                        onChange={(nextForm) =>
                          setCustomPageDraft((prev) =>
                            prev ? { ...prev, formConfig: nextForm } : prev,
                          )
                        }
                      />
                    )}
                  </div>

                  {/* Embedded Contact Map Toggle + ContactMapStudioPanel */}
                  <div className="border border-slate-200 bg-[#F9FAFB] p-4 space-y-4">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#05141F] block">
                          Embed Contact Details &amp; Interactive Google Map Pin
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Great for branch pages, event venues, showrooms, or regional hubs.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(customPageDraft.includeContactMap)}
                        onChange={(e) =>
                          setCustomPageDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  includeContactMap: e.target.checked,
                                  contactDetails: prev.contactDetails || {
                                    ...DEFAULT_CONTACT_DETAILS,
                                  },
                                }
                              : prev,
                          )
                        }
                        className="h-4 w-4 accent-[#05141F]"
                      />
                    </label>

                    {customPageDraft.includeContactMap && (
                      <ContactMapStudioPanel
                        contactDetails={{
                          ...DEFAULT_CONTACT_DETAILS,
                          ...(customPageDraft.contactDetails || {}),
                        }}
                        showEnabledToggle={false}
                        onChange={(patch) =>
                          setCustomPageDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  contactDetails: {
                                    ...DEFAULT_CONTACT_DETAILS,
                                    ...(prev.contactDetails || {}),
                                    ...patch,
                                  },
                                }
                              : prev,
                          )
                        }
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Sticky Footer */}
            <div className="bg-white border-t border-slate-200 px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div>
                {!isNewCustomPage && (
                  <>
                    {confirmDeleteKey === `modal-custom:${customPageDraft.id}` ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#BB162B]">
                          Permanently delete this page?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCustomPage(customPageDraft.id)}
                          className="bg-[#BB162B] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`modal-custom:${customPageDraft.id}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#BB162B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Custom Page
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCustomPageDraft(null)}
                  className="border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-[#05141F] hover:text-[#05141F]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveCustomPage()}
                  className="inline-flex items-center gap-1.5 bg-[#BB162B] hover:bg-[#9B1022] disabled:opacity-60 text-white px-5 py-2 text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving
                    ? 'Publishing...'
                    : isNewCustomPage
                      ? 'Create & Publish Page'
                      : 'Publish Page Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
