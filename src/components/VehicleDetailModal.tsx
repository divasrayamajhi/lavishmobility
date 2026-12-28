import React, { useState } from 'react';
import {
  X,
  Check,
  Download,
  Calculator,
  Calendar,
  Scale,
  ShieldCheck,
  Gauge,
  BatteryCharging,
  Users,
  Mountain,
  Zap,
} from 'lucide-react';
import { formatNpr, formatNprCompact, Vehicle } from '../types/cms';
import { VehicleImage } from './KiaLogo';

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  distributorName: string;
  hotline: string;
  isCompared: boolean;
  onClose: () => void;
  onBookTestDrive: (vehicleName: string, variantName: string) => void;
  onCalculateEmi: (vehicleSlug: string) => void;
  onToggleCompare: (vehicleId: string) => void;
}

export function VehicleDetailModal({
  vehicle,
  distributorName,
  hotline,
  isCompared,
  onClose,
  onBookTestDrive,
  onCalculateEmi,
  onToggleCompare,
}: VehicleDetailModalProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  if (!vehicle) return null;

  const activeColor = vehicle.colors[selectedColorIdx] || vehicle.colors[0];
  const activeVariant = vehicle.variants[selectedVariantIdx] || vehicle.variants[0];

  const handleDownloadBrochure = () => {
    const content = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${vehicle.name} — Official Kia Nepal Specification Sheet</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #05141F; margin: 40px; max-width: 820px; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  .sub { color: #37434D; font-size: 14px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0 28px; }
  th, td { border-bottom: 1px solid #E2E8F0; text-align: left; padding: 10px 8px; font-size: 13px; }
  th { color: #37434D; font-weight: 600; background: #F5F6F8; }
  h2 { font-size: 16px; margin-top: 24px; border-bottom: 2px solid #05141F; padding-bottom: 6px; }
  ul { padding-left: 18px; line-height: 1.7; font-size: 13px; }
  .footer { margin-top: 32px; font-size: 12px; color: #64748B; border-top: 1px solid #CBD5E1; padding-top: 12px; }
</style>
</head>
<body>
  <h1>${vehicle.name}</h1>
  <div class="sub">${vehicle.tagline} · ${vehicle.category} · ${vehicle.fuelType} · Starting ${formatNpr(vehicle.startingPriceNpr)}</div>
  <p style="font-size:14px;line-height:1.6;">${vehicle.description}</p>
  <h2>Nepal Variants &amp; Ex-Showroom Pricing</h2>
  <table>
    <thead><tr><th>Variant</th><th>Powertrain</th><th>Transmission</th><th>Price (NPR)</th></tr></thead>
    <tbody>
      ${vehicle.variants
        .map(
          (v) =>
            `<tr><td>${v.name}</td><td>${v.powertrain}</td><td>${v.transmission}</td><td><strong>${formatNpr(v.priceNpr)}</strong></td></tr>`,
        )
        .join('')}
    </tbody>
  </table>
  <h2>Technical Specifications</h2>
  <table>
    <tbody>
      <tr><th>Powertrain</th><td>${vehicle.specs.powertrain}</td></tr>
      <tr><th>Peak Output</th><td>${vehicle.specs.power}</td></tr>
      <tr><th>Range / Efficiency</th><td>${vehicle.specs.rangeOrMileage}</td></tr>
      <tr><th>Ground Clearance</th><td>${vehicle.specs.groundClearance}</td></tr>
      <tr><th>Seating Configuration</th><td>${vehicle.specs.seating}</td></tr>
      <tr><th>Safety Package</th><td>${vehicle.specs.safety}</td></tr>
    </tbody>
  </table>
  <h2>Key Highlights</h2>
  <ul>${vehicle.highlights.map((h) => `<li>${h}</li>`).join('')}</ul>
  <div class="footer">${distributorName} · Official Distributor for Kia in Nepal · Hotline: ${hotline}</div>
</body>
</html>`;

    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${vehicle.slug}-kia-nepal-brochure.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05141F]/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${vehicle.name} details`}
    >
      <div className="bg-white w-full max-w-5xl max-h-[92vh] overflow-y-auto border border-slate-200 relative">
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{vehicle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.fuelType}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#05141F] font-medium">
                From {formatNprCompact(vehicle.startingPriceNpr)}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#05141F] truncate">{vehicle.name}</h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleCompare(vehicle.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                isCompared
                  ? 'bg-[#05141F] text-white border-[#05141F]'
                  : 'bg-white text-[#05141F] border-slate-300 hover:border-[#05141F]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              {isCompared ? 'In Compare' : 'Compare'}
            </button>
            <button
              type="button"
              onClick={handleDownloadBrochure}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#05141F] border border-slate-300 hover:border-[#05141F] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Spec Sheet
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close vehicle details"
              className="p-2 text-slate-600 hover:text-[#05141F] hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hero Visual + Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200">
          <div className="lg:col-span-7 bg-[#05141F] relative aspect-[4/3] lg:aspect-auto lg:min-h-[360px]">
            <VehicleImage
              src={vehicle.imageUrl}
              alt={vehicle.name}
              fallbackTitle={vehicle.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 to-transparent flex items-end justify-between px-6 pb-4">
              <div className="text-white">
                <p className="text-xs text-white/75">Selected Finish</p>
                <p className="text-sm font-medium">{activeColor?.name}</p>
              </div>
              <div className="flex items-center gap-2">
                {vehicle.colors.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    title={c.name}
                    aria-label={`Select exterior color ${c.name}`}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      selectedColorIdx === idx
                        ? 'border-white scale-110'
                        : 'border-white/40 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-base font-semibold text-[#05141F] mb-2">{vehicle.tagline}</p>
              <p className="text-sm text-[#37434D] leading-relaxed">{vehicle.description}</p>

              <div className="mt-6 pt-6 border-t border-slate-200">
                <p className="text-xs text-slate-500 mb-1">Selected Variant Ex-Showroom (Nepal)</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#05141F]">
                  {formatNpr(activeVariant?.priceNpr ?? vehicle.startingPriceNpr)}
                </p>
                <p className="text-xs text-[#37434D] mt-1">
                  {activeVariant?.name} · {activeVariant?.transmission}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onBookTestDrive(vehicle.name, activeVariant?.name || '')}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#BB162B] hover:bg-[#9B1022] text-white text-sm font-semibold py-3 px-5 transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                Book a Test Drive
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCalculateEmi(vehicle.slug);
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-[#05141F] border border-[#05141F] text-sm font-semibold py-3 px-5 transition-colors whitespace-nowrap"
              >
                <Calculator className="w-4 h-4" />
                Calculate Nepal EMI
              </button>
            </div>
          </div>
        </div>

        {/* Specifications Grid */}
        <div className="p-6 sm:p-8 space-y-10">
          <div>
            <h3 className="text-lg font-bold text-[#05141F] mb-4">Technical Specifications</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-slate-200">
              {[
                { label: 'Powertrain', value: vehicle.specs.powertrain, icon: Zap },
                { label: 'Peak Output', value: vehicle.specs.power, icon: Gauge },
                { label: 'Range / Fuel Economy', value: vehicle.specs.rangeOrMileage, icon: BatteryCharging },
                { label: 'Ground Clearance', value: vehicle.specs.groundClearance, icon: Mountain },
                { label: 'Seating Capacity', value: vehicle.specs.seating, icon: Users },
                { label: 'Safety & Assistance', value: vehicle.specs.safety, icon: ShieldCheck },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="p-4 border-r border-b border-slate-200 bg-white"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <spec.icon className="w-3.5 h-3.5 text-[#37434D]" />
                    <span>{spec.label}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#05141F]">{spec.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Nepal Variants & Price Matrix */}
          <div>
            <h3 className="text-lg font-bold text-[#05141F] mb-4">
              Official Nepal Variants &amp; Ex-Showroom Pricing
            </h3>
            <div className="overflow-x-auto border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F6F8] border-b border-slate-200 text-xs font-semibold text-[#37434D]">
                    <th className="py-3 px-4">Variant</th>
                    <th className="py-3 px-4">Powertrain</th>
                    <th className="py-3 px-4">Transmission</th>
                    <th className="py-3 px-4 text-right">Ex-Showroom Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {vehicle.variants.map((variant, idx) => {
                    const selected = idx === selectedVariantIdx;
                    return (
                      <tr
                        key={variant.name}
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`cursor-pointer transition-colors ${
                          selected ? 'bg-[#05141F]/[0.04]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-semibold text-[#05141F]">
                          {variant.name}
                        </td>
                        <td className="py-3.5 px-4 text-[#37434D]">{variant.powertrain}</td>
                        <td className="py-3.5 px-4 text-[#37434D]">{variant.transmission}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#05141F]">
                          {formatNpr(variant.priceNpr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Highlights */}
          <div>
            <h3 className="text-lg font-bold text-[#05141F] mb-4">Key Highlights</h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {vehicle.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 p-3.5 bg-[#F5F6F8] text-sm text-[#05141F]"
                >
                  <Check className="w-4 h-4 text-[#BB162B] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
