import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type CreateOrderInput } from "./client";
import type { OrderStatus, InvoiceStatus } from "@/mocks/types";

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
export const useTrips = () => useQuery({ queryKey: ["trips"], queryFn: () => api.getTrips() });
export const useTrip = (id: string) => useQuery({ queryKey: ["trip", id], queryFn: () => api.getTrip(id) });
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
