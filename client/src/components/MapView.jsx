import { MapContainer, TileLayer, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';

function pinIcon(p, active) {
  const text = p.isVerified && p.trustScore != null ? `★ ${p.trustScore.toFixed(1)}` : 'Not verified';
  return L.divIcon({
    className: `pin ${p.isVerified ? 'verified' : 'unverified'} ${active ? 'active' : ''}`,
    html: `<span>${text}</span>`,
    iconSize: [0, 0],
  });
}

function FitBounds({ places }) {
  const map = useMap();
  useEffect(() => {
    if (!places.length) return;
    if (places.length === 1) { map.setView([places[0].lat, places[0].lng], 12); return; }
    map.fitBounds(places.map((p) => [p.lat, p.lng]), { padding: [40, 40] });
  }, [places, map]);
  return null;
}

export default function MapView({ places, activeSlug, onSelect, height = '100%', zoomControl = true }) {
  return (
    <MapContainer center={[41.6, 70.0]} zoom={10} style={{ height, width: '100%' }} scrollWheelZoom zoomControl={zoomControl}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitBounds places={places} />
      {places.map((p) => (
        <Marker key={p.slug} position={[p.lat, p.lng]} icon={pinIcon(p, p.slug === activeSlug)} zIndexOffset={p.slug === activeSlug ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(p.slug) }}>
          <Tooltip direction="top" offset={[0, -30]}>{p.name}</Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}
