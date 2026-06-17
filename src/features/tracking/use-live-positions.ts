import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { GpsPosition } from "@/mocks/types";

// Toma las posiciones base del mock API y las "anima" con pequeños desplazamientos
// cada 3s para simular movimiento en vivo sin backend.
export function useLivePositions() {
  const { data } = useQuery({ queryKey: ["positions"], queryFn: () => api.getVehiclePositions() });
  const [positions, setPositions] = useState<GpsPosition[]>([]);

  useEffect(() => { if (data) setPositions(data); }, [data]);

  useEffect(() => {
    const id = setInterval(() => {
      setPositions((prev) => prev.map((p) => ({
        ...p,
        lat: p.lat + (Math.random() - 0.5) * 0.02,
        lng: p.lng + (Math.random() - 0.5) * 0.02,
        speedKmh: Math.max(0, p.speedKmh + (Math.random() - 0.5) * 8),
      })));
    }, 3000);
    return () => clearInterval(id);
  }, []);

  return positions;
}
