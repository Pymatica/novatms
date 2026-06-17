import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { OrderStatus } from "@/mocks/types";

export const useCustomers = () => useQuery({ queryKey: ["customers"], queryFn: () => api.getCustomers() });
export const useCustomer = (id: string) => useQuery({ queryKey: ["customer", id], queryFn: () => api.getCustomer(id) });
export const useVehicles = () => useQuery({ queryKey: ["vehicles"], queryFn: () => api.getVehicles() });
export const useVehicle = (id: string) => useQuery({ queryKey: ["vehicle", id], queryFn: () => api.getVehicle(id) });
export const useDrivers = () => useQuery({ queryKey: ["drivers"], queryFn: () => api.getDrivers() });
export const useDriver = (id: string) => useQuery({ queryKey: ["driver", id], queryFn: () => api.getDriver(id) });
export const useOrders = (filter?: { status?: OrderStatus; q?: string }) =>
  useQuery({ queryKey: ["orders", filter], queryFn: () => api.getOrders(filter) });
export const useOrder = (id: string) => useQuery({ queryKey: ["order", id], queryFn: () => api.getOrder(id) });
export const useTrips = () => useQuery({ queryKey: ["trips"], queryFn: () => api.getTrips() });
export const useTrip = (id: string) => useQuery({ queryKey: ["trip", id], queryFn: () => api.getTrip(id) });
export const useIncidents = () => useQuery({ queryKey: ["incidents"], queryFn: () => api.getIncidents() });
export const useAlerts = () => useQuery({ queryKey: ["alerts"], queryFn: () => api.getAlerts() });
export const useKpis = () => useQuery({ queryKey: ["kpis"], queryFn: () => api.getKpis() });
export const useDashboardCharts = () => useQuery({ queryKey: ["charts"], queryFn: () => api.getDashboardCharts() });
