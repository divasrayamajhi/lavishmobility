import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Columns,
  Copy,
  Eye,
  LayoutGrid,
  Mail,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
} from 'lucide-react';
import { DEFAULT_FORM_LAYOUT } from '../../data/siteContentDefaults';
import {
  CmsFormConfig,
  CmsFormDynamicSource,
  CmsFormField,
  CmsFormFieldRole,
  CmsFormFieldWidth,
  CmsFormLayoutConfig,
  CustomFieldType,
} from '../../types/cms';

interface FormSchemaEditorProps {
  formConfig: CmsFormConfig;
  onChange: (next: CmsFormConfig) => void;
  /** Optional default fields so admin can reset built-in forms to factory defaults if desired */
  defaultFields?: CmsFormField[];
  titleBadge?: string;
}

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: 'text', label: 'Text Input' },
  { value: 'email', label: 'Email' },
  { value: 'tel', label: 'Phone / Tel' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date Picker' },
  { value: 'select', label: 'Dropdown Select' },
  { value: 'radio', label: 'Radio Options' },
  { value: 'textarea', label: 'Multi-line Textarea' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'section_heading', label: 'Section Heading Divider' },
];

const DYNAMIC_SOURCES: { value: CmsFormDynamicSource; label: string }[] = [
  { value: 'none', label: 'Static Custom Options' },
  { value: 'vehicles', label: 'Live Kia Vehicles List' },
  { value: 'showrooms', label: 'Live Kia Showrooms / Dealers' },
  { value: 'service_centers', label: 'Live Service Centers' },
  { value: 'nepal_provinces', label: 'Nepal Provinces' },
  { value: 'nepal_districts', label: 'Nepal Districts (Auto by Province)' },
  { value: 'service_types', label: 'Kia Service Types' },
  { value: 'time_slots', label: 'Appointment Time Slots' },
  { value: 'car_brands', label: 'Nepal Market Car Brands' },
  { value: 'car_models', label: 'Car Models (Auto by Brand)' },
  { value: 'years', label: 'Model Years (A.D.)' },
];

const MAPPED_ROLES: { value: CmsFormFieldRole; label: string }[] = [
  { value: 'none', label: 'Custom / Extra Field' },
  { value: 'fullName', label: 'Customer Full Name' },
  { value: 'email', label: 'Customer Email' },
  { value: 'phone', label: 'Customer Phone' },
  { value: 'vehicleName', label: 'Kia Vehicle Model' },
  { value: 'showroomName', label: 'Showroom / Service Center' },
  { value: 'preferredDate', label: 'Preferred Date' },
  { value: 'registrationNumber', label: 'Registration Number' },
  { value: 'serviceType', label: 'Service Type' },
  { value: 'message', label: 'Primary Message / Notes' },
  { value: 'province', label: 'Province' },
  { value: 'district', label: 'District' },
  { value: 'brand', label: 'Valuation: Brand' },
  { value: 'carModel', label: 'Valuation: Model' },
  { value: 'modelYear', label: 'Valuation: Model Year' },
  { value: 'mileage', label: 'Mileage (KM)' },
  { value: 'condition', label: 'Valuation: Condition' },
  { value: 'owners', label: 'Valuation: No. of Owners' },
];

