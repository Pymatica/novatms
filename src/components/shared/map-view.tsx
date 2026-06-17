import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const defaultIcon = L.icon({ iconUrl: markerIcon, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] });

const vehicleIcon = L.divIcon({
  className: "",
  html: `<div style="
    width:20px;height:20px;border-radius:50%;
    background:#3b82f6;border:3px solid #fff;
    box-shadow:0 0 0 3px #3b82f6,0 0 12px rgba(59,130,246,0.5);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const originIcon = L.divIcon({
  className: "",
  html: `<div style="width:14px;height:14px;border-radius:50%;background:#22c55e;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const destinationIcon = L.divIcon({
  className: "",
  html: `<div style="width:14px;height:14px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

export interface MapMarker {
  id: string; lat: number; lng: number; label: string; sublabel?: string;
  type?: "default" | "vehicle" | "origin" | "destination";
}
export interface MapPolyline { id: string; path: [number, number][]; color?: string; weight?: number; }

function iconFor(type?: MapMarker["type"]) {
  if (type === "vehicle") return vehicleIcon;
  if (type === "origin") return originIcon;
  if (type === "destination") return destinationIcon;
  return defaultIcon;
}

export function MapView({ markers = [], polylines = [], center = [-33.45, -71.0], zoom = 6, className = "h-full w-full" }: {
  markers?: MapMarker[]; polylines?: MapPolyline[]; center?: [number, number]; zoom?: number; className?: string;
}) {
  return (
    <MapContainer center={center} zoom={zoom} className={className} scrollWheelZoom>
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {polylines.map((p) => (
        <Polyline key={p.id} positions={p.path}
          pathOptions={{ color: p.color ?? "#3b82f6", weight: p.weight ?? 3 }} />
      ))}
      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]} icon={iconFor(m.type)}>
          <Popup><strong>{m.label}</strong>{m.sublabel && <><br />{m.sublabel}</>}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
