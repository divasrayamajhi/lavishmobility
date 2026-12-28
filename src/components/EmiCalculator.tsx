import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, ArrowRight } from 'lucide-react';
import { formatNpr, formatNprCompact, Vehicle } from '../types/cms';

interface EmiCalculatorProps {
  vehicles: Vehicle[];
  initialVehicleSlug?: string;
  onRequestFinance: (vehicleName: string, variantName: string, note: string) => void;
}

export function EmiCalculator({
  vehicles,
  initialVehicleSlug,
  onRequestFinance,
}: EmiCalculatorProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(30);
  const [interestRate, setInterestRate] = useState<number>(9.5);
  const [tenureYears, setTenureYears] = useState<number>(7);

  useEffect(() => {
    if (vehicles.length === 0) return;
    if (initialVehicleSlug) {
      const matched = vehicles.find((v) => v.slug === initialVehicleSlug);
      if (matched) {
        setSelectedVehicleId(matched.id);
        setSelectedVariantIdx(0);
        setDownPaymentPercent(matched.fuelType === 'Electric' ? 20 : 40);
        setInterestRate(matched.fuelType === 'Electric' ? 8.49 : 9.75);
        return;
      }
    }
    if (!selectedVehicleId || !vehicles.some((v) => v.id === selectedVehicleId)) {
      const first = vehicles[0];
      setSelectedVehicleId(first.id);
      setSelectedVariantIdx(0);
      setDownPaymentPercent(first.fuelType === 'Electric' ? 20 : 40);
      setInterestRate(first.fuelType === 'Electric' ? 8.49 : 9.75);
    }
  }, [vehicles, initialVehicleSlug, selectedVehicleId]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0],
    [vehicles, selectedVehicleId],
  );

  const activeVariant = activeVehicle?.variants[selectedVariantIdx] || activeVehicle?.variants[0];
  const vehiclePrice = activeVariant?.priceNpr ?? activeVehicle?.startingPriceNpr ?? 0;

  const calculation = useMemo(() => {
    const downPayment = Math.round((vehiclePrice * downPaymentPercent) / 100);
    const loanAmount = Math.max(0, vehiclePrice - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    let emi = 0;
    if (loanAmount > 0 && monthlyRate > 0 && months > 0) {
      const factor = Math.pow(1 + monthlyRate, months);
      emi = Math.round((loanAmount * monthlyRate * factor) / (factor - 1));
    } else if (loanAmount > 0 && months > 0) {
      emi = Math.round(loanAmount / months);
    }

    const totalPayable = emi * months;
    const totalInterest = Math.max(0, totalPayable - loanAmount);
    const principalPct = totalPayable > 0 ? Math.round((loanAmount / totalPayable) * 100) : 100;

    return {
      downPayment,
      loanAmount,
      emi,
      totalPayable,
      totalInterest,
      principalPct,
      months,
    };
  }, [vehiclePrice, downPaymentPercent, interestRate, tenureYears]);

  if (!activeVehicle) return null;

  return (
    <section id="emi-calculator" className="py-20 bg-[#F5F6F8] border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#BB162B] tracking-wide mb-2">
              Nepal Auto Financing Estimator
            </p>
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#05141F] text-balance">
              Calculate your monthly Kia EMI
            </h2>
          </div>
          <p className="text-sm text-[#37434D] max-w-md">
            Indicative monthly installment aligned with Nepal Rastra Bank (NRB) EV and ICE auto-loan guidelines.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Controls Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="emi-model-select"
                  className="block text-xs font-medium text-[#37434D] mb-2"
                >
                  Select Kia Model
                </label>
                <select
                  id="emi-model-select"
                  value={activeVehicle.id}
                  onChange={(e) => {
                    const next = vehicles.find((v) => v.id === e.target.value);
                    setSelectedVehicleId(e.target.value);
                    setSelectedVariantIdx(0);
                    if (next) {
                      setDownPaymentPercent(next.fuelType === 'Electric' ? 20 : 40);
                      setInterestRate(next.fuelType === 'Electric' ? 8.49 : 9.75);
                    }
                  }}
                  className="w-full h-11 px-3.5 text-sm font-medium text-[#05141F] bg-white border border-slate-300 focus:border-[#05141F] focus:outline-none"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.fuelType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="emi-variant-select"
                  className="block text-xs font-medium text-[#37434D] mb-2"
                >
                  Select Variant
                </label>
                <select
                  id="emi-variant-select"
                  value={selectedVariantIdx}
                  onChange={(e) => setSelectedVariantIdx(Number(e.target.value))}
                  className="w-full h-11 px-3.5 text-sm font-medium text-[#05141F] bg-white border border-slate-300 focus:border-[#05141F] focus:outline-none"
                >
                  {activeVehicle.variants.map((variant, idx) => (
                    <option key={variant.name} value={idx}>
                      {variant.name} — {formatNprCompact(variant.priceNpr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-6 pt-2">
              {/* Down Payment Slider */}
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-[#05141F]">Down Payment ({downPaymentPercent}%)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#05141F]">
                    {formatNpr(calculation.downPayment)}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={80}
                  step={5}
                  value={downPaymentPercent}
                  onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                  className="w-full accent-[#05141F] cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1 font-mono tabular-nums">
                  <span>20% (EV Standard)</span>
                  <span>50%</span>
                  <span>80%</span>
                </div>
              </div>

              {/* Interest Rate Slider */}
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-[#05141F]">Annual Interest Rate</span>
                  <span className="font-mono tabular-nums font-semibold text-[#05141F]">
                    {interestRate.toFixed(2)}% p.a.
                  </span>
                </div>
                <input
                  type="range"
                  min={7}
                  max={15}
                  step={0.25}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="w-full accent-[#05141F] cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1 font-mono tabular-nums">
                  <span>7.0%</span>
                  <span>11.0%</span>
                  <span>15.0%</span>
                </div>
              </div>

              {/* Loan Tenure */}
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-[#05141F]">Loan Tenure</span>
                  <span className="font-mono tabular-nums font-semibold text-[#05141F]">
                    {tenureYears} Years ({calculation.months} Months)
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full accent-[#05141F] cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1 font-mono tabular-nums">
                  <span>1 Year</span>
                  <span>4 Years</span>
                  <span>8 Years</span>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Panel */}
          <div className="lg:col-span-5 bg-[#05141F] text-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 pb-4 border-b border-white/10">
                <span>Estimated Monthly EMI</span>
                <Calculator className="w-4 h-4 text-slate-400" />
              </div>

              <div className="py-6">
                <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-white">
                  {formatNpr(calculation.emi)}
                  <span className="text-sm font-sans font-normal text-slate-400 ml-2">/ month</span>
                </p>
                <p className="text-xs text-slate-300 mt-2">
                  {activeVehicle.name} · {activeVariant?.name}
                </p>
              </div>

              {/* Composition Bar */}
              <div className="mb-6">
                <div className="h-2 w-full bg-white/15 overflow-hidden flex">
                  <div
                    className="h-full bg-white transition-all duration-200"
                    style={{ width: `${calculation.principalPct}%` }}
                  />
                  <div
                    className="h-full bg-[#BB162B] transition-all duration-200"
                    style={{ width: `${100 - calculation.principalPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300 mt-2">
                  <span>Principal ({calculation.principalPct}%)</span>
                  <span>Interest ({100 - calculation.principalPct}%)</span>
                </div>
              </div>

              <dl className="space-y-3 text-sm border-t border-white/10 pt-5">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-300">Ex-Showroom Price</dt>
                  <dd className="font-mono tabular-nums font-medium">{formatNpr(vehiclePrice)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-300">Down Payment ({downPaymentPercent}%)</dt>
                  <dd className="font-mono tabular-nums font-medium">{formatNpr(calculation.downPayment)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-300">Loan Principal</dt>
                  <dd className="font-mono tabular-nums font-medium">{formatNpr(calculation.loanAmount)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-300">Total Interest Payable</dt>
                  <dd className="font-mono tabular-nums font-medium">{formatNpr(calculation.totalInterest)}</dd>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10 font-semibold">
                  <dt className="text-white">Total Loan Repayment</dt>
                  <dd className="font-mono tabular-nums text-white">{formatNpr(calculation.totalPayable)}</dd>
                </div>
              </dl>
            </div>

            <div className="pt-8">
              <button
                type="button"
                onClick={() =>
                  onRequestFinance(
                    activeVehicle.name,
                    activeVariant?.name || '',
                    `EMI Inquiry: ${downPaymentPercent}% down payment, ${interestRate}% p.a., ${tenureYears} yrs (Est. ${formatNpr(calculation.emi)}/mo)`,
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 bg-[#BB162B] hover:bg-[#9B1022] text-white text-sm font-semibold py-3.5 px-6 transition-colors whitespace-nowrap"
              >
                Request Official Finance Quote
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                Final interest rates and loan-to-value ratios depend on partner bank assessment and prevailing NRB directives.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
