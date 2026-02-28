"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { ControlPanel } from "@/components/control-panel"
import { RouteMapGoogle } from "@/components/route-map-google"
import { ImpactPanel } from "@/components/impact-panel"
import { PickupTable, type PickupRequest } from "@/components/pickup-table"
import type { HubLocation, FarmerLocation, OptimizedRoute } from "@/lib/route-types"
import { getOptimalHubLocation } from "@/lib/hub-optimizer"

// Tanzania: 5 farms with real lat/lng and production (kg).
const FARMERS: FarmerLocation[] = [
  { id: "f1", name: "Achieng Farm", lat: -2.5167, lng: 32.9, quantity: 320, risk: "low" },
  { id: "f2", name: "Baraka Grove", lat: -3.3869, lng: 36.6831, quantity: 180, risk: "medium" },
  { id: "f3", name: "Chege Orchard", lat: -2.3333, lng: 34.8333, quantity: 450, risk: "high" },
  { id: "f4", name: "Duma Fields", lat: -8.9, lng: 33.45, quantity: 260, risk: "low" },
  { id: "f5", name: "Esther Plots", lat: -6.8167, lng: 37.6667, quantity: 520, risk: "critical" },
]

function buildRequests(farmers: FarmerLocation[]): PickupRequest[] {
  return farmers.map((f) => ({
    id: f.id,
    farmer: f.name,
    location: `${f.lat.toFixed(2)}°, ${f.lng.toFixed(2)}°`,
    quantity: f.quantity,
    risk: f.risk,
    assignedTruck: null,
    status: "pending" as const,
  }))
}

function generateAssignments(
  routes: OptimizedRoute[],
  requests: PickupRequest[]
): PickupRequest[] {
  return requests.map((req) => {
    const route = routes.find((r) => r.farmers.includes(req.id))
    if (route) {
      const statuses: PickupRequest["status"][] = ["assigned", "in-transit", "collected"]
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)]
      return {
        ...req,
        assignedTruck: `Truck ${route.truckId.toString().padStart(2, "0")}`,
        status: randomStatus,
      }
    }
    return req
  })
}

export default function DashboardPage() {
  const [config, setConfig] = useState({
    truckCapacity: 2000,
    numVehicles: 2,
    avgSpeed: 40,
    perishWindow: 8,
    priority: "spoilage",
  })

  const [isOptimizing, setIsOptimizing] = useState(false)
  const [isOptimized, setIsOptimized] = useState(false)
  const [routes, setRoutes] = useState<OptimizedRoute[]>([])
  const [requests, setRequests] = useState<PickupRequest[]>(() => buildRequests(FARMERS))
  const [optimizeError, setOptimizeError] = useState<string | null>(null)
  const [selectedFarmIds, setSelectedFarmIds] = useState<string[]>(FARMERS.map((f) => f.id))

  const activeFarmers = useMemo(
    () => FARMERS.filter((f) => selectedFarmIds.includes(f.id)),
    [selectedFarmIds]
  )

  const hub: HubLocation = useMemo(
    () => getOptimalHubLocation(activeFarmers),
    [activeFarmers]
  )

  useEffect(() => {
    // When selected farms change, reset optimization and base requests
    setIsOptimized(false)
    setRoutes([])
    setRequests(buildRequests(activeFarmers))
  }, [activeFarmers])

  const totalKg = activeFarmers.reduce((sum, f) => sum + f.quantity, 0)

  const metrics = {
    totalKg,
    spoilageAvoided: Math.round(totalKg * 0.23),
    additionalIncome: Math.round(totalKg * 0.23 * 2.4),
    avgDeliveryTime: 3.2,
    routeEfficiency: 87,
    farmersServed: activeFarmers.length,
    totalFarmers: activeFarmers.length,
  }

  const comparison = {
    before: { spoilage: 34, time: 6.8, cost: 1.45 },
    after: { spoilage: 11, time: 3.2, cost: 0.82 },
  }

  const handleConfigChange = useCallback((key: string, value: number | string) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
  }, [])

  const handleToggleFarm = useCallback((id: string) => {
    setSelectedFarmIds((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    )
  }, [])

  const handleOptimize = useCallback(async () => {
    setIsOptimizing(true)
    setOptimizeError(null)
    try {
      const res = await fetch("/api/optimize-route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hub,
          farmers: activeFarmers,
          numVehicles: config.numVehicles,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Optimization failed")
      setRoutes(data.routes || [])
      setRequests(generateAssignments(data.routes || [], buildRequests(activeFarmers)))
      setIsOptimized(true)
    } catch (e) {
      setOptimizeError(e instanceof Error ? e.message : "Optimization failed")
    } finally {
      setIsOptimizing(false)
    }
  }, [config.numVehicles])

  const handleReset = useCallback(() => {
    setIsOptimized(false)
    setRoutes([])
    setRequests(buildRequests(activeFarmers))
    setOptimizeError(null)
  }, [activeFarmers])

  return (
    <div className="flex h-screen flex-col bg-background">
      <DashboardHeader />

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-72 shrink-0 border-r border-border bg-card overflow-hidden">
          <ControlPanel
            config={config}
            farmers={FARMERS}
            selectedFarmIds={selectedFarmIds}
            onToggleFarm={handleToggleFarm}
            onConfigChange={handleConfigChange}
            onOptimize={handleOptimize}
            onReset={handleReset}
            isOptimizing={isOptimizing}
            isOptimized={isOptimized}
          />
          {optimizeError && (
            <p className="px-4 py-2 text-xs text-destructive">{optimizeError}</p>
          )}
        </aside>

        <main className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 min-h-0">
            <RouteMapGoogle
              farmers={activeFarmers}
              hub={hub}
              routes={routes}
              isOptimized={isOptimized}
            />
          </div>
          <div className="border-t border-border bg-card shrink-0">
            <PickupTable requests={requests} isOptimized={isOptimized} />
          </div>
        </main>

        <aside className="w-72 shrink-0 border-l border-border bg-card overflow-hidden">
          <ImpactPanel
            isOptimized={isOptimized}
            metrics={metrics}
            comparison={comparison}
          />
        </aside>
      </div>
    </div>
  )
}
