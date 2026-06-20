import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { routes, positionAt } from "@/mocks/routes-geo";
import type { LiveVehicle } from "@/mocks/types";

export type { LiveVehicle };

const TICK_MS = 2000;
const PROGRESS_PER_TICK = 0.35; // % por tick — demo-friendly: ~5 min para completar ruta

export function useLiveFleet(): LiveVehicle[] {
  const { data } = useQuery({ queryKey: ["live-fleet"], queryFn: () => api.getLiveFleet() });
  const [fleet, setFleet] = useState<LiveVehicle[]>([]);
  const initialized = useRef(false);

  useEffect(() => {
    if (data && !initialized.current) {
      setFleet(data);
      initialized.current = true;
    }
  }, [data]);

  useEffect(() => {
    const id = setInterval(() => {
      setFleet((prev) =>
        prev.map((v) => {
          if (v.status === "programado" || v.status === "completado") return v;

          const newProgress = Math.min(v.progress + PROGRESS_PER_TICK, 100);
          const route = routes.find((r) => r.id === v.routeId) ?? routes[0];
          const [lat, lng] = positionAt(route, newProgress / 100);
          const newSpeed = Math.max(40, Math.min(95, v.speedKmh + (Math.random() - 0.5) * 8));
          const etaMinutes =
            newProgress >= 100
              ? 0
              : Math.round(((1 - newProgress / 100) * v.distanceKm) / (newSpeed || 60) * 60);

          return { ...v, progress: newProgress, lat, lng, speedKmh: Math.round(newSpeed), etaMinutes };
        })
      );
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  return fleet;
}

// Backward-compatible alias
export function useLivePositions() {
  const fleet = useLiveFleet();
  return fleet.map((v) => ({
    vehicleId: v.vehicleId, plate: v.plate,
    lat: v.lat, lng: v.lng, speedKmh: v.speedKmh,
    tripId: v.tripId,
  }));
}
