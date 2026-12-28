import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  createDefaultCustomFormFields,
  DEFAULT_FORM_FIELDS_BY_KEY,
  DEFAULT_FORM_LAYOUT,
} from '../../data/siteContentDefaults';
import { MailConfigStatus, sendTestMail } from '../../lib/cmsService';
import {
  BuiltInFormKey,
  CmsCustomFormPage,
  CmsFormConfig,
  CmsSiteContent,
  slugify,
} from '../../types/cms';
import { FormSchemaEditor } from './FormSchemaEditor';

interface FormsEmailRoutingTabProps {
  draft: CmsSiteContent;
  setDraft: React.Dispatch<React.SetStateAction<CmsSiteContent>>;
  mailStatus?: MailConfigStatus;
}

const BUILT_IN_FORM_META: Array<{ key: BuiltInFormKey; label: string; route: string }> = [
  { key: 'contact', label: 'Contact Us', route: '/contact-us' },
  { key: 'test_drive', label: 'Book a Test Drive', route: '/test-drive' },
  { key: 'sale_enquiry', label: 'Request a Quote', route: '/sale-enquiry' },
  { key: 'evaluate', label: 'Evaluate / Vehicle Assessment', route: '/buy/evaluate' },
  { key: 'book_service', label: 'Book a Service', route: '/service/book-a-service' },
  { key: 'service_enquiry', label: 'Service Enquiry', route: '/service/enquiry' },
];

