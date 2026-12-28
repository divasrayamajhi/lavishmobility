import React, { useState } from 'react';
import { ExternalLink, Link2, MapPin } from 'lucide-react';

interface GoogleLocationMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  pinTitle: string;
  pinAddress?: string;
  directionsUrl?: string;
  heightClass?: string;
  interactivePicker?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
}

const DEFAULT_LAT = 27.7172;
const DEFAULT_LNG = 85.324;

function extractLatLngFromGoogleMapsUrl(rawUrl: string): { lat: number; lng: number } | null {
  const input = rawUrl.trim();
  if (!input) return null;

  // Pattern 1: /@27.7172,85.3240,15z
  const atMatch = input.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  // Pattern 2: !3d27.7172!4d85.3240
  const bangMatch = input.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  // Pattern 3: ?q=27.7172,85.3240 or query=27.7172,85.3240 or raw "27.7172, 85.3240"
  const queryMatch = input.match(/(?:[?&](?:q|query|ll)=|^)\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i);
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  return null;
}

export const GoogleLocationMap: React.FC<GoogleLocationMapProps> = ({
  lat,
  lng,
  zoom = 15,
  pinTitle,
  pinAddress = '',
  directionsUrl,
  heightClass = 'h-[380px] sm:h-[440px]',
  interactivePicker = false,
  onPickLocation,
}) => {
  const [pasteUrl, setPasteUrl] = useState('');
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);

  const safeLat = Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : DEFAULT_LAT;
  const safeLng = Number.isFinite(lng) && lng >= -180 && lng <= 180 ? lng : DEFAULT_LNG;
  const safeZoom = Math.max(4, Math.min(20, Math.round(Number(zoom) || 15)));

  const embedSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${safeLat},${safeLng}`,
  )}&z=${safeZoom}&output=embed`;

  const googleMapsLink =
    directionsUrl && /^https?:\/\//i.test(directionsUrl.trim())
      ? directionsUrl.trim()
      : `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;

  const handleExtractCoords = () => {
    const parsed = extractLatLngFromGoogleMapsUrl(pasteUrl);
    if (!parsed) {
      setParseFeedback('Could not find coordinates in that link. Paste a Google Maps link containing @lat,lng or type lat, lng directly.');
      return;
    }
    onPickLocation?.(parsed.lat, parsed.lng);
    setParseFeedback(`Pinned updated to ${parsed.lat}, ${parsed.lng}`);
    setPasteUrl('');
  };

  return (
    <div className="w-full space-y-2.5">
      {interactivePicker && onPickLocation && (
        <div className="border border-slate-200 bg-[#F5F6F8] p-3 space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#05141F]">
            <Link2 className="h-3.5 w-3.5 text-[#BB162B]" />
            Quick Pin from Google Maps Link or Coordinates (No API Key Required)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={pasteUrl}
              onChange={(e) => {
                setPasteUrl(e.target.value);
                if (parseFeedback) setParseFeedback(null);
              }}
              placeholder="Paste Google Maps URL (e.g. https://maps.google.com/...@27.7172,85.3240,17z) or 27.7172, 85.3240"
              className="h-9 flex-1 border border-slate-300 bg-white px-2.5 text-xs text-[#05141F] focus:border-[#05141F] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleExtractCoords}
              className="h-9 bg-[#05141F] px-3.5 text-xs font-semibold text-white hover:bg-[#13293D] whitespace-nowrap"
            >
              Apply Pin
            </button>
          </div>
          {parseFeedback && (
            <p className="text-[11px] font-medium text-slate-600">{parseFeedback}</p>
          )}
        </div>
      )}

      <div className="overflow-hidden border border-slate-200 bg-white">
        <div className={`relative w-full ${heightClass} bg-slate-100`}>
          <iframe
            title={pinTitle || 'Pinned Location Map'}
            src={embedSrc}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-200 bg-[#F8F9FA] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-[#05141F] text-white">
              <MapPin className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#05141F]">
                {pinTitle || 'Showroom Location'}
              </p>
              {pinAddress && (
                <p className="text-[11px] text-slate-600 line-clamp-2">{pinAddress}</p>
              )}
              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                {safeLat.toFixed(5)}, {safeLng.toFixed(5)}
              </p>
            </div>
          </div>

          <a
            href={googleMapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 bg-[#05141F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BB162B]"
          >
            Open Directions
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
