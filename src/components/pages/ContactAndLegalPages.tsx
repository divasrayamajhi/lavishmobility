import React, { useState } from 'react';
import {
  Building2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  BookingType,
  BuiltInFormKey,
  CmsContactDetailItem,
  CmsSiteContent,
  Showroom,
  Vehicle,
} from '../../types/cms';
import { GoogleLocationMap } from '../GoogleLocationMap';
import { useResolvedMediaUrl } from '../KiaLogo';
import { DynamicCmsForm, getFormMaxWidthClass } from './DynamicCmsForm';

const ContactExtraItemRow: React.FC<{ item: CmsContactDetailItem }> = ({ item }) => {
  const iconSrc = useResolvedMediaUrl(item.iconUrl);
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#05141F]/5 text-[#05141F]">
        {iconSrc ? (
          <img src={iconSrc} alt="" referrerPolicy="no-referrer" className="h-4 w-4 object-contain" />
        ) : (
          <Building2 className="h-4 w-4" />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
          {item.label}
        </p>
        {item.link && /^https?:\/\//i.test(item.link) ? (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-[#05141F] hover:text-[#BB162B] hover:underline break-words"
          >
            {item.value}
          </a>
        ) : (
          <p className="text-sm font-medium text-[#05141F] break-words">{item.value}</p>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 1. Contact Us / Test Drive / Request a Quote (#/contact-us, #/test-drive, #/sale-enquiry)
//    Exact visual match to Screenshots 35–37
// ============================================================================
export const ContactUsPage: React.FC<{
  mode: 'contact' | 'test_drive' | 'quote';
  vehicles: Vehicle[];
  showrooms: Showroom[];
  siteContent: CmsSiteContent;
  preselectedVehicleSlug?: string;
  onNavigate: (path: string) => void;
}> = ({ mode, vehicles, showrooms, siteContent, preselectedVehicleSlug, onNavigate }) => {
  const defaultVehicle =
    vehicles.find((v) => v.slug === preselectedVehicleSlug)?.name || '';

  const { pages, forms } = siteContent;
  const formKey: BuiltInFormKey =
    mode === 'test_drive' ? 'test_drive' : mode === 'quote' ? 'sale_enquiry' : 'contact';
  const formCfg = forms[formKey];

  const pageMeta = {
    contact: {
      title: formCfg.title || pages.contactTitle,
      subtitle: formCfg.subtitle || pages.contactSubtitle,
      bookingType: 'inquiry' as BookingType,
      serviceType: 'Contact Us',
    },
    test_drive: {
      title: formCfg.title || pages.testDriveTitle,
      subtitle: formCfg.subtitle || pages.testDriveSubtitle,
      bookingType: 'test_drive' as BookingType,
      serviceType: 'Test Drive',
    },
    quote: {
      title: formCfg.title || pages.quoteTitle,
      subtitle: formCfg.subtitle || pages.quoteSubtitle,
      bookingType: 'inquiry' as BookingType,
      serviceType: 'Sales Quote',
    },
  }[mode];

  const contactDetails = pages.contactDetails;
  const showContactDetailsMap = mode === 'contact' && contactDetails?.enabled !== false;
  const formWidthClass = getFormMaxWidthClass(formCfg.layout);

  return (
    <div className="bg-white">
      {showContactDetailsMap && contactDetails && (
        <section className="border-b border-slate-200 bg-[#F7F8FA]">
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-8 sm:py-14">
            <div className="mb-8">
              <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
                {pageMeta.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{pageMeta.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
              {/* Left Column: CMS-Editable Contact Details */}
              <div className="lg:col-span-5 bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#BB162B]">
                    {contactDetails.sectionHeading || 'HEAD OFFICE & SHOWROOM'}
                  </p>
                  <h2 className="mt-1.5 text-xl font-bold text-[#05141F]">
                    {contactDetails.companyName}
                  </h2>
                </div>

                <div className="space-y-4 pt-1">
                  {contactDetails.address && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#05141F]/5 text-[#05141F]">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          Address
                        </p>
                        <p className="text-sm font-medium text-[#05141F] whitespace-pre-line">
                          {contactDetails.address}
                        </p>
                      </div>
                    </div>
                  )}

                  {(contactDetails.phone || contactDetails.tollFree) && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#05141F]/5 text-[#05141F]">
                        <Phone className="h-4 w-4" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          Phone &amp; Hotline
                        </p>
                        {contactDetails.phone && (
                          <p className="text-sm font-medium text-[#05141F]">
                            <a href={`tel:${contactDetails.phone}`} className="hover:underline">
                              {contactDetails.phone}
                            </a>
                          </p>
                        )}
                        {contactDetails.tollFree && (
                          <p className="text-xs text-slate-600">{contactDetails.tollFree}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {contactDetails.email && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#05141F]/5 text-[#05141F]">
                        <Mail className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          Email
                        </p>
                        <a
                          href={`mailto:${contactDetails.email}`}
                          className="text-sm font-medium text-[#05141F] hover:text-[#BB162B] hover:underline break-all"
                        >
                          {contactDetails.email}
                        </a>
                      </div>
                    </div>
                  )}

                  {contactDetails.hours && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#05141F]/5 text-[#05141F]">
                        <Clock className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          Opening Hours
                        </p>
                        <p className="text-sm font-medium text-[#05141F] whitespace-pre-line">
                          {contactDetails.hours}
                        </p>
                      </div>
                    </div>
                  )}

                  {(contactDetails.extraItems || []).map((item) => (
                    <ContactExtraItemRow key={item.id} item={item} />
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <a
                    href={
                      contactDetails.mapDirectionsUrl &&
                      /^https?:\/\//i.test(contactDetails.mapDirectionsUrl)
                        ? contactDetails.mapDirectionsUrl
                        : `https://www.google.com/maps/search/?api=1&query=${contactDetails.mapLat},${contactDetails.mapLng}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 bg-[#05141F] px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#BB162B]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Open Pinned Location in Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Right Column: Interactive Pinned Google Map */}
              <div className="lg:col-span-7">
                <GoogleLocationMap
                  lat={contactDetails.mapLat}
                  lng={contactDetails.mapLng}
                  zoom={contactDetails.mapZoom}
                  pinTitle={contactDetails.mapPinTitle || contactDetails.companyName}
                  pinAddress={contactDetails.mapPinAddress || contactDetails.address}
                  directionsUrl={contactDetails.mapDirectionsUrl}
                  heightClass="h-[380px] sm:h-[460px]"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      <div className={`mx-auto ${formWidthClass} px-4 py-8 sm:px-6 sm:py-16`}>
        {!showContactDetailsMap ? (
          <>
            <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
              {pageMeta.title}
            </h1>
            <p className="mt-2 text-sm text-slate-500">{pageMeta.subtitle}</p>
          </>
        ) : (
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-3xl">
              Send Us a Message
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Fill out the enquiry form below and our team will get back to you promptly.
            </p>
          </div>
        )}

        <div className="mt-10">
          <DynamicCmsForm
            key={formKey}
            formConfig={formCfg}
            bookingType={pageMeta.bookingType}
            formKey={formKey}
            vehicles={vehicles}
            showrooms={showrooms}
            initialValuesByRole={defaultVehicle ? { vehicleName: defaultVehicle } : undefined}
            defaultServiceType={pageMeta.serviceType}
            defaultVehicleFallback={defaultVehicle || 'General Kia Nepal Enquiry'}
            defaultShowroomFallback="Continental Trading Enterprises Pvt. Ltd."
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. Legal Document Shell (Exact Sticky TOC Layout matching Screenshots 38–40 & 44)
// ============================================================================
interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
}

const LegalDocumentLayout: React.FC<{
  title: string;
  tocHeading?: string;
  introParagraphs?: string[];
  sections: LegalSection[];
}> = ({ title, tocHeading = 'TABLE OF CONTENTS', introParagraphs = [], sections }) => {
  const [activeId, setActiveId] = useState(sections[0]?.id || '');

  const scrollTo = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="bg-white">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 px-4 py-8 sm:px-10 sm:py-12 lg:grid-cols-12 lg:gap-12">
        {/* Mobile Compact Jump-to-Section Selector */}
        <div className="lg:hidden">
          <label
            htmlFor="mobile-legal-toc"
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-[#05141F]"
          >
            JUMP TO SECTION
          </label>
          <select
            id="mobile-legal-toc"
            value={activeId}
            onChange={(e) => scrollTo(e.target.value)}
            className="w-full border border-slate-300 bg-[#F7F7F7] px-3.5 py-2.5 text-sm font-medium text-[#05141F] focus:border-[#05141F] focus:outline-none"
          >
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.title}
              </option>
            ))}
          </select>
        </div>

        {/* Sticky Left TABLE OF CONTENTS Sidebar (Desktop) */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="lg:sticky lg:top-24">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#05141F]">
              {tocHeading}
            </p>
            <nav className="space-y-1">
              {sections.map((sec) => {
                const isActive = activeId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollTo(sec.id)}
                    className={`block w-full border-l-2 px-3 py-2 text-left text-[13px] leading-snug transition ${
                      isActive
                        ? 'border-[#05141F] bg-[#F7F7F7] font-bold text-[#05141F]'
                        : 'border-transparent text-slate-500 hover:text-[#05141F]'
                    }`}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Right Legal Copy */}
        <article className="lg:col-span-9">
          <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">{title}</h1>

          {introParagraphs.length > 0 && (
            <div className="mt-7 space-y-4 text-sm leading-7 text-slate-700">
              {introParagraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          )}

          <div className="mt-9 space-y-10">
            {sections.map((sec) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24">
                <h2 className="text-xl font-bold text-[#05141F]">{sec.title}</h2>
                <div className="mt-3 space-y-3.5 text-sm leading-7 text-slate-700">
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};

// ============================================================================
// 3. Terms of Use (#/terms-of-use — Screenshots 38-39)
// ============================================================================
const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    paragraphs: [
      "You are requested to read these terms and conditions carefully before accessing this website or other sites owned, hosted and maintained by Continental Trading Private Ltd., collectively referred to as 'Website'.",
      "These Terms and Conditions (the \"T&C\") constitute a valid and binding agreement between Kia Nepal and the user ('You/Your'). By using the Website, per se, You agree to be bound by all the terms and conditions as mentioned herein. The following terms and conditions and any amendments or modifications made thereto, govern the use of the Website and any content made available from or through the Website.",
      'By accessing the Website, You warrant that you have fully read and understood these T&C and agree to be legally bound by these terms and acknowledge unconditional acceptance without limitation or qualification of these T&C. We may change these T&C at any time without any prior notice in writing or otherwise to you, by posting changes on the Website. The continued use of our Website by you, after changes are posted means that you agree to be legally bound by these T&C as updated and/or amended.',
    ],
  },
  {
    id: 'eligibility',
    title: 'Eligibility',
    paragraphs: [
      'You warrant that You are competent to contract as per the law of Nepal Government and possess legal authority to use the products and services offered on the Website in accordance with the terms and conditions of booking, sale and delivery of services/vehicle(s) marketed by Kia Nepal.',
    ],
  },
  {
    id: 'users',
    title: 'Users',
    paragraphs: [
      'Users accessing kia.com.np agree to provide accurate, current, and complete information when submitting test drive bookings, service appointments, or sales enquiries through authorized forms on this Website.',
    ],
  },
  {
    id: 'ip-rights',
    title: 'Intellectual Property Rights',
    paragraphs: [
      'All trademarks, Kia CI 2.0 logos, model names, imagery, brochures, technical specifications, and software code displayed on this Website are the exclusive property of Kia Corporation and Continental Trading Enterprises Pvt. Ltd. Unauthorized reproduction or distribution is strictly prohibited.',
    ],
  },
  {
    id: 'access-info',
    title: 'Access to Information',
    paragraphs: [
      'Kia Nepal strives to maintain accurate Nepal ex-showroom pricing, specifications, and dealer locations. Specifications and features may vary by trim and are subject to change without prior notice.',
    ],
  },
  {
    id: 'use-of-info',
    title: 'Use of Information Provided in the Website',
    paragraphs: [
      'Information published on this Website, including EMI calculations and range figures, is provided for general informational purposes and does not constitute a binding financing or contractual offer.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable Use of Website',
    paragraphs: [
      'You agree not to misuse the Website, attempt unauthorized access to servers or databases, transmit malicious code, or scrape data in violation of applicable laws of Nepal.',
    ],
  },
  {
    id: 'third-party',
    title: 'Links to Third Party Sites',
    paragraphs: [
      'The Website may contain links to external sites operated by third parties. Continental Trading Private Ltd. is not responsible for the content, privacy practices, or availability of third-party websites.',
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    paragraphs: [
      'All vehicle bookings, deposits, and service payments are finalized directly with Continental Trading Enterprises Pvt. Ltd. or authorized Kia Nepal dealerships in accordance with prevailing Nepali Rupees (NPR) invoicing policies.',
    ],
  },
  {
    id: 'no-warranty',
    title: 'No Warranty',
    paragraphs: [
      'The Website and its contents are provided on an "as is" and "as available" basis without warranties of any kind beyond official written Kia vehicle and high-voltage battery warranties issued at delivery.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of Liability',
    paragraphs: [
      'In no event shall Continental Trading Private Ltd., its directors, employees, or authorized dealers be liable for any indirect, incidental, or consequential damages arising from your use of the Website.',
    ],
  },
  {
    id: 'indemnity',
    title: 'Indemnity',
    paragraphs: [
      'You agree to indemnify and hold harmless Continental Trading Private Ltd. and its affiliates from any claims, liabilities, or expenses resulting from your breach of these Terms of Use.',
    ],
  },
  {
    id: 'termination',
    title: 'Termination/Access Restriction',
    paragraphs: [
      'Kia Nepal reserves the right to restrict or terminate access to the Website or any service portal without notice in the event of suspected abuse or violation of these T&C.',
    ],
  },
  {
    id: 'additional-terms',
    title: 'Additional Terms',
    paragraphs: [
      'Specific promotional offers, exchange carnivals, and service campaigns may carry supplementary terms disclosed at authorized Kia Nepal dealerships.',
    ],
  },
  {
    id: 'governing-law',
    title: 'Governing Law and Jurisdiction',
    paragraphs: [
      'These Terms of Use shall be governed by and construed in accordance with the laws of the Government of Nepal. Any disputes arising hereunder shall be subject to the exclusive jurisdiction of the courts in Kathmandu, Nepal.',
    ],
  },
  {
    id: 'disclaimers-forms',
    title: 'Disclaimers related to Forms',
    paragraphs: [
      'Submitting an online booking, test drive request, or service appointment constitutes a request for scheduling. Confirmation is completed once contacted by an authorized Kia Nepal dealer or service advisor.',
    ],
  },
];

export const TermsOfUsePage: React.FC<{ siteContent: CmsSiteContent }> = ({ siteContent }) => (
  <LegalDocumentLayout
    title={siteContent.pages.termsTitle}
    tocHeading={siteContent.pages.termsTocHeading || 'TABLE OF CONTENTS'}
    introParagraphs={siteContent.pages.termsIntro || []}
    sections={
      siteContent.pages.termsSections.length > 0
        ? siteContent.pages.termsSections
        : TERMS_SECTIONS
    }
  />
);

// ============================================================================
// 4. Privacy Policy (#/privacy-policy — Screenshots 40 & 44)
// ============================================================================
const PRIVACY_INTRO = [
  'This Privacy Policy ("Privacy Policy") is intended to provide users of this website or other sites of the Company (defined hereinafter) collectively referred to as "Website" with clear and complete information about the data and information that the Company collects in connection with usage of the Website by the users and the way that data and information are stored and used.',
  'This Privacy Policy applies to the Website and the services available through the Website which is owned, hosted and maintained by Continental trading Private Ltd., and its affiliates ("the Company" or "We" or "Us" or "Ourselves") having its registered by Government of Nepal. All the content provided on the Website is general content for informational purpose only. We are committed to protect the privacy and information of the users who use the Website ("User" or "Users" or "You").',
  'Please review the Privacy Policy carefully so that you understand our privacy practices. In case you have any queries or concerns regarding this Privacy Policy, you should contact us by email at kia.com.np.',
];

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms of the Privacy Policy by the Users',
    paragraphs: [
      'This Privacy Policy is applicable on you when you access and use the website. By using the website, you signify your acceptance of the privacy policy and expressly consent to our collection, use, disclosure, and retention of your personal information as described in this Privacy Policy. If you do not agree to this Privacy Policy and/or to our processing of your data/information in the manner outlined in this Privacy Policy, please do not use this website or submit any personal data to us.',
    ],
  },
  {
    id: 'scope',
    title: 'Scope of the Privacy Policy',
    paragraphs: [
      'This Privacy Policy governs all personal information submitted through kia.com.np, including test drive reservations, EMI and quote enquiries, online service center appointments, and general customer contact forms.',
    ],
  },
  {
    id: 'information-collected',
    title: 'Information Collected',
    paragraphs: [
      'We collect information you voluntarily provide—such as your full name, email address, Nepal contact number, province and district, vehicle model, registration number, mileage, and VIN—solely to deliver requested dealership and after-sales services.',
    ],
  },
  {
    id: 'how-used',
    title: 'How Will Information Be Used',
    paragraphs: [
      'Collected data is used to schedule test drives, confirm workshop bay bookings, provide ex-showroom quotes, issue safety recall notifications, and improve Kia Nepal customer care quality.',
    ],
  },
  {
    id: 'disclosure',
    title: 'Disclosure of Information to Others',
    paragraphs: [
      'Your information may be shared only with authorized Kia Nepal dealers, Continental Service Pvt. Ltd. workshops, and financing partners as strictly required to fulfill your request or comply with Nepalese law.',
    ],
  },
  {
    id: 'protection-security',
    title: 'Protection and Security Information Collected by the Website',
    paragraphs: [
      'We employ industry-standard encryption, authenticated access controls, and strict role-based database security rules so customer submissions remain private and accessible only to the submitting user and verified Kia Nepal administrators.',
    ],
  },
  {
    id: 'retention',
    title: 'Retention of Personal Information',
    paragraphs: [
      'Personal data is retained only for as long as necessary to fulfill service, warranty, statutory, and customer-care obligations under applicable regulations of Nepal.',
    ],
  },
  {
    id: 'indemnification',
    title: 'Indemnification',
    paragraphs: [
      'Users are responsible for the accuracy of the contact and vehicle details they submit and agree to indemnify Continental Trading Private Ltd. against claims arising from inaccurate or unauthorized third-party submissions.',
    ],
  },
  {
    id: 'governing-law-privacy',
    title: 'Governing Law and Jurisdiction',
    paragraphs: [
      'This Privacy Policy is governed by the laws of Nepal, including applicable privacy and electronic transaction legislation, with exclusive jurisdiction vested in the courts of Kathmandu, Nepal.',
    ],
  },
  {
    id: 'changes-privacy',
    title: 'Changes in this Privacy Policy',
    paragraphs: [
      'Our privacy policy is subject to change at any time without notice. To make sure you are aware of any changes, please review this privacy policy periodically. Your continued use of the website signifies acceptance of any updated terms.',
    ],
  },
];

export const PrivacyPolicyPage: React.FC<{ siteContent: CmsSiteContent }> = ({ siteContent }) => (
  <LegalDocumentLayout
    title={siteContent.pages.privacyTitle}
    tocHeading={siteContent.pages.privacyTocHeading || 'TABLE OF CONTENTS'}
    introParagraphs={
      siteContent.pages.privacyIntro.length > 0
        ? siteContent.pages.privacyIntro
        : PRIVACY_INTRO
    }
    sections={
      siteContent.pages.privacySections.length > 0
        ? siteContent.pages.privacySections
        : PRIVACY_SECTIONS
    }
  />
);
