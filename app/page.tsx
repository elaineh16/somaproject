"use client"

import { useState, useCallback } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { ControlPanel } from "@/components/control-panel"
import { RouteMapGoogle } from "@/components/route-map-google"
import { ImpactPanel } from "@/components/impact-panel"
import { PickupTable, type PickupRequest } from "@/components/pickup-table"
import type { HubLocation, FarmerLocation, OptimizedRoute } from "@/lib/route-types"
import { getOptimalHubLocation } from "@/lib/hub-optimizer"

// Tanzania: 5 farms with real lat/lng and production (kg). Hub is computed as
// weighted average of farm positions by quantity so higher-yield farms pull the hub closer.
const FARMERS: FarmerLocation[] = [
  { id: "f1", name: "Achieng Farm", lat: -2.5167, lng: 32.9, quantity: 320, risk: "low" },
  { id: "f2", name: "Baraka Grove", lat: -3.3869, lng: 36.6831, quantity: 180, risk: "medium" },
  { id: "f3", name: "Chege Orchard", lat: -6.1629, lng: 35.7516, quantity: 450, risk: "high" },
  { id: "f4", name: "Duma Fields", lat: -8.9, lng: 33.45, quantity: 260, risk: "low" },
  { id: "f5", name: "Esther Plots", lat: -6.8167, lng: 37.6667, quantity: 520, risk: "critical" },
]

/** Hub location optimized from farm positions weighted by production (reduces travel). */
const PROCESSING_HUB = getOptimalHubLocation(FARMERS)

const INITIAL_REQUESTS: PickupRequest[] = FARMERS.map((f) => ({
  id: f.id,
  farmer: f.name,
  location: `${f.lat.toFixed(2)}°, ${f.lng.toFixed(2)}°`,
  quantity: f.quantity,
  risk: f.risk,
  deadline: getDeadline(f.risk),
  assignedTruck: null,
  status: "pending" as const,
}))

function getDeadline(risk: string) {
  const now = new Date()
  const hours = risk === "critical" ? 2 : risk === "high" ? 4 : risk === "medium" ? 8 : 12
  now.setHours(now.getHours() + hours)
  return now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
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
  const [requests, setRequests] = useState<PickupRequest[]>(INITIAL_REQUESTS)
  const [optimizeError, setOptimizeError] = useState<string | null>(null)

  const totalKg = FARMERS.reduce((sum, f) => sum + f.quantity, 0)

  const metrics = {
    totalKg,
    spoilageAvoided: Math.round(totalKg * 0.23),
    additionalIncome: Math.round(totalKg * 0.23 * 2.4),
    avgDeliveryTime: 3.2,
    routeEfficiency: 87,
    farmersServed: FARMERS.length,
    totalFarmers: FARMERS.length,
  }

  const comparison = {
    before: { spoilage: 34, time: 6.8, cost: 1.45 },
    after: { spoilage: 11, time: 3.2, cost: 0.82 },
  }

  const handleConfigChange = useCallback((key: string, value: number | string) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
  }, [])

  const handleOptimize = useCallback(async () => {
    setIsOptimizing(true)
    setOptimizeError(null)
    try {
      const res = await fetch("/api/optimize-route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hub: PROCESSING_HUB,
          farmers: FARMERS,
          numVehicles: config.numVehicles,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Optimization failed")
      setRoutes(data.routes || [])
      setRequests(generateAssignments(data.routes || [], INITIAL_REQUESTS))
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
    setRequests(INITIAL_REQUESTS)
    setOptimizeError(null)
  }, [])

  return (
    <div className="flex h-screen flex-col bg-background">
      <DashboardHeader />

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-72 shrink-0 border-r border-border bg-card overflow-hidden">
          <ControlPanel
            config={config}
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
              farmers={FARMERS}
              hub={PROCESSING_HUB}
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
