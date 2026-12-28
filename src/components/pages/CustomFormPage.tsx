import React, { useMemo } from 'react';
import { CmsSiteContent, Showroom, Vehicle } from '../../types/cms';
import { DynamicCmsForm, getFormMaxWidthClass } from './DynamicCmsForm';

interface CustomFormPageProps {
  slug: string;
  siteContent: CmsSiteContent;
  vehicles?: Vehicle[];
  showrooms?: Showroom[];
  onNavigate: (path: string) => void;
}

export const CustomFormPage: React.FC<CustomFormPageProps> = ({
  slug,
  siteContent,
  vehicles = [],
  showrooms = [],
  onNavigate,
}) => {
  const formDef = useMemo(
    () => siteContent.customForms.find((f) => f.slug === slug && f.isActive) || null,
    [siteContent.customForms, slug],
  );

  if (!formDef) {
    return (
      <div className="bg-white">
        <div className="mx-auto max-w-[740px] px-4 py-20 text-center sm:px-6">
          <h1 className="text-2xl font-bold text-[#05141F]">Form Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This form is either unavailable or has been moved.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-6 bg-[#05141F] px-7 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const widthClass = getFormMaxWidthClass(formDef.layout);

  return (
    <div className="bg-white">
      <div className={`mx-auto ${widthClass} px-4 py-8 sm:px-6 sm:py-16`}>
        <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {formDef.title}
        </h1>
        {formDef.subtitle && <p className="mt-2 text-sm text-slate-500">{formDef.subtitle}</p>}

        <div className="mt-10">
          <DynamicCmsForm
            key={formDef.slug}
            formConfig={formDef}
            bookingType="custom_form"
            formKey={formDef.slug}
            vehicles={vehicles}
            showrooms={showrooms}
            defaultServiceType={formDef.title}
            defaultVehicleFallback={formDef.title}
            defaultShowroomFallback="Kia Nepal"
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </div>
  );
};
