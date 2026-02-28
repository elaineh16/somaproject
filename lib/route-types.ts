/** Location with real lat/lng (Tanzania). */
export interface LatLng {
  lat: number
  lng: number
}

export interface HubLocation {
  lat: number
  lng: number
  name: string
}

export interface FarmerLocation {
  id: string
  name: string
  lat: number
  lng: number
  quantity: number
  risk: "low" | "medium" | "high" | "critical"
}

export interface OptimizedRoute {
  id: string
  truckId: number
  color: string
  path: LatLng[]
  farmers: string[]
  totalTimeSeconds: number
  legDurationsSeconds: number[]
}
