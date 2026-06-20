import { Routes, Route } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute } from "@/features/auth/protected-route";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { OrdersListPage } from "@/features/orders/orders-list-page";
import { OrderDetailPage } from "@/features/orders/order-detail-page";
import { OrderNewPage } from "@/features/orders/order-new-page";
import { TripsListPage } from "@/features/trips/trips-list-page";
import { TripDetailPage } from "@/features/trips/trip-detail-page";
import { PlanningPage } from "@/features/planning/planning-page";
import { OptimizationPage } from "@/features/optimization/optimization-page";
import { TrackingPage } from "@/features/tracking/tracking-page";
import { ControlTowerPage } from "@/features/control-tower/control-tower-page";
import { VehiclesListPage } from "@/features/vehicles/vehicles-list-page";
import { VehicleDetailPage } from "@/features/vehicles/vehicle-detail-page";
import { CustomersListPage } from "@/features/customers/customers-list-page";
import { CustomerDetailPage } from "@/features/customers/customer-detail-page";
import { CustomerNewPage } from "@/features/customers/customer-new-page";
import { DriversListPage } from "@/features/drivers/drivers-list-page";
import { DriverDetailPage } from "@/features/drivers/driver-detail-page";
import { InvoicesListPage } from "@/features/invoices/invoices-list-page";
import { InvoiceDetailPage } from "@/features/invoices/invoice-detail-page";
import { IncidentsPage } from "@/features/incidents/incidents-page";
import { RatesListPage } from "@/features/rates/rates-list-page";
import { RateDetailPage } from "@/features/rates/rate-detail-page";
import { ContractsListPage } from "@/features/contracts/contracts-list-page";
import { ContractDetailPage } from "@/features/contracts/contract-detail-page";
import { CarriersListPage } from "@/features/carriers/carriers-list-page";
import { CarrierDetailPage } from "@/features/carriers/carrier-detail-page";
import { TenderingPage } from "@/features/tendering/tendering-page";
import { MaintenancePage } from "@/features/fleet-ops/maintenance-page";
import { FuelPage } from "@/features/fleet-ops/fuel-page";
import { TiresPage } from "@/features/fleet-ops/tires-page";
import { TollsPage } from "@/features/fleet-ops/tolls-page";
import { LiquidationsListPage } from "@/features/liquidations/liquidations-list-page";
import { ReportsPage } from "@/features/reports/reports-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { SecurityPage } from "@/features/security/security-page";
import { AuditPage } from "@/features/audit/audit-page";
import { NotFoundPage } from "@/features/not-found-page";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="orders" element={<OrdersListPage />} />
          <Route path="orders/new" element={<OrderNewPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
          <Route path="trips" element={<TripsListPage />} />
          <Route path="trips/:id" element={<TripDetailPage />} />
          <Route path="planning" element={<PlanningPage />} />
          <Route path="tendering" element={<TenderingPage />} />
          <Route path="optimization" element={<OptimizationPage />} />
          <Route path="tracking" element={<TrackingPage />} />
          <Route path="control-tower" element={<ControlTowerPage />} />
          <Route path="vehicles" element={<VehiclesListPage />} />
          <Route path="vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="customers" element={<CustomersListPage />} />
          <Route path="customers/new" element={<CustomerNewPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="drivers" element={<DriversListPage />} />
          <Route path="drivers/:id" element={<DriverDetailPage />} />
          <Route path="invoices" element={<InvoicesListPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="liquidations" element={<LiquidationsListPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="rates" element={<RatesListPage />} />
          <Route path="rates/:id" element={<RateDetailPage />} />
          <Route path="contracts" element={<ContractsListPage />} />
          <Route path="contracts/:id" element={<ContractDetailPage />} />
          <Route path="carriers" element={<CarriersListPage />} />
          <Route path="carriers/:id" element={<CarrierDetailPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="fuel" element={<FuelPage />} />
          <Route path="tires" element={<TiresPage />} />
          <Route path="tolls" element={<TollsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="security" element={<SecurityPage />} />
          <Route path="audit" element={<AuditPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
