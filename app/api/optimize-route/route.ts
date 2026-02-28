import { NextRequest, NextResponse } from "next/server"
import type { HubLocation, FarmerLocation, LatLng, OptimizedRoute } from "@/lib/route-types"

const ROUTE_COLORS = ["#4ade80", "#60a5fa", "#f59e0b", "#a78bfa", "#f472b6"]

function formatLatLng({ lat, lng }: LatLng) {
  return `${lat},${lng}`
}

/** Fetch travel time matrix from Google Distance Matrix API. Index 0 = hub, 1..n = farmers. */
async function getTimeMatrix(
  hub: HubLocation,
  farmers: FarmerLocation[],
  apiKey: string
): Promise<number[][]> {
  const points = [hub, ...farmers]
  const origins = points.map(formatLatLng).join("|")
  const destinations = origins
  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origins)}&destinations=${encodeURIComponent(destinations)}&key=${apiKey}`
  const res = await fetch(url)
  const data = await res.json()
  if (data.status !== "OK") {
    throw new Error(data.error_message || data.status)
  }
  const n = points.length
  const matrix: number[][] = []
  for (let i = 0; i < n; i++) {
    matrix[i] = []
    const row = data.rows[i]
    if (!row) throw new Error("Missing row in distance matrix")
    for (let j = 0; j < n; j++) {
      const el = row.elements[j]
      if (!el || el.status !== "OK") matrix[i][j] = 0
      else matrix[i][j] = el.duration?.value ?? 0
    }
  }
  return matrix
}

/** Get actual route path and leg durations via Directions API. */
async function getRoutePath(
  hub: HubLocation,
  waypoints: FarmerLocation[],
  apiKey: string
): Promise<{ path: LatLng[]; legDurations: number[] }> {
  if (waypoints.length === 0) {
    return {
      path: [hub, hub],
      legDurations: [0],
    }
  }
  const origin = formatLatLng(hub)
  const destination = formatLatLng(hub)
  const waypointsStr = waypoints.map((w) => formatLatLng(w)).join("|")
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&waypoints=${encodeURIComponent(waypointsStr)}&key=${apiKey}`
  const res = await fetch(url)
  const data = await res.json()
  if (data.status !== "OK" || !data.routes?.[0]) {
    throw new Error(data.error_message || data.status || "No route found")
  }
  const route = data.routes[0]
  const path: LatLng[] = []
  const legDurations: number[] = []
  for (const leg of route.legs || []) {
    legDurations.push(leg.duration?.value ?? 0)
    for (const step of leg.steps || []) {
      const points = decodePolyline(step.polyline?.points ?? "")
      path.push(...points)
    }
  }
  if (path.length < 2) {
    path.length = 0
    path.push(hub)
    waypoints.forEach((w) => path.push(w))
    path.push(hub)
  }
  return { path, legDurations }
}

/** Decode Google's encoded polyline to [lat, lng] array. */
function decodePolyline(encoded: string): LatLng[] {
  if (!encoded) return []
  const points: LatLng[] = []
  let index = 0
  let lat = 0
  let lng = 0
  while (index < encoded.length) {
    let b
    let shift = 0
    let result = 0
    do {
      b = encoded.charCodeAt(index++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    const dlat = (result & 1 ? ~(result >> 1) : result >> 1)
    lat += dlat
    shift = 0
    result = 0
    do {
      b = encoded.charCodeAt(index++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    const dlng = (result & 1 ? ~(result >> 1) : result >> 1)
    lng += dlng
    points.push({ lat: lat / 1e5, lng: lng / 1e5 })
  }
  return points
}

/** Greedy TSP: start at hub (0), repeatedly go to nearest unvisited farmer, then back to hub. Uses time matrix. */
function orderStopsByNearestNeighbor(
  timeMatrix: number[][],
  farmerIndices: number[]
): number[] {
  if (farmerIndices.length === 0) return []
  const ordered: number[] = []
  let current = 0 // hub
  const remaining = new Set(farmerIndices)
  while (remaining.size > 0) {
    let best = -1
    let bestTime = Infinity
    for (const j of remaining) {
      const t = timeMatrix[current][j]
      if (t < bestTime) {
        bestTime = t
        best = j
      }
    }
    if (best === -1) break
    ordered.push(best)
    remaining.delete(best)
    current = best
  }
  return ordered
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GOOGLE_MAPS_API_KEY or NEXT_PUBLIC_GOOGLE_MAPS_API_KEY" },
        { status: 500 }
      )
    }
    const body = await request.json()
    const { hub, farmers, numVehicles } = body as {
      hub: HubLocation
      farmers: FarmerLocation[]
      numVehicles: number
    }
    if (!hub?.lat || !hub?.lng || !Array.isArray(farmers) || farmers.length === 0) {
      return NextResponse.json({ error: "Invalid hub or farmers" }, { status: 400 })
    }

    const timeMatrix = await getTimeMatrix(hub, farmers, apiKey)
    const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 }
    const sortedFarmers = [...farmers].sort(
      (a, b) => riskOrder[a.risk] - riskOrder[b.risk]
    )
    const n = farmers.length
    const farmerIndexById = new Map(farmers.map((f, i) => [f.id, i + 1]))
    const indexToFarmer = (i: number) => farmers[i - 1]
    const numTrucks = Math.min(numVehicles || 2, Math.max(1, sortedFarmers.length))
    const perTruck = Math.ceil(sortedFarmers.length / numTrucks)
    const routes: OptimizedRoute[] = []

    for (let t = 0; t < numTrucks; t++) {
      const truckFarmers = sortedFarmers.slice(t * perTruck, (t + 1) * perTruck)
      if (truckFarmers.length === 0) continue
      const farmerIndices = truckFarmers.map((f) => farmerIndexById.get(f.id)!).filter((i) => i != null)
      const ordered = orderStopsByNearestNeighbor(timeMatrix, farmerIndices)
      const waypoints = ordered.map((i) => indexToFarmer(i))
      const { path, legDurations } = await getRoutePath(hub, waypoints, apiKey)
      const totalTimeSeconds = legDurations.reduce((a, b) => a + b, 0)
      routes.push({
        id: `route-${t}`,
        truckId: t + 1,
        color: ROUTE_COLORS[t % ROUTE_COLORS.length],
        path,
        farmers: truckFarmers.map((f) => f.id),
        totalTimeSeconds,
        legDurationsSeconds: legDurations,
      })
    }

    return NextResponse.json({ routes })
  } catch (err) {
    console.error("Optimize route error:", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Optimization failed" },
      { status: 500 }
    )
  }
}