export const FormSchemaEditor: React.FC<FormSchemaEditorProps> = ({
  formConfig,
  onChange,
  defaultFields,
  titleBadge,
}) => {
  const [subTab, setSubTab] = useState<'fields' | 'layout' | 'routing'>('fields');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const layout: CmsFormLayoutConfig = {
    ...DEFAULT_FORM_LAYOUT,
    ...(formConfig.layout || {}),
  };

  const fields: CmsFormField[] = Array.isArray(formConfig.fields) ? formConfig.fields : [];

  const patchForm = (patch: Partial<CmsFormConfig>) => {
    onChange({ ...formConfig, ...patch });
  };

  const patchLayout = (patch: Partial<CmsFormLayoutConfig>) => {
    onChange({
      ...formConfig,
      layout: { ...layout, ...patch },
    });
  };

  const updateFields = (nextFields: CmsFormField[]) => {
    onChange({
      ...formConfig,
      fields: nextFields,
      extraFields: [],
    });
  };

  const addField = (type: CustomFieldType) => {
    const id = `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const defaultsByType: Record<CustomFieldType, Partial<CmsFormField>> = {
      text: { label: 'New Text Field', placeholder: 'Enter text...', width: 'half' },
      email: { label: 'Email Address', placeholder: 'name@example.com', width: 'half', mappedRole: 'email' },
      tel: { label: 'Phone Number', placeholder: '98XXXXXXXX', width: 'half', mappedRole: 'phone' },
      number: { label: 'Number Field', placeholder: '0', width: 'half' },
      date: { label: 'Select Date', width: 'half' },
      select: {
        label: 'Dropdown Field',
        placeholder: 'Select option',
        width: 'half',
        dynamicSource: 'none',
        options: ['Option 1', 'Option 2', 'Option 3'],
      },
      radio: {
        label: 'Choose One',
        width: 'full',
        dynamicSource: 'none',
        options: ['Yes', 'No'],
      },
      textarea: { label: 'Additional Comments', placeholder: 'Write here...', width: 'full' },
      checkbox: { label: 'I confirm the details above', width: 'full' },
      section_heading: { label: 'NEW SECTION HEADING', width: 'full' },
    };

    const nextField: CmsFormField = {
      id,
      label: defaultsByType[type].label || 'New Field',
      placeholder: defaultsByType[type].placeholder || '',
      type,
      required: type !== 'section_heading' && type !== 'checkbox',
      width: defaultsByType[type].width || 'full',
      dynamicSource: defaultsByType[type].dynamicSource || 'none',
      options: defaultsByType[type].options || [],
      mappedRole: defaultsByType[type].mappedRole || 'none',
    };

    updateFields([...fields, nextField]);
  };

  const updateFieldAt = (index: number, patch: Partial<CmsFormField>) => {
    const next = [...fields];
    next[index] = { ...next[index], ...patch };
    updateFields(next);
  };

  const moveField = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[index], next[target]] = [next[target], next[index]];
    updateFields(next);
  };

  const duplicateField = (index: number) => {
    const orig = fields[index];
    const copy: CmsFormField = {
      ...orig,
      id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: `${orig.label} (Copy)`,
      options: orig.options ? [...orig.options] : [],
    };
    const next = [...fields];
    next.splice(index + 1, 0, copy);
    updateFields(next);
  };

  const deleteField = (index: number) => {
    updateFields(fields.filter((_, i) => i !== index));
  };

  return (
    <div className="border border-slate-200 bg-white">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F7F8FA] px-4 py-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#BB162B]" />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#05141F]">
              {titleBadge || 'Full Form Builder — Layout, Fields & Email Routing'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Add, edit, resize, reorder, or delete any field and customize the live form layout.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 border border-slate-200 bg-white p-0.5">
          {(
            [
              { id: 'fields', label: `Fields (${fields.length})`, icon: LayoutGrid },
              { id: 'layout', label: 'Form Layout', icon: Columns },
              { id: 'routing', label: 'Copy & Email Routing', icon: Mail },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold transition ${
                subTab === t.id
                  ? 'bg-[#05141F] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#05141F]'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: FULL FIELD MANAGER (ADD / EDIT / DELETE / REORDER / WIDTH) */}
      {/* ================================================================= */}
      {subTab === 'fields' && (
        <div className="p-4 space-y-4">
          {/* Quick-Add Field Toolbar */}
          <div className="border border-slate-200 bg-[#F9FAFB] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                + Add New Field to Form
              </span>
              {defaultFields && defaultFields.length > 0 && (
                <div>
                  {showResetConfirm ? (
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-amber-800 font-semibold">Restore default fields?</span>
                      <button
                        type="button"
                        onClick={() => {
                          updateFields(structuredClone(defaultFields));
                          setShowResetConfirm(false);
                        }}
                        className="bg-[#BB162B] px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Yes, Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowResetConfirm(false)}
                        className="border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-[#05141F]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset to Default Fields
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FIELD_TYPES.map((ft) => (
                <button
                  key={ft.value}
                  type="button"
                  onClick={() => addField(ft.value)}
                  className="inline-flex items-center gap-1 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#05141F] transition hover:border-[#05141F] hover:bg-[#05141F] hover:text-white"
                >
                  <Plus className="h-3 w-3" />
                  <span>{ft.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Structural Grid Preview */}
          {fields.length > 0 && (
            <div className="border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <Eye className="h-3 w-3" />
                  Live Form Layout Preview ({layout.style.replace('_', ' ')})
                </span>
                <span className="text-[10px] text-slate-400">
                  {fields.filter((f) => f.type !== 'section_heading').length} input fields
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {fields.map((f) => {
                  const isSingle = layout.style === 'single_column';
                  const span =
                    isSingle || f.type === 'section_heading' || f.width === 'full' || !f.width
                      ? 'col-span-6'
                      : f.width === 'half'
                        ? 'col-span-3'
                        : 'col-span-2';
                  return (
                    <div
                      key={f.id}
                      className={`${span} truncate px-2 py-1 text-[10px] font-medium ${
                        f.type === 'section_heading'
                          ? 'border-b border-[#05141F] bg-transparent pt-2 font-bold uppercase text-[#05141F]'
                          : 'border border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {f.label}
                      {f.required && f.type !== 'section_heading' && (
                        <span className="ml-0.5 text-[#BB162B]">*</span>
                      )}
                      {f.type !== 'section_heading' && (
                        <span className="ml-1 text-[9px] text-slate-400">[{f.type}]</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Field Editor Cards */}
          {fields.length === 0 ? (
            <div className="border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">
              All fields deleted. Click any field button above to add fields to this form.
            </div>
          ) : (
            <div className="space-y-2.5">
              {fields.map((fld, idx) => {
                const isHeading = fld.type === 'section_heading';
                const supportsOptions = fld.type === 'select' || fld.type === 'radio';
                const isStaticOptions = supportsOptions && (!fld.dynamicSource || fld.dynamicSource === 'none');

                return (
                  <div
                    key={fld.id}
                    className={`border p-3 space-y-2.5 ${
                      isHeading
                        ? 'border-[#05141F]/40 bg-[#05141F]/[0.03]'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    {/* Card Header Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#05141F] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-[#05141F]">{fld.label || 'Untitled Field'}</span>
                        <span className="bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {fld.type.replace('_', ' ')}
                        </span>
                        {!isHeading && (
                          <span className="bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                            {fld.width === 'half' ? '1/2 Width' : fld.width === 'third' ? '1/3 Width' : 'Full Width'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveField(idx, -1)}
                          className="p-1 text-slate-500 hover:bg-slate-100 hover:text-[#05141F] disabled:opacity-30"
                          title="Move Up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === fields.length - 1}
                          onClick={() => moveField(idx, 1)}
                          className="p-1 text-slate-500 hover:bg-slate-100 hover:text-[#05141F] disabled:opacity-30"
                          title="Move Down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateField(idx)}
                          className="p-1 text-slate-500 hover:bg-slate-100 hover:text-[#05141F]"
                          title="Duplicate Field"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteField(idx)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-[#BB162B] hover:bg-red-50"
                          title="Delete Field"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    {/* Row 1: Label, Type, Width, Required */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                          {isHeading ? 'Section Heading Text' : 'Field Label'}
                        </label>
                        <input
                          type="text"
                          value={fld.label}
                          onChange={(e) => updateFieldAt(idx, { label: e.target.value })}
                          className="h-8 w-full border border-slate-300 px-2.5 text-xs"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                          Field Type
                        </label>
                        <select
                          value={fld.type}
                          onChange={(e) =>
                            updateFieldAt(idx, { type: e.target.value as CustomFieldType })
                          }
                          className="h-8 w-full border border-slate-300 bg-white px-2 text-xs"
                        >
                          {FIELD_TYPES.map((ft) => (
                            <option key={ft.value} value={ft.value}>
                              {ft.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {!isHeading && (
                        <>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                              Column Width
                            </label>
                            <select
                              value={fld.width || 'full'}
                              onChange={(e) =>
                                updateFieldAt(idx, {
                                  width: e.target.value as CmsFormFieldWidth,
                                })
                              }
                              className="h-8 w-full border border-slate-300 bg-white px-2 text-xs"
                            >
                              <option value="full">Full Width (100%)</option>
                              <option value="half">Half Width (50%)</option>
                              <option value="third">One-Third (33%)</option>
                            </select>
                          </div>

                          <div className="sm:col-span-2 flex items-end pb-1">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#05141F]">
                              <input
                                type="checkbox"
                                checked={!!fld.required}
                                onChange={(e) =>
                                  updateFieldAt(idx, { required: e.target.checked })
                                }
                                className="accent-[#05141F]"
                              />
                              <span>Required</span>
                            </label>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Row 2: Placeholder, Help Text, Lead Mapping, Options/Data Source */}
                    {!isHeading && (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                            Placeholder Text
                          </label>
                          <input
                            type="text"
                            value={fld.placeholder || ''}
                            onChange={(e) => updateFieldAt(idx, { placeholder: e.target.value })}
                            placeholder="Optional input hint"
                            className="h-8 w-full border border-slate-300 px-2.5 text-xs"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                            Help Text (Optional)
                          </label>
                          <input
                            type="text"
                            value={fld.helpText || ''}
                            onChange={(e) => updateFieldAt(idx, { helpText: e.target.value })}
                            placeholder="Short note below input"
                            className="h-8 w-full border border-slate-300 px-2.5 text-xs"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                            Lead / Booking Role
                          </label>
                          <select
                            value={fld.mappedRole || 'none'}
                            onChange={(e) =>
                              updateFieldAt(idx, {
                                mappedRole: e.target.value as CmsFormFieldRole,
                              })
                            }
                            className="h-8 w-full border border-slate-300 bg-white px-2 text-xs"
                          >
                            {MAPPED_ROLES.map((mr) => (
                              <option key={mr.value} value={mr.value}>
                                {mr.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {supportsOptions && (
                          <>
                            <div className="sm:col-span-5">
                              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                                Option Source
                              </label>
                              <select
                                value={fld.dynamicSource || 'none'}
                                onChange={(e) =>
                                  updateFieldAt(idx, {
                                    dynamicSource: e.target.value as CmsFormDynamicSource,
                                  })
                                }
                                className="h-8 w-full border border-slate-300 bg-white px-2 text-xs"
                              >
                                {DYNAMIC_SOURCES.map((ds) => (
                                  <option key={ds.value} value={ds.value}>
                                    {ds.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {isStaticOptions && (
                              <div className="sm:col-span-7">
                                <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                                  Custom Choices (comma separated)
                                </label>
                                <input
                                  type="text"
                                  value={(fld.options || []).join(', ')}
                                  onChange={(e) =>
                                    updateFieldAt(idx, {
                                      options: e.target.value
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                  placeholder="Option A, Option B, Option C"
                                  className="h-8 w-full border border-slate-300 px-2.5 text-xs"
                                />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: FORM LAYOUT DESIGNER                                       */}
      {/* ================================================================= */}
      {subTab === 'layout' && (
        <div className="p-4 space-y-5">
          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Form Layout Style
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  {
                    id: 'two_column',
                    title: 'Multi-Column Grid',
                    desc: 'Uses each field’s Full / Half / Third width settings.',
                  },
                  {
                    id: 'single_column',
                    title: 'Single Column Stack',
                    desc: 'Clean vertical stack with every field full-width.',
                  },
                  {
                    id: 'compact_boxed',
                    title: 'Boxed Card Form',
                    desc: 'Framed light-gray card container with multi-column grid.',
                  },
                  {
                    id: 'split_card',
                    title: 'Split Info + Form',
                    desc: 'Dark Kia Nepal info panel on left, multi-column form on right.',
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchLayout({ style: opt.id })}
                  className={`border p-3.5 text-left transition ${
                    layout.style === opt.id
                      ? 'border-[#05141F] bg-[#05141F] text-white'
                      : 'border-slate-200 bg-white text-[#05141F] hover:border-slate-400'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.title}</p>
                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      layout.style === opt.id ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Form Container Width
              </label>
              <select
                value={layout.maxWidth}
                onChange={(e) =>
                  patchLayout({
                    maxWidth: e.target.value as CmsFormLayoutConfig['maxWidth'],
                  })
                }
                className="h-9 w-full border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="narrow">Narrow (640px)</option>
                <option value="standard">Standard (820px)</option>
                <option value="wide">Wide (1060px)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Submit Button Alignment
              </label>
              <select
                value={layout.submitAlign}
                onChange={(e) =>
                  patchLayout({
                    submitAlign: e.target.value as CmsFormLayoutConfig['submitAlign'],
                  })
                }
                className="h-9 w-full border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="left">Left Aligned</option>
                <option value="center">Centered</option>
                <option value="full">Full Width Button</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Submit Button Style
              </label>
              <select
                value={layout.submitVariant}
                onChange={(e) =>
                  patchLayout({
                    submitVariant: e.target.value as CmsFormLayoutConfig['submitVariant'],
                  })
                }
                className="h-9 w-full border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="dark">Kia Midnight Dark</option>
                <option value="red">Kia Crimson Red</option>
                <option value="outline">Outlined Dark</option>
              </select>
            </div>
          </div>

          {layout.style === 'split_card' && (
            <div className="grid grid-cols-1 gap-3 border border-slate-200 bg-[#F9FAFB] p-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                  Left Info Panel Heading
                </label>
                <input
                  type="text"
                  value={layout.sidePanelTitle || ''}
                  onChange={(e) => patchLayout({ sidePanelTitle: e.target.value })}
                  className="h-9 w-full border border-slate-300 bg-white px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                  Left Info Panel Description
                </label>
                <textarea
                  rows={2}
                  value={layout.sidePanelBody || ''}
                  onChange={(e) => patchLayout({ sidePanelBody: e.target.value })}
                  className="w-full border border-slate-300 bg-white p-2 text-xs"
                />
              </div>
            </div>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#05141F]">
            <input
              type="checkbox"
              checked={layout.showPrivacyBox !== false}
              onChange={(e) => patchLayout({ showPrivacyBox: e.target.checked })}
              className="accent-[#05141F]"
            />
            <span>Show Privacy Policy Consent Box before Submit Button</span>
          </label>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: FORM COPY, SUCCESS MESSAGE & EMAIL ROUTING                 */}
      {/* ================================================================= */}
      {subTab === 'routing' && (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Form Heading
              </label>
              <input
                type="text"
                value={formConfig.title}
                onChange={(e) => patchForm({ title: e.target.value })}
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Form Subtitle
              </label>
              <input
                type="text"
                value={formConfig.subtitle}
                onChange={(e) => patchForm({ subtitle: e.target.value })}
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Recipient Email (To)
              </label>
              <input
                type="email"
                value={formConfig.recipientEmail}
                onChange={(e) => patchForm({ recipientEmail: e.target.value })}
                placeholder="sales@kia.com.np"
                className="h-9 w-full border border-slate-300 px-2.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                CC Email (Optional)
              </label>
              <input
                type="text"
                value={formConfig.ccEmail || ''}
                onChange={(e) => patchForm({ ccEmail: e.target.value })}
                placeholder="manager@kia.com.np"
                className="h-9 w-full border border-slate-300 px-2.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Submit Button Label
              </label>
              <input
                type="text"
                value={formConfig.submitButtonLabel}
                onChange={(e) => patchForm({ submitButtonLabel: e.target.value })}
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Email Subject Template
              </label>
              <input
                type="text"
                value={formConfig.emailSubjectTemplate || ''}
                onChange={(e) => patchForm({ emailSubjectTemplate: e.target.value })}
                placeholder="[Kia Nepal] New Submission — {{fullName}}"
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Success Heading
              </label>
              <input
                type="text"
                value={formConfig.successHeading}
                onChange={(e) => patchForm({ successHeading: e.target.value })}
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Success Message
              </label>
              <input
                type="text"
                value={formConfig.successMessage}
                onChange={(e) => patchForm({ successMessage: e.target.value })}
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Privacy Notice Copy
              </label>
              <textarea
                rows={2}
                value={formConfig.privacyNotice}
                onChange={(e) => patchForm({ privacyNotice: e.target.value })}
                className="w-full border border-slate-300 p-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Privacy Checkbox Label
              </label>
              <input
                type="text"
                value={formConfig.privacyCheckboxLabel}
                onChange={(e) => patchForm({ privacyCheckboxLabel: e.target.value })}
                className="h-9 w-full border border-slate-300 px-2.5 text-xs"
              />
              <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#05141F]">
                <input
                  type="checkbox"
                  checked={!!formConfig.sendAutoReply}
                  onChange={(e) => patchForm({ sendAutoReply: e.target.checked })}
                  className="accent-[#05141F]"
                />
                <span>Send automatic confirmation email to customer</span>
              </label>
            </div>
          </div>

          {formConfig.sendAutoReply && (
            <div className="grid grid-cols-1 gap-3 border border-slate-200 bg-[#F9FAFB] p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                  Auto-Reply Subject
                </label>
                <input
                  type="text"
                  value={formConfig.autoReplySubject || ''}
                  onChange={(e) => patchForm({ autoReplySubject: e.target.value })}
                  className="h-8 w-full border border-slate-300 bg-white px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                  Auto-Reply Body
                </label>
                <textarea
                  rows={2}
                  value={formConfig.autoReplyMessage || ''}
                  onChange={(e) => patchForm({ autoReplyMessage: e.target.value })}
                  className="w-full border border-slate-300 bg-white p-2 text-xs"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
