import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type CreateOrderInput } from "./client";
import type { OrderStatus, TripStatus, InvoiceStatus, IncidentSeverity, PodStatus, LiquidationStatus, TripExpense } from "@/mocks/types";

export const useUsers = () => useQuery({ queryKey: ["users"], queryFn: () => api.getUsers() });
export const useCompany = () => useQuery({ queryKey: ["company"], queryFn: () => api.getCompany() });
export const useCustomers = () => useQuery({ queryKey: ["customers"], queryFn: () => api.getCustomers() });
export const useCustomer = (id: string) => useQuery({ queryKey: ["customer", id], queryFn: () => api.getCustomer(id) });
export const useCustomerStats = (id: string) => useQuery({ queryKey: ["customer-stats", id], queryFn: () => api.getCustomerStats(id), enabled: !!id });
export const useCreateCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof api.createCustomer>[0]) => api.createCustomer(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }),
  });
};
export const useCarriers = () => useQuery({ queryKey: ["carriers"], queryFn: () => api.getCarriers() });
export const useCarrier = (id: string) => useQuery({ queryKey: ["carrier", id], queryFn: () => api.getCarrier(id) });
export const useCarrierStats = (id: string) => useQuery({ queryKey: ["carrier-stats", id], queryFn: () => api.getCarrierStats(id), enabled: !!id });
export const useRates = () => useQuery({ queryKey: ["rates"], queryFn: () => api.getRates() });
export const useRate = (id: string) => useQuery({ queryKey: ["rate", id], queryFn: () => api.getRate(id) });
export const useRateStats = (id: string) => useQuery({ queryKey: ["rate-stats", id], queryFn: () => api.getRateStats(id), enabled: !!id });
export const useContracts = () => useQuery({ queryKey: ["contracts"], queryFn: () => api.getContracts() });
export const useContract = (id: string) => useQuery({ queryKey: ["contract", id], queryFn: () => api.getContract(id) });
export const useContractStats = (id: string) => useQuery({ queryKey: ["contract-stats", id], queryFn: () => api.getContractStats(id), enabled: !!id });
export const useVehicles = () => useQuery({ queryKey: ["vehicles"], queryFn: () => api.getVehicles() });
export const useVehicle = (id: string) => useQuery({ queryKey: ["vehicle", id], queryFn: () => api.getVehicle(id) });
export const useVehicleStats = (id: string) => useQuery({ queryKey: ["vehicle-stats", id], queryFn: () => api.getVehicleStats(id), enabled: !!id });
export const useDrivers = () => useQuery({ queryKey: ["drivers"], queryFn: () => api.getDrivers() });
export const useDriver = (id: string) => useQuery({ queryKey: ["driver", id], queryFn: () => api.getDriver(id) });
export const useDriverStats = (id: string) => useQuery({ queryKey: ["driver-stats", id], queryFn: () => api.getDriverStats(id), enabled: !!id });
export const useOrders = (filter?: { status?: OrderStatus; q?: string }) =>
  useQuery({ queryKey: ["orders", filter], queryFn: () => api.getOrders(filter) });
export const useOrder = (id: string) => useQuery({ queryKey: ["order", id], queryFn: () => api.getOrder(id) });

export const useOrderQuote = (input: { originCity: string; destinationCity: string; weightKg: number } | null) =>
  useQuery({
    queryKey: ["order-quote", input],
    queryFn: () => api.quoteOrder(input!),
    enabled: !!input && !!input.originCity && !!input.destinationCity && input.weightKg > 0,
  });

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

export const useFreightUnitsByTrip = (tripId: string) =>
  useQuery({ queryKey: ["freight-units", "trip", tripId], queryFn: () => api.getFreightUnits({ tripId }), enabled: !!tripId });

// ── Tenders ──
export const useTenders = () => useQuery({ queryKey: ["tenders"], queryFn: () => api.getTenders() });
const tenderInvalidate = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["tenders"] });
  qc.invalidateQueries({ queryKey: ["trips"] });
  qc.invalidateQueries({ queryKey: ["notifications"] });
};
export const useCreateTender = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input: Parameters<typeof api.createTender>[0]) => api.createTender(input), onSuccess: () => tenderInvalidate(qc) });
};
export const useSimulateTender = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.simulateTender(id), onSuccess: () => tenderInvalidate(qc) });
};
export const useAwardTender = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, carrierId }: { id: string; carrierId: string }) => api.awardTender(id, carrierId), onSuccess: () => tenderInvalidate(qc) });
};
export const useCancelTender = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.cancelTender(id), onSuccess: () => tenderInvalidate(qc) });
};

export const useCreateTripFromPlanning = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderIds, vehicleId, driverId, consolidate }: { orderIds: string[]; vehicleId: string; driverId: string; consolidate?: boolean }) =>
      api.createTripFromPlanning(orderIds, vehicleId, driverId, consolidate),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["trips"] });
    },
  });
};

