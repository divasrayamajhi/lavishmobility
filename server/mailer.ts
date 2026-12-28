import nodemailer from 'nodemailer';
import type { Booking, CmsFormConfig } from '../src/types/cms.ts';

const STRICT_EMAIL_REGEX = /^[^\s@<>(),;:"\\[\]\r\n]+@[^\s@<>(),;:"\\[\]\r\n]+\.[^\s@<>(),;:"\\[\]\r\n]{2,}$/;

export interface MailConfigStatus {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  from: string;
  defaultRecipient: string;
}

export interface EmailDispatchResult {
  status: 'sent' | 'skipped_not_configured' | 'failed';
  routedTo: string;
  error?: string;
}

function stripHeaderLineBreaks(value: string, maxLen = 200): string {
  return String(value ?? '')
    .replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseValidEmailList(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const parts = String(raw)
    .split(/[;,]/)
    .map((item) => stripHeaderLineBreaks(item, 160).toLowerCase())
    .filter((item) => STRICT_EMAIL_REGEX.test(item));
  return Array.from(new Set(parts)).slice(0, 5);
}

export function getMailConfigStatus(brandName?: string): MailConfigStatus {
  const host = stripHeaderLineBreaks(process.env.SMTP_HOST || '', 160);
  const portRaw = Number(process.env.SMTP_PORT || 465);
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : 465;
  const secureEnv = String(process.env.SMTP_SECURE ?? '').trim().toLowerCase();
  const secure =
    secureEnv === 'true' ? true : secureEnv === 'false' ? false : port === 465;
  const user = stripHeaderLineBreaks(process.env.SMTP_USER || '', 160);
  const pass = String(process.env.SMTP_PASS || '');
  const displayBrand = stripHeaderLineBreaks(
    brandName || process.env.SITE_BRAND_NAME || 'Lavish Mobility',
    80,
  );
  const from =
    stripHeaderLineBreaks(process.env.SMTP_FROM || '', 200) ||
    (user && STRICT_EMAIL_REGEX.test(user)
      ? `${displayBrand} <${user}>`
      : `${displayBrand} <info@lavishmobility.com>`);
  const defaultRecipient = parseValidEmailList(
    process.env.DEFAULT_FORM_EMAIL || user,
  ).join(', ');

  return {
    configured: Boolean(host && user && pass),
    host,
    port,
    secure,
    from,
    defaultRecipient,
  };
}

function createSmtpTransporter(brandName?: string) {
  const status = getMailConfigStatus(brandName);
  if (!status.configured) return null;

  const user = stripHeaderLineBreaks(process.env.SMTP_USER || '', 160);
  const pass = String(process.env.SMTP_PASS || '');

  return {
    status,
    transporter: nodemailer.createTransport({
      host: status.host,
      port: status.port,
      secure: status.secure,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    }),
  };
}

function formatSubject(
  template: string,
  formTitle: string,
  customerName: string,
  vehicleName = '',
  brandName = 'Lavish Mobility',
): string {
  const cleanTemplate =
    template.trim() || `[${brandName}] New ${formTitle} from {{fullName}}`;
  return stripHeaderLineBreaks(
    cleanTemplate
      .replace(/\{\{fullName\}\}|\{name\}/gi, stripHeaderLineBreaks(customerName, 80))
      .replace(/\{\{vehicleName\}\}|\{vehicle\}/gi, stripHeaderLineBreaks(vehicleName, 80))
      .replace(/\{\{form\}\}|\{form\}/gi, stripHeaderLineBreaks(formTitle, 80)),
    180,
  );
}

function buildSubmissionRows(booking: Booking): Array<[string, string]> {
  const rows: Array<[string, string]> = [
    ['Submission ID', booking.id],
    ['Form', booking.formTitle || booking.type],
    ['Full Name', booking.fullName],
    ['Email', booking.email],
    ['Phone', booking.phone],
  ];

  if (booking.vehicleName) rows.push(['Vehicle', booking.vehicleName]);
  if (booking.variantName) rows.push(['Variant / Model Detail', booking.variantName]);
  if (booking.showroomName) rows.push(['Showroom / Service Center', booking.showroomName]);
  if (booking.preferredDate) rows.push(['Preferred Date', booking.preferredDate]);
  if (booking.serviceType) rows.push(['Service Type', booking.serviceType]);
  if (booking.registrationNumber) rows.push(['Registration No.', booking.registrationNumber]);

  if (booking.extraFields && typeof booking.extraFields === 'object') {
    for (const [k, v] of Object.entries(booking.extraFields)) {
      const key = String(k ?? '').trim();
      const val = String(v ?? '').trim();
      if (key && val) {
        rows.push([key, val]);
      }
    }
  }

  if (booking.message) rows.push(['Message / Details', booking.message]);
  const createdTs =
    typeof booking.createdAt === 'string' || typeof booking.createdAt === 'number'
      ? booking.createdAt
      : Date.now();
  rows.push([
    'Submitted At',
    new Date(createdTs).toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' }) + ' (NPT)',
  ]);

  return rows;
}

export async function sendFormRoutingEmail(params: {
  booking: Booking;
  formConfig?: Partial<CmsFormConfig> | null;
  fallbackRecipient?: string;
  brandName?: string;
}): Promise<EmailDispatchResult> {
  const { booking, formConfig, fallbackRecipient, brandName } = params;
  const displayBrand = stripHeaderLineBreaks(
    brandName || process.env.SITE_BRAND_NAME || 'Lavish Mobility',
    80,
  );

  const recipients = parseValidEmailList(
    formConfig?.recipientEmail ||
      fallbackRecipient ||
      process.env.DEFAULT_FORM_EMAIL ||
      process.env.SMTP_USER,
  );
  const ccList = parseValidEmailList(formConfig?.ccEmail);
  const routedTo = recipients.join(', ');

  if (recipients.length === 0) {
    return {
      status: 'skipped_not_configured',
      routedTo: '',
      error: 'No valid recipient email configured for this form.',
    };
  }

  const smtp = createSmtpTransporter(displayBrand);
  if (!smtp) {
    return {
      status: 'skipped_not_configured',
      routedTo,
      error: 'SMTP hosting credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured.',
    };
  }

  const formTitle = booking.formTitle || formConfig?.title || 'Website Enquiry';
  const subject = formatSubject(
    formConfig?.emailSubjectTemplate || `[${displayBrand}] New ${formTitle} from {{fullName}}`,
    formTitle,
    booking.fullName,
    booking.vehicleName,
    displayBrand,
  );
  const rows = buildSubmissionRows(booking);

  const textBody = [
    `${displayBrand} — ${formTitle}`,
    '='.repeat(48),
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    `This notification was routed automatically from ${displayBrand}.`,
  ].join('\n');

  const htmlRows = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:12px;font-weight:700;color:#4b5563;text-transform:uppercase;letter-spacing:0.04em;width:36%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#05141f;white-space:pre-wrap;vertical-align:top;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join('');

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f8f9fa;padding:24px;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;">
        <div style="background:#05141f;color:#ffffff;padding:20px 24px;">
          <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#9ca3af;">${escapeHtml(displayBrand)} — Automated Form Routing</div>
          <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;">${escapeHtml(formTitle)}</h1>
        </div>
        <div style="padding:20px 24px;">
          <table style="width:100%;border-collapse:collapse;">
            ${htmlRows}
          </table>
        </div>
        <div style="background:#f3f4f6;padding:12px 24px;font-size:11px;color:#6b7280;">
          Reply directly to this email to contact ${escapeHtml(booking.fullName)} (${escapeHtml(booking.email)}).
        </div>
      </div>
    </div>
  `;

  try {
    const replyTo = STRICT_EMAIL_REGEX.test(booking.email)
      ? stripHeaderLineBreaks(booking.email, 160)
      : undefined;

    await smtp.transporter.sendMail({
      from: smtp.status.from,
      to: recipients.join(', '),
      cc: ccList.length > 0 ? ccList.join(', ') : undefined,
      replyTo,
      subject,
      text: textBody,
      html: htmlBody,
    });

    if (formConfig?.sendAutoReply && replyTo) {
      const autoSubject = formatSubject(
        formConfig.autoReplySubject || `Thank you for contacting ${displayBrand}`,
        formTitle,
        booking.fullName,
        booking.vehicleName,
        displayBrand,
      );
      const autoBodyText = (
        formConfig.autoReplyMessage ||
        `Thank you for reaching out to ${displayBrand}. Our team has received your submission and will get back to you shortly.`
      ).replace(/\{\{fullName\}\}|\{name\}/gi, booking.fullName);

      try {
        await smtp.transporter.sendMail({
          from: smtp.status.from,
          to: replyTo,
          subject: autoSubject,
          text: autoBodyText,
          html: `
            <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f8f9fa;padding:24px;">
              <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;">
                <div style="background:#05141f;color:#ffffff;padding:18px 24px;">
                  <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#9ca3af;">${escapeHtml(displayBrand)}</div>
                  <h2 style="margin:6px 0 0;font-size:18px;font-weight:700;">${escapeHtml(autoSubject)}</h2>
                </div>
                <div style="padding:22px 24px;font-size:14px;line-height:1.65;color:#1f2937;white-space:pre-wrap;">${escapeHtml(autoBodyText)}</div>
              </div>
            </div>
          `,
        });
      } catch {
        // Non-fatal: primary admin notification already succeeded.
      }
    }

    return { status: 'sent', routedTo };
  } catch (err) {
    return {
      status: 'failed',
      routedTo,
      error: err instanceof Error ? err.message : 'SMTP delivery failed.',
    };
  }
}

export async function sendTestRoutingEmail(
  toEmail: string,
  brandName?: string,
): Promise<{ ok: boolean; error?: string }> {
  const recipients = parseValidEmailList(toEmail);
  if (recipients.length === 0) {
    return { ok: false, error: 'Please enter a valid recipient email address.' };
  }

  const displayBrand = stripHeaderLineBreaks(
    brandName || process.env.SITE_BRAND_NAME || 'Lavish Mobility',
    80,
  );
  const smtp = createSmtpTransporter(displayBrand);
  if (!smtp) {
    return {
      ok: false,
      error:
        'Hosting SMTP credentials are not configured yet. Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, and SMTP_PASS in cPanel Environment Variables or your server .env file.',
    };
  }

  try {
    await smtp.transporter.verify();
    await smtp.transporter.sendMail({
      from: smtp.status.from,
      to: recipients.join(', '),
      subject: `[${displayBrand} CMS] SMTP Email Routing Test Successful`,
      text: `Your hosting mail provider (${smtp.status.host}:${smtp.status.port}) is connected and routing form submissions successfully.`,
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f8f9fa;padding:24px;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;">
            <div style="background:#05141f;color:#ffffff;padding:18px 24px;">
              <h2 style="margin:0;font-size:18px;font-weight:700;">${escapeHtml(displayBrand)} — SMTP Routing Verified</h2>
            </div>
            <div style="padding:20px 24px;font-size:14px;line-height:1.6;color:#1f2937;">
              Your hosting mail server (<strong>${escapeHtml(smtp.status.host)}:${smtp.status.port}</strong>, ${smtp.status.secure ? 'SSL/TLS' : 'STARTTLS'}) is configured properly. Website forms will now route submissions directly to each form's configured email address.
            </div>
          </div>
        </div>
      `,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'SMTP test delivery failed.',
    };
  }
}
