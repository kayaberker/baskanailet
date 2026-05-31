import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default icon URLs broken by Vite's asset hashing
try {
  delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
} catch {
  // ignore if not configurable
}
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const CITY_CENTERS: Record<string, [number, number]> = {
  Adana: [37.0, 35.3213],
  Mersin: [36.8, 34.6341],
  Osmaniye: [37.0742, 36.2468],
};

export default function MapPage() {
  const { user } = useAuth();
  const [cityId, setCityId] = useState(user?.cityId ?? '');

  const { data: cities } = useQuery({ queryKey: ['cities'], queryFn: api.getCities });
  const { data: reports } = useQuery({
    queryKey: ['map-reports', cityId],
    queryFn: () => api.getMapReports(user!.token, cityId),
    enabled: !!user && !!cityId,
  });

  const selectedCity = cities?.data.find((c) => c.id === cityId);
  const center: [number, number] = selectedCity
    ? (CITY_CENTERS[selectedCity.name] ?? [37.0, 35.3])
    : [37.0, 35.3];

  return (
    <div className="h-screen flex flex-col pb-16">
      {/* City filter chips */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto flex-shrink-0">
        {(cities?.data ?? []).map((c) => (
          <button key={c.id} onClick={() => setCityId(c.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold flex-shrink-0 transition-colors ${cityId === c.id ? 'bg-brand text-white' : 'bg-dark-card text-[#aaa] border border-dark-border'}`}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="flex-1">
        <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          {(reports?.data ?? []).map((r) => (
            <Marker key={r.id} position={[r.lat, r.lng]}>
              <Popup>
                <strong>{r.title}</strong><br />
                {r.categories?.icon} {r.categories?.name}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
