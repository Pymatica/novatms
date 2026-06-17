import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type CreateOrderInput } from "./client";
import type { OrderStatus, TripStatus, InvoiceStatus, IncidentSeverity } from "@/mocks/types";

export const useUsers = () => useQuery({ queryKey: ["users"], queryFn: () => api.getUsers() });
export const useCustomers = () => useQuery({ queryKey: ["customers"], queryFn: () => api.getCustomers() });
export const useCustomer = (id: string) => useQuery({ queryKey: ["customer", id], queryFn: () => api.getCustomer(id) });
export const useCarriers = () => useQuery({ queryKey: ["carriers"], queryFn: () => api.getCarriers() });
export const useCarrier = (id: string) => useQuery({ queryKey: ["carrier", id], queryFn: () => api.getCarrier(id) });
export const useRates = () => useQuery({ queryKey: ["rates"], queryFn: () => api.getRates() });
export const useRate = (id: string) => useQuery({ queryKey: ["rate", id], queryFn: () => api.getRate(id) });
export const useContracts = () => useQuery({ queryKey: ["contracts"], queryFn: () => api.getContracts() });
export const useContract = (id: string) => useQuery({ queryKey: ["contract", id], queryFn: () => api.getContract(id) });
export const useVehicles = () => useQuery({ queryKey: ["vehicles"], queryFn: () => api.getVehicles() });
export const useVehicle = (id: string) => useQuery({ queryKey: ["vehicle", id], queryFn: () => api.getVehicle(id) });
export const useDrivers = () => useQuery({ queryKey: ["drivers"], queryFn: () => api.getDrivers() });
export const useDriver = (id: string) => useQuery({ queryKey: ["driver", id], queryFn: () => api.getDriver(id) });
export const useOrders = (filter?: { status?: OrderStatus; q?: string }) =>
  useQuery({ queryKey: ["orders", filter], queryFn: () => api.getOrders(filter) });
export const useOrder = (id: string) => useQuery({ queryKey: ["order", id], queryFn: () => api.getOrder(id) });

export const useCreateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => api.createOrder(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
};

export const useUpdateOrderStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => api.updateOrderStatus(id, status),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.setQueryData(["order", order.id], order);
    },
  });
};

export const useAssignOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, vehicleId, driverId }: { id: string; vehicleId: string; driverId: string }) =>
      api.assignOrder(id, vehicleId, driverId),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.setQueryData(["order", order.id], order);
    },
  });
};
export const usePlannableOrders = () =>
  useQuery({ queryKey: ["orders", "plannable"], queryFn: () => api.getPlannableOrders() });

export const useCreateTripFromPlanning = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderIds, vehicleId, driverId }: { orderIds: string[]; vehicleId: string; driverId: string }) =>
      api.createTripFromPlanning(orderIds, vehicleId, driverId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["trips"] });
    },
  });
};

export const useTrips = (filter?: { status?: TripStatus; q?: string }) =>
  useQuery({ queryKey: ["trips", filter], queryFn: () => api.getTrips(filter) });
export const useTrip = (id: string) => useQuery({ queryKey: ["trip", id], queryFn: () => api.getTrip(id) });

export const useUpdateTripStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TripStatus }) => api.updateTripStatus(id, status),
    onSuccess: (trip) => {
      qc.invalidateQueries({ queryKey: ["trips"] });
      qc.setQueryData(["trip", trip.id], trip);
    },
  });
};

export const useUpdateTripProgress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, progress }: { id: string; progress: number }) => api.updateTripProgress(id, progress),
    onSuccess: (trip) => { qc.setQueryData(["trip", trip.id], trip); },
  });
};

export const useAddTripNote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, author, text }: { id: string; author: string; text: string }) => api.addTripNote(id, author, text),
    onSuccess: (trip) => { qc.setQueryData(["trip", trip.id], trip); },
  });
};

export const useReportTripIncident = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, type, severity, description }: { id: string; type: string; severity: IncidentSeverity; description: string }) =>
      api.reportTripIncident(id, type, severity, description),
    onSuccess: (trip) => {
      qc.invalidateQueries({ queryKey: ["trips"] });
      qc.setQueryData(["trip", trip.id], trip);
    },
  });
};
export const useInvoices = (filter?: { status?: InvoiceStatus; q?: string }) =>
  useQuery({ queryKey: ["invoices", filter], queryFn: () => api.getInvoices(filter) });
export const useInvoice = (id: string) => useQuery({ queryKey: ["invoice", id], queryFn: () => api.getInvoice(id) });
export const useMaintenance = () => useQuery({ queryKey: ["maintenance"], queryFn: () => api.getMaintenance() });
export const useFuelLoads = () => useQuery({ queryKey: ["fuel"], queryFn: () => api.getFuelLoads() });
export const useTires = () => useQuery({ queryKey: ["tires"], queryFn: () => api.getTires() });
export const useTolls = () => useQuery({ queryKey: ["tolls"], queryFn: () => api.getTolls() });
export const useAudit = () => useQuery({ queryKey: ["audit"], queryFn: () => api.getAudit() });
export const useIncidents = () => useQuery({ queryKey: ["incidents"], queryFn: () => api.getIncidents() });
export const useAlerts = () => useQuery({ queryKey: ["alerts"], queryFn: () => api.getAlerts() });
export const useKpis = () => useQuery({ queryKey: ["kpis"], queryFn: () => api.getKpis() });
export const useDashboardCharts = () => useQuery({ queryKey: ["charts"], queryFn: () => api.getDashboardCharts() });
