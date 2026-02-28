"use client"

import { useState, useCallback } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { ControlPanel } from "@/components/control-panel"
import { RouteMap } from "@/components/route-map"
import { ImpactPanel } from "@/components/impact-panel"
import { PickupTable, type PickupRequest } from "@/components/pickup-table"

// --- Mock Data ---
const PROCESSING_HUB = { x: 0.5, y: 0.45, name: "Mombasa Processing Hub" }

const FARMERS = [
  { id: "f1", name: "Achieng Farm", x: 0.15, y: 0.2, quantity: 320, risk: "low" as const },
  { id: "f2", name: "Baraka Grove", x: 0.25, y: 0.65, quantity: 180, risk: "medium" as const },
  { id: "f3", name: "Chege Orchard", x: 0.1, y: 0.45, quantity: 450, risk: "high" as const },
  { id: "f4", name: "Duma Fields", x: 0.35, y: 0.15, quantity: 260, risk: "low" as const },
  { id: "f5", name: "Esther Plots", x: 0.72, y: 0.2, quantity: 520, risk: "critical" as const },
  { id: "f6", name: "Faraji Estate", x: 0.82, y: 0.55, quantity: 390, risk: "medium" as const },
  { id: "f7", name: "Gathoni Ranch", x: 0.6, y: 0.78, quantity: 210, risk: "high" as const },
  { id: "f8", name: "Habari Acres", x: 0.88, y: 0.3, quantity: 440, risk: "low" as const },
  { id: "f9", name: "Imani Farms", x: 0.3, y: 0.82, quantity: 150, risk: "critical" as const },
  { id: "f10", name: "Juma Valley", x: 0.78, y: 0.8, quantity: 280, risk: "medium" as const },
  { id: "f11", name: "Kamau Hills", x: 0.42, y: 0.35, quantity: 370, risk: "low" as const },
  { id: "f12", name: "Lewa Plantation", x: 0.2, y: 0.35, quantity: 190, risk: "high" as const },
]

const INITIAL_REQUESTS: PickupRequest[] = FARMERS.map((f) => ({
  id: f.id,
  farmer: f.name,
  location: `Zone ${f.id.replace("f", "")}`,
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

const ROUTE_COLORS = ["#4ade80", "#60a5fa", "#f59e0b", "#a78bfa", "#f472b6"]

function generateRoutes(numVehicles: number) {
  const routes = []
  const sortedFarmers = [...FARMERS].sort((a, b) => {
    const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 }
    return riskOrder[a.risk] - riskOrder[b.risk]
  })

  const perTruck = Math.ceil(sortedFarmers.length / numVehicles)

  for (let t = 0; t < numVehicles; t++) {
    const truckFarmers = sortedFarmers.slice(t * perTruck, (t + 1) * perTruck)
    if (truckFarmers.length === 0) continue

    const path: number[][] = [[PROCESSING_HUB.x, PROCESSING_HUB.y]]

    truckFarmers.forEach((farmer) => {
      // Add intermediate waypoints for smooth curves
      const prevPoint = path[path.length - 1]
      const midX = (prevPoint[0] + farmer.x) / 2 + (Math.random() - 0.5) * 0.05
      const midY = (prevPoint[1] + farmer.y) / 2 + (Math.random() - 0.5) * 0.05
      path.push([midX, midY])
      path.push([farmer.x, farmer.y])
    })

    // Return to hub
    const lastPoint = path[path.length - 1]
    const midX = (lastPoint[0] + PROCESSING_HUB.x) / 2 + (Math.random() - 0.5) * 0.05
    const midY = (lastPoint[1] + PROCESSING_HUB.y) / 2 + (Math.random() - 0.5) * 0.05
    path.push([midX, midY])
    path.push([PROCESSING_HUB.x, PROCESSING_HUB.y])

    routes.push({
      id: `route-${t}`,
      truckId: t + 1,
      color: ROUTE_COLORS[t % ROUTE_COLORS.length],
      path,
      farmers: truckFarmers.map((f) => f.id),
    })
  }

  return routes
}

function generateAssignments(
  routes: ReturnType<typeof generateRoutes>,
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
    numVehicles: 3,
    avgSpeed: 40,
    perishWindow: 8,
    priority: "spoilage",
  })

  const [isOptimizing, setIsOptimizing] = useState(false)
  const [isOptimized, setIsOptimized] = useState(false)
  const [routes, setRoutes] = useState<ReturnType<typeof generateRoutes>>([])
  const [requests, setRequests] = useState<PickupRequest[]>(INITIAL_REQUESTS)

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

  const handleOptimize = useCallback(() => {
    setIsOptimizing(true)
    // Simulate optimization engine run
    setTimeout(() => {
      const newRoutes = generateRoutes(config.numVehicles)
      setRoutes(newRoutes)
      setRequests(generateAssignments(newRoutes, INITIAL_REQUESTS))
      setIsOptimizing(false)
      setIsOptimized(true)
    }, 2000)
  }, [config.numVehicles])

  const handleReset = useCallback(() => {
    setIsOptimized(false)
    setRoutes([])
    setRequests(INITIAL_REQUESTS)
  }, [])

  return (
    <div className="flex h-screen flex-col bg-background">
      <DashboardHeader />

      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel - Controls */}
        <aside className="w-72 shrink-0 border-r border-border bg-card overflow-hidden">
          <ControlPanel
            config={config}
            onConfigChange={handleConfigChange}
            onOptimize={handleOptimize}
            onReset={handleReset}
            isOptimizing={isOptimizing}
            isOptimized={isOptimized}
          />
        </aside>

        {/* Center - Map + Table */}
        <main className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 min-h-0">
            <RouteMap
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

        {/* Right Panel - Impact */}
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
