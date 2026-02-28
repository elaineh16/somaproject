"use client"

import { useMemo } from "react"
import { useJsApiLoader, GoogleMap, Marker, Polyline } from "@react-google-maps/api"
import { Factory, MapPin } from "lucide-react"
import type { HubLocation, FarmerLocation, OptimizedRoute } from "@/lib/route-types"

const DEFAULT_CENTER = { lat: -6.369, lng: 34.8888 }
const DEFAULT_ZOOM = 7
const mapContainerStyle = { width: "100%", height: "100%" }

interface RouteMapGoogleProps {
  farmers: FarmerLocation[]
  hub: HubLocation
  routes: OptimizedRoute[]
  isOptimized: boolean
}

const RISK_COLORS = {
  low: "#4ade80",
  medium: "#fbbf24",
  high: "#f97316",
  critical: "#ef4444",
} as const

/** Green hub pin (distinct from farm pins). */
const HUB_PIN_COLOR = "#FF69B4"
const HUB_PIN_STROKE = "#FF1493"

/** First capital letter of a string. */
function farmLetter(name: string): string {
  const first = name.trim().charAt(0)
  return first ? first.toUpperCase() : "?"
}

export function RouteMapGoogle({ farmers, hub, routes, isOptimized }: RouteMapGoogleProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ""

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: apiKey,
  })

  const hubPosition = useMemo(() => ({ lat: hub.lat, lng: hub.lng }), [hub.lat, hub.lng])
  const farmerPositions = useMemo(
    () =>
      farmers.map((f) => ({
        ...f,
        position: { lat: f.lat, lng: f.lng },
      })),
    [farmers]
  )
  const polylinePaths = useMemo(() => {
    if (!isOptimized || !routes.length) return []
    return routes.map((r) => ({
      path: r.path,
      color: r.color,
    }))
  }, [routes, isOptimized])

  if (!apiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-md border border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
        Add <code className="rounded bg-muted px-1">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to{" "}
        <code className="rounded bg-muted px-1">.env.local</code> to show the Google Map.
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-md border border-border bg-destructive/10 p-4 text-center text-sm text-destructive">
        Failed to load Google Maps. Check your API key and network.
      </div>
    )
  }

  if (!isLoaded) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-md border border-border bg-muted/30">
        <span className="text-sm text-muted-foreground">Loading map…</span>
      </div>
    )
  }

  return (
    <div className="relative h-full w-full">
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        options={{
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
        }}
      >
        <Marker
          position={hubPosition}
          title={hub.name}
          label={{ text: "H", color: "white", fontWeight: "bold" }}
          icon={{
            path: 0, // SymbolPath.CIRCLE
            scale: 14,
            fillColor: HUB_PIN_COLOR,
            fillOpacity: 1,
            strokeColor: HUB_PIN_STROKE,
            strokeWeight: 2,
          }}
        />

        {farmerPositions.map((f) => (
          <Marker
            key={f.id}
            position={f.position}
            title={`${f.name} - ${f.quantity}kg (${f.risk} risk)`}
            label={{ text: farmLetter(f.name), color: "#0f172a", fontWeight: "bold" }}
            icon={{
              path: 0, // SymbolPath.CIRCLE
              scale: 11,
              fillColor: RISK_COLORS[f.risk],
              fillOpacity: 1,
              strokeColor: "#0f172a",
              strokeWeight: 1.5,
            }}
          />
        ))}

        {polylinePaths.map(({ path, color }, i) => (
          <Polyline
            key={i}
            path={path}
            options={{
              strokeColor: color,
              strokeOpacity: 0.9,
              strokeWeight: 4,
            }}
          />
        ))}
      </GoogleMap>

      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-4 rounded-md border border-border bg-card/90 px-3 py-2 backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-[#4ade80]" />
          <span className="text-[10px] text-muted-foreground">Low Risk</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-[#fbbf24]" />
          <span className="text-[10px] text-muted-foreground">Medium</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-[#f97316]" />
          <span className="text-[10px] text-muted-foreground">High</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-[#ef4444]" />
          <span className="text-[10px] text-muted-foreground">Critical</span>
        </div>
        <div className="border-l border-border pl-4 flex items-center gap-1.5">
          <Factory className="h-3 w-3 text-primary" />
          <span className="text-[10px] text-muted-foreground">Processing Hub</span>
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3 w-3 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">Farm</span>
        </div>
      </div>

      <div className="absolute right-3 top-3 flex items-center gap-2 rounded-md border border-border bg-card/90 px-3 py-1.5 backdrop-blur-sm">
        <div
          className={`h-1.5 w-1.5 rounded-full ${isOptimized ? "bg-primary animate-pulse" : "bg-muted-foreground"}`}
        />
        <span className="text-[10px] font-medium text-muted-foreground">
          {isOptimized ? "Routes Active" : "Awaiting Optimization"}
        </span>
      </div>
    </div>
  )
}
