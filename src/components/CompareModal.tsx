import React from 'react';
import { X, Trash2, Calendar } from 'lucide-react';
import { formatNpr, Vehicle } from '../types/cms';
import { VehicleImage } from './KiaLogo';

interface CompareModalProps {
  vehicles: Vehicle[];
  onClose: () => void;
  onRemove: (vehicleId: string) => void;
  onBookTestDrive: (vehicleName: string) => void;
}

export function CompareModal({
  vehicles,
  onClose,
  onRemove,
  onBookTestDrive,
}: CompareModalProps) {
  if (vehicles.length === 0) return null;

  const rows: { label: string; render: (v: Vehicle) => string }[] = [
    { label: 'Starting Price (Nepal)', render: (v) => formatNpr(v.startingPriceNpr) },
    { label: 'Category', render: (v) => v.category },
    { label: 'Fuel Type', render: (v) => v.fuelType },
    { label: 'Powertrain', render: (v) => v.specs.powertrain },
    { label: 'Peak Output', render: (v) => v.specs.power },
    { label: 'Range / Fuel Economy', render: (v) => v.specs.rangeOrMileage },
    { label: 'Ground Clearance', render: (v) => v.specs.groundClearance },
    { label: 'Seating Capacity', render: (v) => v.specs.seating },
    { label: 'Safety Package', render: (v) => v.specs.safety },
    { label: 'Available Trims', render: (v) => `${v.variants.length} Variants` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05141F]/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Kia models"
    >
      <div className="bg-white w-full max-w-6xl max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#05141F]">Compare Kia Nepal Models</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side specification and Nepal ex-showroom pricing comparison
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="p-2 text-slate-600 hover:text-[#05141F] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="w-48 p-5 align-bottom text-xs font-semibold text-[#37434D] bg-[#F5F6F8]">
                  Specification
                </th>
                {vehicles.map((v) => (
                  <th key={v.id} className="p-5 align-top border-l border-slate-200">
                    <div className="aspect-[4/3] w-full mb-3 bg-[#05141F] overflow-hidden">
                      <VehicleImage src={v.imageUrl} alt={v.name} fallbackTitle={v.name} />
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-[#05141F]">{v.name}</p>
                        <p className="text-xs font-mono tabular-nums text-[#BB162B] font-semibold mt-0.5">
                          {formatNpr(v.startingPriceNpr)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(v.id)}
                        title="Remove from comparison"
                        className="p-1.5 text-slate-400 hover:text-[#BB162B] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="p-4 font-medium text-[#37434D] bg-[#F5F6F8] text-xs">
                    {row.label}
                  </td>
                  {vehicles.map((v) => (
                    <td
                      key={v.id}
                      className={`p-4 border-l border-slate-200 text-[#05141F] ${
                        row.label.includes('Price') ? 'font-mono tabular-nums font-semibold' : ''
                      }`}
                    >
                      {row.render(v)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="p-4 bg-[#F5F6F8]" />
                {vehicles.map((v) => (
                  <td key={v.id} className="p-4 border-l border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onBookTestDrive(v.name);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#05141F] hover:bg-[#1a2b38] text-white text-xs font-semibold py-2.5 px-4 transition-colors whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Book Test Drive
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
