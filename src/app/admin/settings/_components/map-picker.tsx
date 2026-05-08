
'use client';

import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useState, useEffect } from 'react';

// Marker icon fix for Leaflet in Next.js
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type MapPickerProps = {
  initialLocation?: { lat: number; lng: number };
  onLocationSelect: (loc: { lat: number; lng: number }) => void;
};

function ClickHandler({ onLocationSelect }: { onLocationSelect: (loc: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click(e) {
      onLocationSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export default function MapPicker({ initialLocation, onLocationSelect }: MapPickerProps) {
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (initialLocation?.lat && initialLocation?.lng) {
      setMarkerPosition(initialLocation);
    }
  }, [initialLocation]);

  const handleSelect = (loc: { lat: number; lng: number }) => {
    setMarkerPosition(loc);
    onLocationSelect(loc);
  };

  const center = initialLocation?.lat ? [initialLocation.lat, initialLocation.lng] : [13.1191, 80.1176];

  return (
    <div className="w-full aspect-video rounded-lg overflow-hidden border">
      <MapContainer
        center={center as [number, number]}
        zoom={16}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onLocationSelect={handleSelect} />
        {markerPosition && (
          <Marker position={[markerPosition.lat, markerPosition.lng]} icon={markerIcon} />
        )}
      </MapContainer>
      <div className="p-2 text-xs text-muted-foreground bg-muted/50 text-center">
        Tip: Click anywhere on the map to set the new default campus center.
      </div>
    </div>
  );
}
