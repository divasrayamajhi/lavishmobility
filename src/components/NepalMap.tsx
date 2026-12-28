import React, { useMemo, useState } from 'react';
import { Minus, Phone, Plus, X } from 'lucide-react';
import { Showroom } from '../types/cms';

interface NepalMapProps {
  locations: Showroom[];
  selectedId?: string | null;
  onSelect?: (loc: Showroom) => void;
  onBookService?: (loc: Showroom) => void;
}

// Accurate equirectangular projection for Nepal (lng 80.05..88.25, lat 26.32..30.45)
const MIN_LNG = 79.6;
const MAX_LNG = 88.7;
const MIN_LAT = 25.9;
const MAX_LAT = 30.8;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 800;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * 460;
  return { x, y };
}

export const NepalMap: React.FC<NepalMapProps> = ({
  locations,
  selectedId,
  onSelect,
  onBookService,
}) => {
  const [zoom, setZoom] = useState(1);
  const [activeLocId, setActiveLocId] = useState<string | null>(selectedId || null);

  const activeLocation = useMemo(
    () => locations.find((l) => l.id === (selectedId ?? activeLocId)) || null,
    [locations, selectedId, activeLocId],
  );

  // Authentic simplified Nepal border polygon & internal province hints
  const nepalBorderPath =
    'M 42 128 L 76 92 L 122 96 L 165 112 L 210 134 L 265 148 L 315 162 L 368 184 L 420 206 L 478 214 L 535 232 L 598 242 L 664 256 L 732 274 L 762 308 L 756 368 L 742 402 L 680 398 L 620 392 L 552 384 L 486 366 L 424 352 L 362 332 L 304 318 L 246 296 L 182 262 L 116 232 L 68 205 L 40 166 Z';

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setZoom((z) => {
        const next = e.deltaY < 0 ? z + 0.2 : z - 0.2;
        return Math.max(1, Math.min(2.4, Number(next.toFixed(2))));
      });
    }
  };

  return (
    <div className="flex flex-col">
      <div
        onWheel={handleWheel}
        className="relative h-[300px] w-full overflow-hidden border border-slate-200 bg-[#F3EFE6] select-none sm:h-[400px] lg:h-[440px]"
      >
        {/* Top-left Leaflet-style Zoom Controls */}
        <div className="absolute left-3 top-3 z-20 flex flex-col border border-slate-300 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))))}
            className="flex h-8 w-8 items-center justify-center border-b border-slate-200 text-[#05141F] hover:bg-slate-100"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            className="flex h-8 w-8 items-center justify-center text-[#05141F] hover:bg-slate-100"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive SVG Map Canvas */}
        <div
          className="h-full w-full transition-transform duration-300 ease-out"
          style={{ transform: `scale(${zoom})`, transformOrigin: '54% 62%' }}
        >
          <svg
            viewBox="0 0 800 460"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Interactive Kia Nepal Dealer and Service Center Map"
          >
            {/* Surrounding regional relief */}
            <rect x="0" y="0" width="800" height="460" fill="#F2EFE8" />
            {/* Subtle Himalayan terrain wash in north */}
            <path
              d="M 0 0 L 800 0 L 800 245 L 620 225 L 430 185 L 240 120 L 0 85 Z"
              fill="#EAE6DC"
            />
            {/* Subtle highway & river lines */}
            <path
              d="M 62 198 Q 220 280 390 326 T 740 388"
              fill="none"
              stroke="#E6C596"
              strokeWidth="2"
              opacity="0.7"
            />
            <path
              d="M 160 140 Q 320 230 510 288 T 700 356"
              fill="none"
              stroke="#B5D3E7"
              strokeWidth="1.4"
              opacity="0.75"
            />
            <path
              d="M 380 220 Q 435 280 475 352"
              fill="none"
              stroke="#B5D3E7"
              strokeWidth="1.4"
              opacity="0.75"
            />
            <path
              d="M 590 250 Q 640 315 660 395"
              fill="none"
              stroke="#B5D3E7"
              strokeWidth="1.4"
              opacity="0.75"
            />

            {/* Nepal Country Polygon */}
            <path
              d={nepalBorderPath}
              fill="#E4EFE0"
              stroke="#5A665E"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* Internal Province Boundaries (dashed) */}
            <g stroke="#8B968E" strokeWidth="0.9" strokeDasharray="3 3" fill="none">
              <path d="M 150 110 L 130 235" />
              <path d="M 278 152 L 245 294" />
              <path d="M 392 194 L 352 328" />
              <path d="M 488 216 L 465 360" />
              <path d="M 622 246 L 605 390" />
              <path d="M 472 340 L 635 364" />
            </g>

            {/* Province Labels matching screenshots 24 & 42 */}
            <g
              fill="#5D646B"
              fontSize="8.5"
              fontWeight="600"
              letterSpacing="1.1"
              fontFamily="system-ui, sans-serif"
            >
              <text x="72" y="182">SUDURPASHCHIM</text>
              <text x="86" y="193">PROVINCE</text>
              <text x="192" y="198">KARNALI</text>
              <text x="190" y="209">PROVINCE</text>
              <text x="275" y="294">LUMBINI</text>
              <text x="272" y="305">PROVINCE</text>
              <text x="366" y="250" fill="#1F2937" fontSize="11" fontWeight="700" letterSpacing="0.4">
                Nepal
              </text>
              <text x="488" y="312" fill="#334155" fontSize="9.5" fontWeight="600" letterSpacing="0.2">
                Kathmandu
              </text>
              <text x="530" y="370">MADHESH</text>
              <text x="528" y="381">PROVINCE</text>
              <text x="652" y="334">KOSHI</text>
              <text x="646" y="345">PROVINCE</text>
            </g>

            {/* Red Kia Teardrop Pin Markers */}
            {locations.map((loc) => {
              const { x, y } = project(loc.lat || 27.7172, loc.lng || 85.324);
              const isSelected = activeLocation?.id === loc.id;
              return (
                <g
                  key={loc.id}
                  transform={`translate(${x}, ${y})`}
                  onClick={() => {
                    setActiveLocId(loc.id);
                    onSelect?.(loc);
                  }}
                  className="cursor-pointer"
                >
                  <g transform={isSelected ? 'scale(1.18)' : 'scale(1)'}>
                    {/* Drop shadow */}
                    <ellipse cx="0" cy="1" rx="8" ry="3" fill="rgba(5,20,31,0.22)" />
                    {/* Red teardrop marker */}
                    <path
                      d="M 0 0 C -8 -10 -13 -16 -13 -23 C -13 -30 -7 -36 0 -36 C 7 -36 13 -30 13 -23 C 13 -16 8 -10 0 0 Z"
                      fill={isSelected ? '#05141F' : '#C81E2B'}
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                    />
                    {/* Crisp KIA mini wordmark inside pin */}
                    <text
                      x="0"
                      y="-20"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="7"
                      fontWeight="800"
                      letterSpacing="0.8"
                      fontFamily="system-ui, sans-serif"
                    >
                      KIA
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Active Pin Popup Card */}
        {activeLocation && (
          <div className="absolute bottom-9 left-3 right-3 z-20 max-w-xs border border-slate-200 bg-white p-4 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  {activeLocation.city}
                </p>
                <h4 className="mt-0.5 text-sm font-bold text-[#05141F]">{activeLocation.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveLocId(null)}
                className="p-0.5 text-slate-400 hover:text-[#05141F]"
                aria-label="Close popup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Phone className="h-3.5 w-3.5 text-slate-500" />
              {activeLocation.phone}
            </p>
            {activeLocation.contactPerson && (
              <p className="mt-1 text-xs text-slate-500">{activeLocation.contactPerson}</p>
            )}
            {onBookService && (
              <button
                type="button"
                onClick={() => onBookService(activeLocation)}
                className="mt-3 w-full border border-[#05141F] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#05141F] hover:bg-[#05141F] hover:text-white transition-colors"
              >
                Book a Service
              </button>
            )}
          </div>
        )}

        {/* Attribution bar matching screenshot */}
        <div className="absolute bottom-0 right-0 z-10 bg-white/85 px-2 py-0.5 text-[10px] text-slate-500">
          Kia Nepal Network · {locations.length} locations plotted
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Tap a pin to view details. Use + / − buttons (or Ctrl + scroll on desktop) to zoom.
      </p>
    </div>
  );
};
