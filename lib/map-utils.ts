/**
 * Tanzania approximate bounds (for converting normalized x,y to lat/lng).
 * Normalized coords: x in [0,1] -> longitude, y in [0,1] -> latitude.
 */
export const TANZANIA_BOUNDS = {
  minLng: 29,
  maxLng: 41,
  minLat: -12,
  maxLat: -1,
} as const

export function xyToLatLng(x: number, y: number): { lat: number; lng: number } {
  return {
    lng: TANZANIA_BOUNDS.minLng + x * (TANZANIA_BOUNDS.maxLng - TANZANIA_BOUNDS.minLng),
    lat: TANZANIA_BOUNDS.maxLat + y * (TANZANIA_BOUNDS.minLat - TANZANIA_BOUNDS.maxLat),
  }
}

export function latLngToXy(lat: number, lng: number): { x: number; y: number } {
  return {
    x: (lng - TANZANIA_BOUNDS.minLng) / (TANZANIA_BOUNDS.maxLng - TANZANIA_BOUNDS.minLng),
    y: (lat - TANZANIA_BOUNDS.maxLat) / (TANZANIA_BOUNDS.minLat - TANZANIA_BOUNDS.maxLat),
  }
}

/** Default map center (Tanzania). */
export const DEFAULT_CENTER = { lat: -6.3690, lng: 34.8888 }
export const DEFAULT_ZOOM = 6