export const FormsEmailRoutingTab: React.FC<FormsEmailRoutingTabProps> = ({
  draft,
  setDraft,
  mailStatus,
}) => {
  const [selectedBuiltIn, setSelectedBuiltIn] = useState<BuiltInFormKey>('contact');
  const [testEmail, setTestEmail] = useState(mailStatus?.defaultRecipient || '');
  const [testingMail, setTestingMail] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmDeleteCustomIdx, setConfirmDeleteCustomIdx] = useState<number | null>(null);

  const activeForm: CmsFormConfig = draft.forms[selectedBuiltIn];
  const activeBuiltInMeta = BUILT_IN_FORM_META.find((m) => m.key === selectedBuiltIn);

  const updateBuiltInForm = (next: CmsFormConfig) => {
    setDraft((prev) => ({
      ...prev,
      forms: {
        ...prev.forms,
        [selectedBuiltIn]: next,
      },
    }));
  };

  const addCustomForm = () => {
    const num = draft.customForms.length + 1;
    const slug = `custom-enquiry-${num}`;
    const newForm: CmsCustomFormPage = {
      key: `cform-${Date.now()}`,
      name: `Custom Form ${num}`,
      slug,
      isActive: true,
      title: `Custom Form ${num}`,
      subtitle: 'Fill out the form below and our team will respond promptly.',
      submitButtonLabel: 'SUBMIT',
      privacyNotice:
        'Your personal information is being collected by Kia Nepal so that we can respond to your request in accordance with our Privacy Policy.',
      privacyCheckboxLabel: 'I agree to the',
      successHeading: 'Submission Received',
      successMessage:
        'Thank you for reaching out. Your submission has been routed to our team and we will contact you shortly.',
      recipientEmail: mailStatus?.defaultRecipient || 'info@lavishmobility.com',
      ccEmail: '',
      emailSubjectTemplate: `[Kia Nepal] New Custom Form ${num} — {{fullName}}`,
      sendAutoReply: true,
      autoReplySubject: 'Thank you for contacting Kia Nepal',
      autoReplyMessage:
        'Thank you, {{fullName}}. We have received your submission and our Kia Nepal team will reach out shortly.',
      layout: { ...DEFAULT_FORM_LAYOUT },
      extraFields: [],
      fields: createDefaultCustomFormFields(),
    };
    setDraft((prev) => ({
      ...prev,
      customForms: [...prev.customForms, newForm],
    }));
  };

  const updateCustomForm = (idx: number, patch: Partial<CmsCustomFormPage>) => {
    setDraft((prev) => ({
      ...prev,
      customForms: prev.customForms.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const deleteCustomForm = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      customForms: prev.customForms.filter((_, i) => i !== idx),
    }));
    setConfirmDeleteCustomIdx(null);
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestResult(null);
    setTestingMail(true);
    try {
      await sendTestMail(testEmail);
      setTestResult({
        ok: true,
        msg: `Test email sent successfully to ${testEmail}. Check your inbox!`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Unable to send test email.',
      });
    } finally {
      setTestingMail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hosting Mail Provider (SMTP) Status & Test Tool */}
      <div className="border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#05141F]" />
              <h2 className="text-sm font-bold text-[#05141F]">
                Hosting Mail Provider (SMTP) Routing
              </h2>
              {mailStatus?.configured ? (
                <span className="inline-flex items-center gap-1 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="h-3 w-3" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
                  <ShieldAlert className="h-3 w-3" /> Env Setup Needed on Host
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Every website form — built-in forms, custom standalone forms, and forms embedded inside
              custom pages — routes submissions via your hosting SMTP server directly to its
              configured recipient email(s) while saving a copy in Bookings &amp; Leads.
            </p>
          </div>
        </div>

        {mailStatus?.configured ? (
          <div className="grid grid-cols-1 gap-3 border border-slate-200 bg-[#F5F6F8] p-3.5 text-xs sm:grid-cols-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500">SMTP Host</span>
              <p className="mt-0.5 font-mono font-semibold text-[#05141F]">
                {mailStatus.host}:{mailStatus.port} ({mailStatus.secure ? 'SSL/TLS' : 'STARTTLS'})
              </p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500">Sender (From)</span>
              <p className="mt-0.5 font-mono text-[#05141F]">{mailStatus.from}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500">
                Fallback Recipient
              </span>
              <p className="mt-0.5 font-mono text-[#05141F]">
                {mailStatus.defaultRecipient || 'Per-form recipient'}
              </p>
            </div>
          </div>
        ) : (
          <div className="border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1.5">
            <p className="font-semibold">
              To activate live email delivery on cPanel (Setup Node.js App &rarr; Environment
              Variables or server <code className="font-mono">.env</code>), configure these values
              and restart the Node app:
            </p>
            <p className="font-mono text-[11px] text-amber-900">
              SMTP_HOST=mail.lavishmobility.com &middot; SMTP_PORT=465 &middot; SMTP_SECURE=true
              &middot; SMTP_USER=info@lavishmobility.com &middot;
              SMTP_PASS=&lt;your-mailbox-password&gt; &middot; SMTP_FROM=&quot;Lavish Mobility
              &lt;info@lavishmobility.com&gt;&quot; &middot;
              DEFAULT_FORM_EMAIL=info@lavishmobility.com
            </p>
          </div>
        )}

        <form onSubmit={handleSendTest} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="email"
            required
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter email address to send a live SMTP test..."
            className="h-9 flex-1 border border-slate-300 px-3 text-xs focus:border-[#05141F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={testingMail}
            className="inline-flex h-9 items-center justify-center gap-1.5 bg-[#05141F] px-4 text-xs font-semibold text-white hover:bg-[#13293D] disabled:opacity-60 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            {testingMail ? 'Sending...' : 'Send Test Email'}
          </button>
        </form>

        {testResult && (
          <div
            className={`px-3.5 py-2.5 text-xs font-medium border ${
              testResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-[#BB162B]'
            }`}
          >
            {testResult.msg}
          </div>
        )}
      </div>

      {/* Built-In Forms Builder (Layout + Add/Edit/Delete Fields + Email Routing) */}
      <div className="border border-slate-200 bg-white p-5 space-y-5">
        <div>
          <h2 className="text-sm font-bold text-[#05141F]">
            Built-In Website Forms — Full Layout, Field Builder &amp; Email Routing
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select any built-in form to edit its layout style, add/delete/reorder any field, resize
            columns, change labels, or configure SMTP recipient email routing.
          </p>
        </div>

        {/* Form Selector Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
          {BUILT_IN_FORM_META.map((item) => {
            const active = selectedBuiltIn === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedBuiltIn(item.key)}
                className={`px-3.5 py-2 text-xs font-semibold border transition ${
                  active
                    ? 'border-[#05141F] bg-[#05141F] text-white'
                    : 'border-slate-200 bg-[#F5F6F8] text-[#05141F] hover:border-[#05141F]'
                }`}
              >
                {item.label}{' '}
                <span
                  className={`font-mono text-[10px] ${active ? 'text-slate-300' : 'text-slate-500'}`}
                >
                  ({item.route})
                </span>
              </button>
            );
          })}
        </div>

        {activeForm && (
          <FormSchemaEditor
            formConfig={activeForm}
            defaultFields={DEFAULT_FORM_FIELDS_BY_KEY[selectedBuiltIn]}
            titleBadge={activeBuiltInMeta?.route}
            onChange={updateBuiltInForm}
          />
        )}
      </div>

      {/* Standalone Custom Forms Builder */}
      <div className="border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#05141F]">
              Standalone Custom Forms Builder (/forms/...)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Create unlimited standalone forms (e.g., Corporate Fleet, Exchange Carnival, Event
              RSVP) with full layout, custom fields, and email routing. Tip: You can also embed
              forms inside any full page in the <strong>Pages Catalog</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={addCustomForm}
            className="inline-flex items-center gap-1.5 bg-[#05141F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#13293D]"
          >
            <Plus className="h-3.5 w-3.5" /> Create New Form
          </button>
        </div>

        {draft.customForms.length === 0 ? (
          <div className="border border-dashed border-slate-300 bg-[#F5F6F8] p-8 text-center text-xs text-slate-500">
            No standalone custom forms created yet. Click <strong>Create New Form</strong> to launch
            a form at <code className="font-mono">/forms/your-slug</code> with full layout control
            and email routing.
          </div>
        ) : (
          <div className="space-y-6">
            {draft.customForms.map((cform, idx) => (
              <div
                key={cform.key || cform.slug || idx}
                className="border border-slate-300 bg-[#F9FAFB] p-4 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="bg-[#05141F] px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                      /forms/{cform.slug}
                    </span>
                    <a
                      href={`/forms/${cform.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-[#05141F]"
                    >
                      Open Live <ExternalLink className="h-3 w-3" />
                    </a>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#05141F]">
                      <input
                        type="checkbox"
                        checked={cform.isActive}
                        onChange={(e) => updateCustomForm(idx, { isActive: e.target.checked })}
                        className="accent-[#05141F]"
                      />
                      Active / Published
                    </label>
                  </div>

                  {confirmDeleteCustomIdx === idx ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-[#BB162B]">Delete form?</span>
                      <button
                        type="button"
                        onClick={() => deleteCustomForm(idx)}
                        className="bg-[#BB162B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#9B1022]"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCustomIdx(null)}
                        className="border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCustomIdx(idx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#BB162B] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Form
                    </button>
                  )}
                </div>

                {/* URL Slug & Internal Name */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                      Form Internal Name
                    </label>
                    <input
                      type="text"
                      value={cform.name}
                      onChange={(e) =>
                        updateCustomForm(idx, { name: e.target.value, title: e.target.value })
                      }
                      className="h-9 w-full border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                      URL Slug (/forms/...)
                    </label>
                    <input
                      type="text"
                      value={cform.slug}
                      onChange={(e) =>
                        updateCustomForm(idx, {
                          slug: slugify(e.target.value) || `form-${idx + 1}`,
                        })
                      }
                      className="h-9 w-full border border-slate-300 bg-white px-2.5 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Full FormSchemaEditor for Layout, Fields, Copy & Email Routing */}
                <FormSchemaEditor
                  formConfig={cform}
                  defaultFields={createDefaultCustomFormFields()}
                  titleBadge={`/forms/${cform.slug}`}
                  onChange={(next) =>
                    updateCustomForm(idx, {
                      ...next,
                      fields: next.fields || [],
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
