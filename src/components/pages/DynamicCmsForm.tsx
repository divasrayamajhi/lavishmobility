import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { NEPAL_CAR_BRANDS, VALUATION_YEARS } from '../../data/nepalValuationData';
import { DEFAULT_FORM_LAYOUT } from '../../data/siteContentDefaults';
import { createCustomerBooking } from '../../lib/cmsService';
import {
  BookingType,
  CmsFormConfig,
  CmsFormField,
  NEPAL_DISTRICTS_BY_PROVINCE,
  NEPAL_PROVINCES,
  Showroom,
  Vehicle,
} from '../../types/cms';

const SERVICE_TYPES = [
  'Periodic Maintenance Service (PMS)',
  'EV High-Voltage Diagnostics & Battery Check',
  'General Repair & Mechanical Inspection',
  'AC Service & Cabin Sanitization',
  'Bodyshop, Denting & Painting',
  'Wheel Alignment, Balancing & Brakes',
  'Warranty / Software Update (GDS)',
];

const TIME_SLOTS = [
  '09:30 AM – 10:30 AM',
  '10:30 AM – 11:30 AM',
  '11:30 AM – 12:30 PM',
  '01:30 PM – 02:30 PM',
  '02:30 PM – 03:30 PM',
  '03:30 PM – 04:30 PM',
];

export interface DynamicFormSubmissionPayload {
  valuesById: Record<string, string>;
  valuesByLabel: Record<string, string>;
  byRole: Record<string, string>;
}

interface DynamicCmsFormProps {
  formConfig: CmsFormConfig;
  bookingType: BookingType;
  formKey: string;
  vehicles?: Vehicle[];
  showrooms?: Showroom[];
  initialValuesByRole?: Record<string, string>;
  defaultServiceType?: string;
  defaultVehicleFallback?: string;
  defaultShowroomFallback?: string;
  returnPath?: string;
  returnLabel?: string;
  onNavigate: (path: string) => void;
  /** Optional custom submit handler (e.g. EvaluatePage computes instant NPR valuation) */
  onCustomSubmit?: (payload: DynamicFormSubmissionPayload) => Promise<void>;
  /** Optional external error / submitting override when using onCustomSubmit */
  externalSubmitting?: boolean;
  externalError?: string | null;
}

function getWidthColSpan(width: CmsFormField['width'], isSingleColumn: boolean): string {
  if (isSingleColumn) return 'sm:col-span-6';
  if (width === 'half') return 'sm:col-span-3';
  if (width === 'third') return 'sm:col-span-2';
  return 'sm:col-span-6';
}

