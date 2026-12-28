import React, { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';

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
  const [infoOpen, setInfoOpen] = useState(true);
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

  const safeLat = Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : DEFAULT_LAT;
  const safeLng = Number.isFinite(lng) && lng >= -180 && lng <= 180 ? lng : DEFAULT_LNG;
  const safeZoom = Math.max(4, Math.min(20, Math.round(Number(zoom) || 15)));
  const position = { lat: safeLat, lng: safeLng };

  const googleMapsLink =
    directionsUrl && /^https?:\/\//i.test(directionsUrl.trim())
      ? directionsUrl.trim()
      : `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;

  if (!apiKey) {
    return (
      <div
        className={`w-full ${heightClass} border border-slate-200 bg-[#F5F6F8] flex flex-col items-center justify-center p-6 text-center`}
      >
        <div className="w-12 h-12 bg-[#05141F] text-white flex items-center justify-center mb-3">
          <MapPin className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-[#05141F]">{pinTitle || 'Kia Nepal Location'}</h3>
        {pinAddress && <p className="mt-1 text-xs text-slate-600 max-w-sm">{pinAddress}</p>}
        <p className="mt-2 font-mono text-[11px] text-slate-500">
          {safeLat.toFixed(5)}, {safeLng.toFixed(5)}
        </p>
        <a
          href={googleMapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 bg-[#05141F] hover:bg-[#BB162B] text-white px-4 py-2 text-xs font-semibold transition-colors"
        >
          Open in Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div className={`relative w-full ${heightClass} overflow-hidden border border-slate-200 bg-slate-100`}>
        <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="NP">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={position}
            center={position}
            defaultZoom={safeZoom}
            zoom={safeZoom}
            gestureHandling="cooperative"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            onClick={(ev) => {
              if (!interactivePicker || !onPickLocation) return;
              const latLng = ev.detail?.latLng;
              if (latLng && Number.isFinite(latLng.lat) && Number.isFinite(latLng.lng)) {
                onPickLocation(
                  Number(latLng.lat.toFixed(6)),
                  Number(latLng.lng.toFixed(6)),
                );
              }
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <AdvancedMarker
              position={position}
              title={pinTitle || 'Kia Nepal'}
              draggable={interactivePicker}
              onClick={() => setInfoOpen((prev) => !prev)}
              onDragEnd={(ev) => {
                if (!interactivePicker || !onPickLocation) return;
                const pos = ev.latLng;
                if (pos) {
                  const nextLat = typeof pos.lat === 'function' ? pos.lat() : Number(pos.lat);
                  const nextLng = typeof pos.lng === 'function' ? pos.lng() : Number(pos.lng);
                  if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
                    onPickLocation(Number(nextLat.toFixed(6)), Number(nextLng.toFixed(6)));
                  }
                }
              }}
            >
              <Pin background="#BB162B" glyphColor="#FFFFFF" borderColor="#05141F" />
            </AdvancedMarker>

            {!interactivePicker && infoOpen && (
              <InfoWindow position={position} onCloseClick={() => setInfoOpen(false)}>
                <div className="max-w-[230px] p-1 text-[#05141F]">
                  <p className="text-xs font-bold leading-snug">{pinTitle || 'Kia Nepal'}</p>
                  {pinAddress && (
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">{pinAddress}</p>
                  )}
                  <a
                    href={googleMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#BB162B] hover:underline"
                  >
                    Directions <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </APIProvider>
      </div>

      {interactivePicker && (
        <p className="text-[11px] text-slate-500">
          Tip: Click anywhere on the map or drag the red pin to update the exact pinned location coordinates.
        </p>
      )}
    </div>
  );
};
