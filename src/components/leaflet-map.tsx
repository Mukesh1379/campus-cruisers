
'use client';

import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import ReactDOMServer from 'react-dom/server';
import { Bus } from 'lucide-react';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useEffect } from 'react';

// Hardcoded fallback coordinates for St. Peter's Institute of Higher Education and Research, Avadi
const FALLBACK_CAMPUS_LOCATION: LatLngExpression = [13.1191, 80.1176];
const DEFAULT_ZOOM = 18;

// Custom Icon Creator for the Bus indicator
const createDivIcon = (icon: React.ReactElement, size: number = 24) => {
  return L.divIcon({
    html: ReactDOMServer.renderToString(icon),
    className: 'bg-transparent border-none',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const busIcon = createDivIcon(
  <Bus className="h-10 w-10 text-primary fill-background drop-shadow-md" />,
  40
);

/**
 * Helper component to re-center the map when settings change
 */
function ChangeView({ center }: { center: LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

/**
 * A Dynamic Location Map pointing to the configured campus center.
 */
const LeafletMap = () => {
  const firestore = useFirestore();
  const settingsRef = useMemoFirebase(() => doc(firestore, 'settings', 'campus'), [firestore]);
  const { data: settings, isLoading } = useDoc(settingsRef);

  const campusCenter: LatLngExpression = settings?.latitude && settings?.longitude 
    ? [settings.latitude, settings.longitude] 
    : FALLBACK_CAMPUS_LOCATION;

  if (isLoading) {
    return (
      <div className="w-full aspect-video rounded-lg bg-muted flex items-center justify-center">
          <p className="text-muted-foreground animate-pulse">Loading map center...</p>
      </div>
    );
  }

  return (
    <div className="w-full aspect-video rounded-lg overflow-hidden shadow-lg border-4 border-card">
      <MapContainer
        center={campusCenter}
        zoom={DEFAULT_ZOOM}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        dragging={true}
        zoomControl={true}
      >
        <ChangeView center={campusCenter} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker
          position={campusCenter}
          icon={busIcon}
        >
          <Popup>
            <div className="text-center">
              <p className="font-bold text-primary">Campus Center</p>
              <p className="text-xs text-muted-foreground">St. Peter's Institute</p>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
};

export default LeafletMap;
