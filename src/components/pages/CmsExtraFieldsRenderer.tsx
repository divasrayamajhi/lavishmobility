import React from 'react';
import { CmsFormField } from '../../types/cms';

interface CmsExtraFieldsRendererProps {
  fields: CmsFormField[];
  values: Record<string, string>;
  onChange: (label: string, value: string) => void;
}

export const CmsExtraFieldsRenderer: React.FC<CmsExtraFieldsRendererProps> = ({
  fields,
  values,
  onChange,
}) => {
  if (!fields || fields.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const val = values[field.label] ?? '';
        const isFullWidth = field.type === 'textarea' || field.type === 'checkbox';

        if (field.type === 'checkbox') {
          return (
            <label
              key={field.id}
              className="sm:col-span-2 flex cursor-pointer items-center gap-2.5 text-sm text-[#05141F]"
            >
              <input
                type="checkbox"
                required={field.required}
                checked={val === 'Yes'}
                onChange={(e) => onChange(field.label, e.target.checked ? 'Yes' : '')}
                className="h-4 w-4 accent-[#05141F]"
              />
              <span>
                {field.label}
                {field.required && <span className="ml-0.5 text-[#BB162B]">*</span>}
              </span>
            </label>
          );
        }

        return (
          <div key={field.id} className={isFullWidth ? 'sm:col-span-2' : ''}>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F]">
              {field.label}
              {field.required && <span className="ml-0.5 text-[#BB162B]">*</span>}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                rows={3}
                required={field.required}
                value={val}
                onChange={(e) => onChange(field.label, e.target.value)}
                placeholder={field.placeholder || ''}
                className="w-full border border-slate-300 px-4 py-2.5 text-sm text-[#05141F] placeholder:text-slate-400 focus:border-[#05141F] focus:outline-none"
              />
            ) : field.type === 'select' ? (
              <select
                required={field.required}
                value={val}
                onChange={(e) => onChange(field.label, e.target.value)}
                className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] focus:border-[#05141F] focus:outline-none"
              >
                <option value="">{field.placeholder || `Select ${field.label}`}</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type}
                required={field.required}
                value={val}
                onChange={(e) => onChange(field.label, e.target.value)}
                placeholder={field.placeholder || ''}
                className="w-full border border-slate-300 px-4 py-2.5 text-sm text-[#05141F] placeholder:text-slate-400 focus:border-[#05141F] focus:outline-none"
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
