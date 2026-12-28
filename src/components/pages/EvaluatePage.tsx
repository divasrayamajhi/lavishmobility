import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  calculateNepalCarValuation,
  ValuationEstimate,
  VEHICLE_CONDITIONS,
  VEHICLE_OWNER_OPTIONS,
} from '../../data/nepalValuationData';
import { createCustomerBooking } from '../../lib/cmsService';
import { CmsSiteContent, formatNpr, Showroom, Vehicle } from '../../types/cms';
import {
  DynamicCmsForm,
  DynamicFormSubmissionPayload,
  getFormMaxWidthClass,
} from './DynamicCmsForm';

interface EvaluatePageProps {
  siteContent: CmsSiteContent;
  vehicles?: Vehicle[];
  showrooms?: Showroom[];
  onNavigate: (path: string) => void;
}

export const EvaluatePage: React.FC<EvaluatePageProps> = ({
  siteContent,
  vehicles = [],
  showrooms = [],
  onNavigate,
}) => {
  const { pages, forms } = siteContent;
  const formCfg = forms.evaluate;
  const widthClass = getFormMaxWidthClass(formCfg.layout);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    id: string;
    valuation: ValuationEstimate;
    brand: string;
    model: string;
    year: number;
    mileageKm: number;
    condition: string;
    owners: string;
  } | null>(null);

  const handleEvaluateSubmit = async (payload: DynamicFormSubmissionPayload) => {
    setError(null);
    const { byRole, valuesByLabel } = payload;

    const brand = byRole.brand || valuesByLabel['Brand'] || 'Kia';
    const model = byRole.carModel || byRole.vehicleName || valuesByLabel['Model'] || 'Vehicle';
    const numericYear =
      Number(byRole.modelYear || valuesByLabel['Model Year (A.D.)']) ||
      new Date().getFullYear() - 3;
    const numericMileage = Math.max(
      0,
      Number(byRole.mileage || valuesByLabel['Total Mileage (KM)']) || 25000,
    );
    const condition =
      byRole.condition || valuesByLabel['Condition'] || VEHICLE_CONDITIONS[1].label;
    const owners =
      byRole.owners || valuesByLabel['No. of Owners'] || VEHICLE_OWNER_OPTIONS[0].label;

    const valuation = calculateNepalCarValuation({
      brand,
      model,
      year: numericYear,
      mileageKm: numericMileage,
      conditionLabel: condition,
      ownersLabel: owners,
    });

    setSubmitting(true);
    try {
      const id = await createCustomerBooking({
        type: 'valuation',
        formKey: 'evaluate',
        formTitle: formCfg.title || pages.evaluateTitle || 'Vehicle Assessment',
        fullName: byRole.fullName || 'Website Visitor',
        phone: byRole.phone || '0000000000',
        email: byRole.email || 'no-email@kia.com.np',
        vehicleName: `${brand} ${model}`.trim(),
        variantName: `${numericYear} • ${numericMileage.toLocaleString('en-IN')} km`,
        showroomName: 'Kia Nepal Valuation & Exchange Desk',
        preferredDate: '',
        serviceType: 'Vehicle Evaluation',
        registrationNumber: byRole.registrationNumber || '',
        message: `Estimated Market Value: ${formatNpr(valuation.lowNpr)} – ${formatNpr(valuation.highNpr)} (Mid: ${formatNpr(valuation.midNpr)}) | Exchange Bonus: ${formatNpr(valuation.exchangeBonusNpr)} | Condition: ${condition} | Owners: ${owners}`,
        extraFields: {
          ...valuesByLabel,
          'Estimated Market Range (NPR)': `${formatNpr(valuation.lowNpr)} – ${formatNpr(valuation.highNpr)}`,
          'Estimated Fair Value (NPR)': formatNpr(valuation.midNpr),
          'Kia Exchange Bonus (NPR)': formatNpr(valuation.exchangeBonusNpr),
        },
      });
      setResult({
        id,
        valuation,
        brand,
        model,
        year: numericYear,
        mileageKm: numericMileage,
        condition,
        owners,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate vehicle assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <div className={`mx-auto ${widthClass} px-4 py-8 sm:px-6 sm:py-14`}>
        {/* Official Nepal Market Data Header */}
        <div className="border-b border-slate-200 pb-6">
          <div className="inline-flex items-center gap-2 bg-[#F7F7F7] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#05141F]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#05141F]" />
            <span>
              {formCfg.sectionLabels?.badge || pages.evaluateBadge || 'Official Nepal Market Data'}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
            {formCfg.title || pages.evaluateTitle || 'Vehicle Assessment'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {formCfg.subtitle ||
              pages.evaluateSubtitle ||
              'Updated with 2024/25 market rates in NPR.'}
          </p>
        </div>

        {result ? (
          <div className="mt-8 space-y-6">
            {/* Instant Valuation Result Card */}
            <div className="border border-[#05141F] bg-[#05141F] p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300">
                  {formCfg.sectionLabels?.badge ||
                    pages.evaluateBadge ||
                    'Official Nepal Market Data'}
                </p>
                <span className="font-mono text-[11px] text-slate-400">Ref: {result.id}</span>
              </div>

              <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                {result.brand} {result.model} ({result.year})
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {result.mileageKm.toLocaleString('en-IN')} km · {result.condition} · {result.owners}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
                <div className="bg-white/5 p-4 sm:col-span-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300">
                    {pages.evaluateResultTitle || 'Estimated Resale Market Range (NPR)'}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {formatNpr(result.valuation.lowNpr)} – {formatNpr(result.valuation.highNpr)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">
                    Fair Market Midpoint:{' '}
                    <strong className="text-white">{formatNpr(result.valuation.midNpr)}</strong>
                  </p>
                </div>
                <div className="bg-white/10 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
                    Kia Exchange Bonus
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-white">
                    + {formatNpr(result.valuation.exchangeBonusNpr)}
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-300">
                    On upgrading to a new Kia Nepal vehicle
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 bg-[#F7F7F7] p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <h3 className="text-base font-bold text-[#05141F]">
                    {formCfg.successHeading || 'Estimated Nepal Market Valuation'}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {formCfg.successMessage ||
                      'Your assessment has been calculated using 2024/25 Nepal market data and routed to our Kia Nepal valuation desk.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => onNavigate(pages.evaluateExchangeCtaLink || '/sale-enquiry')}
                  className="inline-flex items-center justify-center gap-2 bg-[#05141F] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-[#13293D]"
                >
                  <span>{pages.evaluateExchangeCtaLabel || 'Upgrade & Request Exchange Quote'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setError(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 border border-[#05141F] bg-white px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#05141F] hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Evaluate Another Car</span>
                </button>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-400">
              {pages.evaluateDisclaimer ||
                '* Valuation estimates are based on 2024/25 Nepal secondary vehicle market benchmarks in NPR and are subject to physical inspection and valid Bluebook verification at an authorized Kia Nepal dealership.'}
            </p>
          </div>
        ) : (
          <div className="mt-8">
            <DynamicCmsForm
              formConfig={formCfg}
              bookingType="valuation"
              formKey="evaluate"
              vehicles={vehicles}
              showrooms={showrooms}
              onNavigate={onNavigate}
              onCustomSubmit={handleEvaluateSubmit}
              externalSubmitting={submitting}
              externalError={error}
            />
          </div>
        )}
      </div>
    </div>
  );
};
