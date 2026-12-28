import React, { useMemo, useState } from 'react';
import { CmsSiteContent, formatNpr, Vehicle } from '../../types/cms';
import { VehicleImage } from '../KiaLogo';

interface EmiCalculatorPageProps {
  vehicles: Vehicle[];
  siteContent: CmsSiteContent;
  onNavigate: (hashPath: string) => void;
}

export const EmiCalculatorPage: React.FC<EmiCalculatorPageProps> = ({
  vehicles,
  siteContent,
  onNavigate,
}) => {
  const { pages } = siteContent;
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [downPayment, setDownPayment] = useState<number>(0);
  const [interestRate, setInterestRate] = useState<number>(12);
  const [tenureMonths, setTenureMonths] = useState<number>(60);
  const [calculated, setCalculated] = useState<boolean>(false);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.slug === selectedSlug) || null,
    [vehicles, selectedSlug],
  );

  const selectedVariant = selectedVehicle?.variants[selectedVariantIdx] || null;
  const exShowroomPrice = selectedVariant?.priceNpr ?? 0;

  const handleModelChange = (slug: string) => {
    setSelectedSlug(slug);
    setSelectedVariantIdx(0);
    const v = vehicles.find((item) => item.slug === slug);
    if (v && v.variants[0]) {
      const defaultDp = Math.round(v.variants[0].priceNpr * 0.2);
      setDownPayment(defaultDp);
      setCalculated(true);
    } else {
      setDownPayment(0);
      setCalculated(false);
    }
  };

  const handleVariantChange = (idx: number) => {
    setSelectedVariantIdx(idx);
    if (selectedVehicle?.variants[idx]) {
      setDownPayment(Math.round(selectedVehicle.variants[idx].priceNpr * 0.2));
      setCalculated(true);
    }
  };

  const clampedDownPayment = Math.max(0, Math.min(exShowroomPrice, downPayment));
  const loanAmount = Math.max(0, exShowroomPrice - clampedDownPayment);

  const emiResult = useMemo(() => {
    if (loanAmount <= 0 || tenureMonths <= 0) {
      return { monthlyEmi: 0, totalInterest: 0, totalPayable: 0 };
    }
    const monthlyRate = interestRate / 12 / 100;
    if (monthlyRate === 0) {
      const monthlyEmi = loanAmount / tenureMonths;
      return { monthlyEmi, totalInterest: 0, totalPayable: loanAmount };
    }
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    const monthlyEmi = (loanAmount * monthlyRate * factor) / (factor - 1);
    const totalPayable = monthlyEmi * tenureMonths;
    const totalInterest = totalPayable - loanAmount;
    return { monthlyEmi, totalInterest, totalPayable };
  }, [loanAmount, interestRate, tenureMonths]);

  const handleReset = () => {
    setSelectedSlug('');
    setSelectedVariantIdx(0);
    setDownPayment(0);
    setInterestRate(12);
    setTenureMonths(60);
    setCalculated(false);
  };

  const tenureYearsText =
    tenureMonths % 12 === 0
      ? `${tenureMonths / 12} ${tenureMonths / 12 === 1 ? 'year' : 'years'}`
      : `${(tenureMonths / 12).toFixed(1)} years`;

  return (
    <div className="grid min-h-[calc(100svh-4rem)] grid-cols-1 lg:grid-cols-12">
      {/* Left Panel (#F7F7F7): Exact match to Screenshot 20 */}
      <div className="flex flex-col items-center justify-between bg-[#F7F7F7] px-5 py-8 sm:px-8 sm:py-12 lg:col-span-5 lg:px-14">
        <div className="w-full max-w-sm text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
            {pages.emiTitle}
          </h1>
        </div>

        {/* Center Preview Area */}
        <div className="my-6 flex w-full max-w-sm flex-col items-center justify-center text-center sm:my-10">
          {selectedVehicle ? (
            <div className="w-full space-y-5">
              <div className="aspect-[16/10] w-full overflow-hidden bg-white shadow-sm">
                <VehicleImage
                  src={selectedVehicle.imageUrl}
                  alt={selectedVehicle.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-base font-bold text-[#05141F]">
                  {selectedVehicle.name} · {selectedVariant?.name}
                </p>
                {calculated && loanAmount > 0 && (
                  <div className="mt-4 border border-slate-200 bg-white p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Estimated Monthly EMI
                    </p>
                    <p className="mt-1 text-3xl font-bold text-[#05141F]">
                      {formatNpr(emiResult.monthlyEmi)}
                      <span className="text-xs font-normal text-slate-500"> / mo</span>
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-left text-xs">
                      <div>
                        <span className="text-slate-500">Total Interest</span>
                        <p className="font-semibold text-[#05141F]">
                          {formatNpr(emiResult.totalInterest)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Total Payable</span>
                        <p className="font-semibold text-[#05141F]">
                          {formatNpr(emiResult.totalPayable)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="py-16 text-sm text-slate-400">
              {pages.emiPreviewPlaceholder || 'Select a model to preview'}
            </p>
          )}
        </div>

        {/* Stacked Model & Variant Selectors (exact match to Screenshot 20) */}
        <div className="w-full max-w-sm space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Model</label>
            <select
              value={selectedSlug}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#05141F] focus:border-[#05141F] focus:outline-none"
            >
              <option value="">Select Model</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Variant</label>
            <select
              value={selectedVehicle ? selectedVariantIdx : ''}
              disabled={!selectedVehicle}
              onChange={(e) => handleVariantChange(Number(e.target.value))}
              className="w-full border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#05141F] disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#05141F] focus:outline-none"
            >
              {!selectedVehicle ? (
                <option value="">Select Variant</option>
              ) : (
                selectedVehicle.variants.map((variant, idx) => (
                  <option key={variant.name} value={idx}>
                    {variant.name} — {formatNpr(variant.priceNpr)}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Right Panel (White): Loan Parameters (exact match to Screenshot 20) */}
      <div className="flex flex-col justify-center bg-white px-5 py-8 sm:px-8 sm:py-12 lg:col-span-7 lg:px-16">
        <div className="w-full max-w-lg">
          <h2 className="text-lg font-bold text-[#05141F]">{pages.emiParametersTitle}</h2>
          <p className="mt-1 text-xs text-slate-500">{pages.emiParametersSubtitle}</p>

          <div className="mt-7 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Ex-Showroom Price (NPR)
              </label>
              <input
                type="text"
                readOnly
                value={exShowroomPrice > 0 ? exShowroomPrice.toLocaleString('en-IN') : '0'}
                className="w-full border border-slate-300 bg-[#F7F7F7] px-3.5 py-2.5 text-sm text-slate-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Down Payment (NPR)
              </label>
              <input
                type="number"
                min={0}
                max={exShowroomPrice}
                step={50000}
                value={downPayment}
                disabled={!selectedVehicle}
                onChange={(e) => setDownPayment(Math.max(0, Number(e.target.value) || 0))}
                className="w-full border border-slate-300 bg-[#F7F7F7] px-3.5 py-2.5 text-sm text-[#05141F] disabled:text-slate-400 focus:border-[#05141F] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Loan Amount (NPR)
              </label>
              <input
                type="text"
                readOnly
                value={loanAmount > 0 ? loanAmount.toLocaleString('en-IN') : '0'}
                className="w-full border border-slate-300 bg-[#F7F7F7] px-3.5 py-2.5 text-sm text-slate-600 focus:outline-none"
              />
            </div>

            <div className="pt-2">
              <label className="mb-2 block text-xs font-medium text-slate-600">
                Interest Rate (% per annum)
              </label>
              <input
                type="range"
                min={6}
                max={18}
                step={0.25}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full accent-[#05141F]"
              />
              <p className="mt-1.5 text-center text-sm font-medium text-[#05141F]">
                {interestRate}%
              </p>
            </div>

            <div className="pt-1">
              <label className="mb-2 block text-xs font-medium text-slate-600">
                Loan Tenure (months)
              </label>
              <input
                type="range"
                min={12}
                max={84}
                step={6}
                value={tenureMonths}
                onChange={(e) => setTenureMonths(Number(e.target.value))}
                className="w-full accent-[#05141F]"
              />
              <p className="mt-1.5 text-center text-sm font-medium text-[#05141F]">
                {tenureMonths} months ({tenureYearsText})
              </p>
            </div>

            {/* Action Buttons Row matching Screenshot 20 */}
            <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => setCalculated(true)}
                className={`w-full px-7 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white transition sm:w-auto ${
                  selectedVehicle
                    ? 'bg-[#05141F] hover:bg-[#13293D]'
                    : 'bg-slate-500 hover:bg-slate-600'
                }`}
              >
                {pages.emiCalculateLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const baseLink = pages.emiBookOnlineLink || '/sale-enquiry';
                  if (baseLink.startsWith('http://') || baseLink.startsWith('https://')) {
                    window.location.href = baseLink;
                    return;
                  }
                  onNavigate(
                    selectedVehicle && !baseLink.includes('?')
                      ? `${baseLink}?vehicle=${selectedVehicle.slug}`
                      : baseLink,
                  );
                }}
                className="w-full border border-[#05141F] bg-white px-7 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#05141F] transition hover:bg-[#05141F] hover:text-white sm:w-auto"
              >
                {pages.emiBookOnlineLabel}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#05141F] hover:underline sm:w-auto sm:py-3"
              >
                {pages.emiResetLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
