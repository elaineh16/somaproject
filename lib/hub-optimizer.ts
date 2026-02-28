import type { FarmerLocation, HubLocation } from "@/lib/route-types"

/**
 * Computes the optimal processing hub location as a weighted average of farm
 * positions, using each farm's production (quantity) as the weight. Higher-yield
 * farms pull the hub closer, reducing total travel distance and improving
 * transportation efficiency.
 */
export function getOptimalHubLocation(farmers: FarmerLocation[]): HubLocation {
  if (farmers.length === 0) {
    return { lat: 0, lng: 0, name: "Processing Hub" }
  }

  let totalWeight = 0
  let weightedLat = 0
  let weightedLng = 0

  for (const f of farmers) {
    const w = Math.max(0, f.quantity)
    totalWeight += w
    weightedLat += f.lat * w
    weightedLng += f.lng * w
  }

  const lat = totalWeight > 0 ? weightedLat / totalWeight : farmers[0].lat
  const lng = totalWeight > 0 ? weightedLng / totalWeight : farmers[0].lng

  return {
    lat,
    lng,
    name: "Processing Hub (optimized by production)",
  }
}
