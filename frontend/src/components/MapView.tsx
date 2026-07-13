import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';

// Import leaflet styles in index.css, but just in case, verify CDN links
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom markers for different roles using beautiful SVGs or colored markers
const getMarkerIcon = (type: 'warehouse' | 'rider' | 'customer' | 'pickup' | 'delivery') => {
  let color = '#3B82F6'; // Default Blue (customer)
  if (type === 'warehouse') color = '#8B5CF6'; // Purple
  if (type === 'rider') color = '#10B981'; // Green
  if (type === 'pickup') color = '#F59E0B'; // Amber
  if (type === 'delivery') color = '#EF4444'; // Red

  const svgTemplate = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="32" height="32">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `;

  return L.divIcon({
    html: svgTemplate,
    className: 'custom-leaflet-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

export interface MapMarker {
  id: string;
  position: [number, number];
  type: 'warehouse' | 'rider' | 'customer' | 'pickup' | 'delivery';
  label: string;
  info?: string;
}

interface MapViewProps {
  markers?: MapMarker[];
  routePath?: [number, number][];
  center?: [number, number];
  zoom?: number;
}

const MapView: React.FC<MapViewProps> = ({
  markers = [],
  routePath = [],
  center = [12.9716, 77.5946], // Bangalore center
  zoom = 13,
}) => {
  // In case center is dynamically changed, we can let leaflet update.
  // Leaflet component handles default center on mount.
  
  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-200/50 shadow-inner relative z-0">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {markers.map((marker) => (
          <Marker
            key={marker.id}
            position={marker.position}
            icon={getMarkerIcon(marker.type)}
          >
            <Popup>
              <div className="p-1">
                <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold uppercase mb-1 text-white
                  ${marker.type === 'warehouse' ? 'bg-purple-600' : ''}
                  ${marker.type === 'rider' ? 'bg-emerald-600' : ''}
                  ${marker.type === 'customer' ? 'bg-blue-600' : ''}
                  ${marker.type === 'pickup' ? 'bg-amber-500' : ''}
                  ${marker.type === 'delivery' ? 'bg-red-500' : ''}
                `}>
                  {marker.type}
                </span>
                <h4 className="font-semibold text-slate-800 text-sm leading-tight mb-0.5">{marker.label}</h4>
                {marker.info && <p className="text-xs text-slate-500">{marker.info}</p>}
              </div>
            </Popup>
          </Marker>
        ))}

        {routePath && routePath.length > 1 && (
          <Polyline
            positions={routePath}
            pathOptions={{
              color: '#3b82f6',
              weight: 4,
              opacity: 0.8,
              dashArray: '10, 5',
              lineCap: 'round',
            }}
          />
        )}
      </MapContainer>
    </div>
  );
};

export default MapView;
