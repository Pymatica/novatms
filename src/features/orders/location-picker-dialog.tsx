import { useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MapView, type MapMarker } from "@/components/shared/map-view";

// Reverse-geocode a click to a street address. Nominatim is free and keyless
// (same OSM source as the map tiles). Falls back to coordinates on failure.
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`;
    const res = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!res.ok) throw new Error();
    const data = await res.json();
    return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

export function LocationPickerDialog({ open, onOpenChange, title, center, onSelect }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  center: [number, number];
  onSelect: (address: string) => void;
}) {
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePick = async (lat: number, lng: number) => {
    setPicked({ lat, lng });
    setLoading(true);
    setAddress(await reverseGeocode(lat, lng));
    setLoading(false);
  };

  const markers: MapMarker[] = picked
    ? [{ id: "picked", lat: picked.lat, lng: picked.lng, label: "Ubicación seleccionada", type: "origin" }]
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground -mt-1">Haz clic en el mapa para seleccionar la ubicación.</p>
        <div className="h-[65vh] rounded-md overflow-hidden border">
          <MapView markers={markers} center={center} zoom={picked ? 14 : 12} onPick={handlePick}
            flyTo={picked ? { center: [picked.lat, picked.lng], zoom: 15 } : undefined} />
        </div>
        <div className="flex items-center gap-2 text-sm min-h-9">
          <MapPin className="h-4 w-4 text-primary shrink-0" />
          {loading ? <span className="flex items-center gap-1.5 text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />Buscando dirección…</span>
            : address ? <span className="font-medium">{address}</span>
            : <span className="text-muted-foreground">Sin ubicación seleccionada</span>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!address || loading} onClick={() => { onSelect(address); onOpenChange(false); }}>
            Usar esta dirección
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