export const useTrips = (filter?: { status?: TripStatus; q?: string }) =>
  useQuery({ queryKey: ["trips", filter], queryFn: () => api.getTrips(filter) });
export const useTrip = (id: string) => useQuery({ queryKey: ["trip", id], queryFn: () => api.getTrip(id) });
export const useTripTimeline = (id: string) => useQuery({ queryKey: ["trip-timeline", id], queryFn: () => api.getTripTimeline(id), enabled: !!id });
export const useActiveTrips = () => useQuery({ queryKey: ["active-trips"], queryFn: () => api.getActiveTrips(), refetchInterval: 30_000 });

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
export const useInvoiceOverview = () => useQuery({ queryKey: ["invoice-overview"], queryFn: () => api.getInvoiceOverview() });
export const useUpdateInvoiceStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) => api.updateInvoiceStatus(id, status),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: ["invoice", id] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["invoice-overview"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};
export const useMaintenance = () => useQuery({ queryKey: ["maintenance"], queryFn: () => api.getMaintenance() });
export const useFuelLoads = () => useQuery({ queryKey: ["fuel"], queryFn: () => api.getFuelLoads() });
export const useTires = () => useQuery({ queryKey: ["tires"], queryFn: () => api.getTires() });
export const useTolls = () => useQuery({ queryKey: ["tolls"], queryFn: () => api.getTolls() });
export const useAudit = () => useQuery({ queryKey: ["audit"], queryFn: () => api.getAudit() });
export const useIncidents = () => useQuery({ queryKey: ["incidents"], queryFn: () => api.getIncidents() });
export const useIncident = (id: string) => useQuery({ queryKey: ["incident", id], queryFn: () => api.getIncident(id), enabled: !!id });
export const useResolveIncident = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => api.resolveIncident(id, note),
    onSuccess: (inc) => {
      qc.invalidateQueries({ queryKey: ["incidents"] });
      qc.setQueryData(["incident", inc.id], inc);
    },
  });
};
export const useLiquidations = (filter?: { status?: LiquidationStatus }) =>
  useQuery({ queryKey: ["liquidations", filter], queryFn: () => api.getLiquidations(filter) });
export const useLiquidation = (id: string) =>
  useQuery({ queryKey: ["liquidation", id], queryFn: () => api.getLiquidation(id), enabled: !!id });
export const useLiquidationByTrip = (tripId: string) =>
  useQuery({ queryKey: ["liquidation-trip", tripId], queryFn: () => api.getLiquidationByTrip(tripId), enabled: !!tripId });
export const useCreateLiquidation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof api.createLiquidation>[0]) => api.createLiquidation(input),
    onSuccess: (liq) => {
      qc.invalidateQueries({ queryKey: ["liquidations"] });
      qc.setQueryData(["liquidation", liq.id], liq);
      qc.setQueryData(["liquidation-trip", liq.tripId], liq);
    },
  });
};
export const useUpdateLiquidationStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, meta }: { id: string; status: LiquidationStatus; meta?: { approvedBy?: string; rejectionNote?: string } }) =>
      api.updateLiquidationStatus(id, status, meta),
    onSuccess: (liq) => {
      qc.invalidateQueries({ queryKey: ["liquidations"] });
      qc.setQueryData(["liquidation", liq.id], liq);
      qc.setQueryData(["liquidation-trip", liq.tripId], liq);
    },
  });
};
export const usePod = (tripId: string) => useQuery({ queryKey: ["pod", tripId], queryFn: () => api.getPod(tripId), enabled: !!tripId });
export const usePods = () => useQuery({ queryKey: ["pods"], queryFn: () => api.getPods() });
export const useSubmitPod = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      tripId: string; orderId: string; status: PodStatus;
      receiverName: string; receiverRut?: string;
      observations?: string; rejectionReason?: string;
      unitsDelivered: number; unitsOrdered: number; createdBy: string;
    }) => api.submitPod(input),
    onSuccess: (pod) => {
      qc.invalidateQueries({ queryKey: ["pods"] });
      qc.setQueryData(["pod", pod.tripId], pod);
      qc.invalidateQueries({ queryKey: ["trips"] });
      qc.invalidateQueries({ queryKey: ["active-trips"] });
      qc.setQueryData(["trip", pod.tripId], (old: unknown) => old ? { ...(old as object), status: pod.status === "rechazada" ? "retrasado" : "completado", progress: pod.status !== "rechazada" ? 100 : undefined } : old);
    },
  });
};
export const useDashboard = () => useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard() });

export const useNotifications = () => useQuery({
  queryKey: ["notifications"],
  queryFn: () => api.getNotifications(),
  refetchInterval: 60_000,  // refresca cada minuto
});
export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
};
export const useMarkAllNotificationsRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
};
