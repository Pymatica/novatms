import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const icon = L.icon({ iconUrl: markerIcon, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] });

export interface MapMarker { id: string; lat: number; lng: number; label: string; sublabel?: string; }
export interface MapPolyline { id: string; path: [number, number][]; color?: string; }

export function MapView({ markers = [], polylines = [], center = [-33.45, -71.0], zoom = 6, className = "h-full w-full" }: {
  markers?: MapMarker[]; polylines?: MapPolyline[]; center?: [number, number]; zoom?: number; className?: string;
}) {
  return (
    <MapContainer center={center} zoom={zoom} className={className} scrollWheelZoom>
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {polylines.map((p) => <Polyline key={p.id} positions={p.path} pathOptions={{ color: p.color ?? "#3b82f6" }} />)}
      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]} icon={icon}>
          <Popup><strong>{m.label}</strong>{m.sublabel && <><br />{m.sublabel}</>}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