export const DynamicCmsForm: React.FC<DynamicCmsFormProps> = ({
  formConfig,
  bookingType,
  formKey,
  vehicles = [],
  showrooms = [],
  initialValuesByRole = {},
  defaultServiceType = 'Website Enquiry',
  defaultVehicleFallback = 'General Kia Nepal Enquiry',
  defaultShowroomFallback = 'Continental Trading Enterprises Pvt. Ltd.',
  returnPath = '/',
  returnLabel = 'RETURN HOME',
  onNavigate,
  onCustomSubmit,
  externalSubmitting,
  externalError,
}) => {
  const layout = { ...DEFAULT_FORM_LAYOUT, ...(formConfig.layout || {}) };
  const fields: CmsFormField[] = useMemo(() => {
    const base = Array.isArray(formConfig.fields) ? formConfig.fields : [];
    const extra = Array.isArray(formConfig.extraFields) ? formConfig.extraFields : [];
    // Include legacy extraFields if they aren't already in fields
    const existingIds = new Set(base.map((f) => f.id));
    return [...base, ...extra.filter((ef) => !existingIds.has(ef.id))];
  }, [formConfig.fields, formConfig.extraFields]);

  // Seed initial values from initialValuesByRole and smart defaults
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of fields) {
      if (f.mappedRole && initialValuesByRole[f.mappedRole]) {
        init[f.id] = initialValuesByRole[f.mappedRole];
      } else if (f.mappedRole === 'condition' && f.options && f.options[1]) {
        init[f.id] = f.options[1];
      } else if (f.mappedRole === 'owners' && f.options && f.options[0]) {
        init[f.id] = f.options[0];
      } else {
        init[f.id] = '';
      }
    }
    return init;
  });

  const [agreePrivacy, setAgreePrivacy] = useState(!layout.showPrivacyBox);
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const submitting = externalSubmitting ?? internalSubmitting;
  const error = externalError ?? internalError;

  const dealers = useMemo(
    () =>
      showrooms.filter(
        (s) => s.facilityType === 'Showroom' || s.facilityType === 'Showroom & Service',
      ),
    [showrooms],
  );

  const serviceCenters = useMemo(
    () =>
      showrooms.filter(
        (s) => s.facilityType === 'Service Center' || s.facilityType === 'Showroom & Service',
      ),
    [showrooms],
  );

  const brandNames = useMemo(() => Object.keys(NEPAL_CAR_BRANDS), []);

  // Look up active province & brand across fields for dependent dropdowns
  const selectedProvince = useMemo(() => {
    const provField = fields.find(
      (f) => f.dynamicSource === 'nepal_provinces' || f.mappedRole === 'province',
    );
    return provField ? values[provField.id] || '' : '';
  }, [fields, values]);

  const selectedDistrict = useMemo(() => {
    const distField = fields.find(
      (f) => f.dynamicSource === 'nepal_districts' || f.mappedRole === 'district',
    );
    return distField ? values[distField.id] || '' : '';
  }, [fields, values]);

  const selectedBrand = useMemo(() => {
    const brandField = fields.find(
      (f) => f.dynamicSource === 'car_brands' || f.mappedRole === 'brand',
    );
    return brandField ? values[brandField.id] || '' : '';
  }, [fields, values]);

  const getFieldOptions = (field: CmsFormField): string[] => {
    switch (field.dynamicSource) {
      case 'vehicles':
        return vehicles.map((v) => v.name);
      case 'showrooms':
        return (dealers.length > 0 ? dealers : showrooms).map((s) => `${s.name} (${s.city})`);
      case 'service_centers': {
        const scoped = serviceCenters.filter((c) => {
          if (selectedProvince && c.province !== selectedProvince) return false;
          if (
            selectedDistrict &&
            !c.city.toLowerCase().includes(selectedDistrict.toLowerCase()) &&
            !c.address.toLowerCase().includes(selectedDistrict.toLowerCase())
          ) {
            return false;
          }
          return true;
        });
        const list = scoped.length > 0 ? scoped : serviceCenters;
        return list.map((c) => `${c.name} — ${c.city}`);
      }
      case 'nepal_provinces':
        return [...NEPAL_PROVINCES];
      case 'nepal_districts':
        return selectedProvince ? NEPAL_DISTRICTS_BY_PROVINCE[selectedProvince] || [] : [];
      case 'years':
        return VALUATION_YEARS.map(String);
      case 'car_brands':
        return brandNames;
      case 'car_models':
        return selectedBrand ? (NEPAL_CAR_BRANDS[selectedBrand] || []).map((m) => m.name) : [];
      case 'service_types':
        return SERVICE_TYPES;
      case 'time_slots':
        return TIME_SLOTS;
      default:
        return Array.isArray(field.options) ? field.options : [];
    }
  };

  const handleFieldChange = (field: CmsFormField, nextVal: string) => {
    setValues((prev) => {
      const next = { ...prev, [field.id]: nextVal };
      // Reset dependent district when province changes
      if (field.dynamicSource === 'nepal_provinces' || field.mappedRole === 'province') {
        for (const f of fields) {
          if (f.dynamicSource === 'nepal_districts' || f.mappedRole === 'district') {
            next[f.id] = '';
          }
        }
      }
      // Reset dependent car model when brand changes
      if (field.dynamicSource === 'car_brands' || field.mappedRole === 'brand') {
        for (const f of fields) {
          if (f.dynamicSource === 'car_models' || f.mappedRole === 'carModel') {
            next[f.id] = '';
          }
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInternalError(null);

    if (layout.showPrivacyBox && !agreePrivacy) {
      setInternalError('Please agree to the Privacy Policy before submitting.');
      return;
    }

    const valuesByLabel: Record<string, string> = {};
    const byRole: Record<string, string> = {};

    for (const f of fields) {
      if (f.type === 'section_heading') continue;
      const val = (values[f.id] || '').trim();
      if (f.required && !val) {
        setInternalError(`Please complete the required field: ${f.label}`);
        return;
      }
      if (val) {
        valuesByLabel[f.label] = val;
      }
      if (f.mappedRole && f.mappedRole !== 'none' && val) {
        byRole[f.mappedRole] = val;
      }
    }

    // Smart fallback role detection by field type/label if admin added a field without explicitly setting mappedRole
    if (!byRole.fullName) {
      const nameField = fields.find(
        (f) => f.type === 'text' && /name/i.test(f.label) && (values[f.id] || '').trim(),
      );
      if (nameField) byRole.fullName = values[nameField.id].trim();
    }
    if (!byRole.email) {
      const emailField = fields.find((f) => f.type === 'email' && (values[f.id] || '').trim());
      if (emailField) byRole.email = values[emailField.id].trim();
    }
    if (!byRole.phone) {
      const phoneField = fields.find((f) => f.type === 'tel' && (values[f.id] || '').trim());
      if (phoneField) byRole.phone = values[phoneField.id].trim();
    }
    if (!byRole.message) {
      const msgField = fields.find((f) => f.type === 'textarea' && (values[f.id] || '').trim());
      if (msgField) byRole.message = values[msgField.id].trim();
    }

    const payload: DynamicFormSubmissionPayload = {
      valuesById: values,
      valuesByLabel,
      byRole,
    };

    if (onCustomSubmit) {
      await onCustomSubmit(payload);
      return;
    }

    setInternalSubmitting(true);
    try {
      const id = await createCustomerBooking({
        type: bookingType,
        formKey,
        formTitle: formConfig.title || formConfig.name,
        fullName: byRole.fullName || 'Website Visitor',
        phone: byRole.phone || '0000000000',
        email: byRole.email || 'no-email@kia.com.np',
        vehicleName: byRole.vehicleName || defaultVehicleFallback,
        variantName: byRole.mileage ? `${byRole.mileage} km` : '',
        showroomName: byRole.showroomName || defaultShowroomFallback,
        preferredDate: byRole.preferredDate || '',
        serviceType: byRole.serviceType || defaultServiceType,
        registrationNumber: byRole.registrationNumber || '',
        message: byRole.message || formConfig.title || defaultServiceType,
        extraFields: valuesByLabel,
      });
      setSuccessId(id);
    } catch (err) {
      setInternalError(err instanceof Error ? err.message : 'Unable to submit form.');
    } finally {
      setInternalSubmitting(false);
    }
  };

  if (successId) {
    return (
      <div className="border border-slate-200 bg-[#F7F7F7] p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
        <h2 className="mt-4 text-xl font-bold text-[#05141F]">
          {formConfig.successHeading || 'Thank You'}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {formConfig.successMessage ||
            'Your submission has been recorded and routed to our Kia Nepal team.'}
        </p>
        <p className="mt-3 font-mono text-xs text-slate-500">Reference ID: {successId}</p>
        <button
          type="button"
          onClick={() => onNavigate(returnPath)}
          className="mt-6 bg-[#05141F] px-7 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-[#BB162B] transition"
        >
          {returnLabel}
        </button>
      </div>
    );
  }

  const isSingleColumn = layout.style === 'single_column';
  const isBoxed = layout.style === 'compact_boxed';
  const isSplit = layout.style === 'split_card';

  const submitVariantClass =
    layout.submitVariant === 'red'
      ? 'bg-[#BB162B] text-white hover:bg-[#9B1022]'
      : layout.submitVariant === 'outline'
        ? 'border-2 border-[#05141F] bg-white text-[#05141F] hover:bg-[#05141F] hover:text-white'
        : 'bg-[#05141F] text-white hover:bg-[#13293D]';

  const submitAlignClass =
    layout.submitAlign === 'center'
      ? 'flex justify-center'
      : layout.submitAlign === 'full'
        ? 'block'
        : 'flex justify-start';

  const formElement = (
    <form
      onSubmit={handleSubmit}
      className={`space-y-6 ${
        isBoxed ? 'border border-slate-200 bg-[#F9FAFB] p-6 sm:p-8' : ''
      }`}
    >
      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {fields.length === 0 ? (
        <div className="border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
          No fields configured for this form yet. Add fields in the Admin CMS Form Editor.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-6">
          {fields.map((field) => {
            const spanClass = getWidthColSpan(field.width, isSingleColumn);

            if (field.type === 'section_heading') {
              return (
                <div key={field.id} className="sm:col-span-6 pt-3 first:pt-0">
                  <h2 className="border-b-2 border-[#05141F] pb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#05141F]">
                    {field.label}
                  </h2>
                  {field.helpText && (
                    <p className="mt-1.5 text-xs text-slate-500">{field.helpText}</p>
                  )}
                </div>
              );
            }

            const val = values[field.id] || '';
            const options = getFieldOptions(field);
            const isOtherCarModel =
              field.dynamicSource === 'car_models' && selectedBrand === 'Other';
            const isDisabledSelect =
              (field.dynamicSource === 'nepal_districts' && !selectedProvince) ||
              (field.dynamicSource === 'car_models' && !selectedBrand);

            return (
              <div key={field.id} className={spanClass}>
                {field.type !== 'checkbox' && (
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F]">
                    {field.label}
                    {field.required && <span className="ml-1 text-[#BB162B]">*</span>}
                  </label>
                )}

                {field.type === 'textarea' ? (
                  <textarea
                    rows={4}
                    required={field.required}
                    value={val}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                    placeholder={field.placeholder || ''}
                    className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] placeholder:text-slate-400 focus:border-[#05141F] focus:outline-none"
                  />
                ) : field.type === 'select' && !isOtherCarModel ? (
                  <select
                    required={field.required}
                    disabled={isDisabledSelect}
                    value={val}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                    className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] disabled:bg-slate-50 disabled:text-slate-400 focus:border-[#05141F] focus:outline-none"
                  >
                    <option value="">
                      {isDisabledSelect
                        ? field.dynamicSource === 'car_models'
                          ? 'Select Brand first'
                          : 'Select Province first'
                        : field.placeholder || `Select ${field.label}`}
                    </option>
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'radio' ? (
                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    {(options.length > 0 ? options : ['Yes', 'No']).map((opt) => (
                      <label
                        key={opt}
                        className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#05141F]"
                      >
                        <input
                          type="radio"
                          name={`radio_${field.id}`}
                          required={field.required}
                          checked={val === opt}
                          onChange={() => handleFieldChange(field, opt)}
                          className="h-4 w-4 accent-[#05141F]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : field.type === 'checkbox' ? (
                  <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-[#05141F]">
                    <input
                      type="checkbox"
                      required={field.required}
                      checked={val === 'Yes'}
                      onChange={(e) =>
                        handleFieldChange(field, e.target.checked ? 'Yes' : '')
                      }
                      className="mt-0.5 h-4 w-4 accent-[#05141F]"
                    />
                    <span>
                      {field.label}
                      {field.required && <span className="ml-1 text-[#BB162B]">*</span>}
                    </span>
                  </label>
                ) : (
                  <input
                    type={isOtherCarModel ? 'text' : field.type}
                    required={field.required}
                    value={val}
                    min={field.type === 'number' ? 0 : undefined}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                    placeholder={
                      isOtherCarModel
                        ? 'Enter vehicle model name'
                        : field.placeholder || ''
                    }
                    className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] placeholder:text-slate-400 focus:border-[#05141F] focus:outline-none"
                  />
                )}

                {field.helpText && (
                  <p className="mt-1 text-[11px] text-slate-500">{field.helpText}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {layout.showPrivacyBox && (
        <div className="bg-[#F7F7F7] p-5 text-[13px] leading-relaxed text-slate-600 sm:p-6">
          <p>
            {formConfig.privacyNotice ||
              'Your personal information is being collected by Kia Nepal to respond to your request in accordance with our Privacy Policy.'}
          </p>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-[#05141F]">
            <input
              type="checkbox"
              checked={agreePrivacy}
              onChange={(e) => setAgreePrivacy(e.target.checked)}
              className="h-4 w-4 accent-[#05141F]"
            />
            <span>
              {formConfig.privacyCheckboxLabel || 'I agree to the'}{' '}
              <button
                type="button"
                onClick={() => onNavigate('/privacy-policy')}
                className="underline"
              >
                Privacy Policy
              </button>
            </span>
          </label>
        </div>
      )}

      <div className={submitAlignClass}>
        <button
          type="submit"
          disabled={submitting}
          className={`px-10 py-3.5 text-xs font-bold uppercase tracking-[0.12em] transition disabled:opacity-60 ${submitVariantClass} ${
            layout.submitAlign === 'full' ? 'w-full' : 'w-full sm:w-auto'
          }`}
        >
          {submitting ? 'SUBMITTING...' : formConfig.submitButtonLabel || 'SUBMIT'}
        </button>
      </div>
    </form>
  );

  if (isSplit) {
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 bg-[#05141F] p-6 text-white sm:p-8 space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F87171]">
            KIA NEPAL
          </p>
          <h3 className="text-xl font-bold leading-snug">
            {layout.sidePanelTitle || formConfig.title || 'Need Direct Assistance?'}
          </h3>
          <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
            {layout.sidePanelBody ||
              formConfig.subtitle ||
              'Fill out the form and our dedicated Kia Nepal specialist will reach out promptly.'}
          </p>
        </div>
        <div className="lg:col-span-8">{formElement}</div>
      </div>
    );
  }

  return formElement;
};

export function getFormMaxWidthClass(layout?: CmsFormConfig['layout']): string {
  const mw = layout?.maxWidth || 'standard';
  if (layout?.style === 'split_card') return 'max-w-[1140px]';
  if (mw === 'narrow') return 'max-w-[640px]';
  if (mw === 'wide') return 'max-w-[1060px]';
  return 'max-w-[820px]';
}
