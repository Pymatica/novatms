import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const defaultIcon = L.icon({ iconUrl: markerIcon, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] });

const originIcon = L.divIcon({
  className: "",
  html: `<div style="width:14px;height:14px;border-radius:50%;background:#22c55e;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
  iconSize: [14, 14], iconAnchor: [7, 7],
});

const destinationIcon = L.divIcon({
  className: "",
  html: `<div style="width:14px;height:14px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
  iconSize: [14, 14], iconAnchor: [7, 7],
});

const iconCache = new Map<string, L.DivIcon>();

function vehicleDivIcon(color: string, selected: boolean): L.DivIcon {
  const key = `${color}-${selected}`;
  if (iconCache.has(key)) return iconCache.get(key)!;
  const size = selected ? 26 : 18;
  const ring = selected
    ? `box-shadow:0 0 0 3px ${color},0 0 0 7px ${color}50;`
    : `box-shadow:0 0 0 2px ${color},0 0 6px ${color}70;`;
  const icon = L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2.5px solid #fff;${ring}transition:all .2s;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  iconCache.set(key, icon);
  return icon;
}

function iconFor(m: MapMarker): L.Icon | L.DivIcon {
  if (m.type === "vehicle" || m.color) {
    return vehicleDivIcon(m.color ?? "#3b82f6", m.selected ?? false);
  }
  if (m.type === "origin") return originIcon;
  if (m.type === "destination") return destinationIcon;
  return defaultIcon;
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click(e) { onPick(e.latlng.lat, e.latlng.lng); } });
  return null;
}

function FlyTo({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.7 });
  }, [center, zoom, map]);
  return null;
}

export interface MapMarker {
  id: string; lat: number; lng: number; label: string; sublabel?: string;
  type?: "default" | "vehicle" | "origin" | "destination";
  color?: string;
  selected?: boolean;
}
export interface MapPolyline { id: string; path: [number, number][]; color?: string; weight?: number; }

export function MapView({
  markers = [], polylines = [],
  center = [-33.45, -71.0], zoom = 6,
  className = "h-full w-full",
  flyTo, onPick,
}: {
  markers?: MapMarker[]; polylines?: MapPolyline[];
  center?: [number, number]; zoom?: number; className?: string;
  flyTo?: { center: [number, number]; zoom: number };
  onPick?: (lat: number, lng: number) => void;
}) {
  return (
    <MapContainer center={center} zoom={zoom} className={className} scrollWheelZoom>
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {flyTo && <FlyTo center={flyTo.center} zoom={flyTo.zoom} />}
      {onPick && <ClickHandler onPick={onPick} />}
      {polylines.map((p) => (
        <Polyline key={p.id} positions={p.path}
          pathOptions={{ color: p.color ?? "#3b82f6", weight: p.weight ?? 3, opacity: p.color === "#94a3b8" ? 0.4 : 0.85 }} />
      ))}
      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]} icon={iconFor(m)}>
          <Popup><strong>{m.label}</strong>{m.sublabel && <><br />{m.sublabel}</>}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
