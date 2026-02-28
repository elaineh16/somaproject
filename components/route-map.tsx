"use client"

import { useRef, useEffect, useCallback, useState } from "react"
import { Factory, MapPin } from "lucide-react"

interface FarmerLocation {
  id: string
  name: string
  x: number
  y: number
  quantity: number
  risk: "low" | "medium" | "high" | "critical"
}

interface Route {
  id: string
  truckId: number
  color: string
  path: number[][]
  farmers: string[]
}

interface RouteMapProps {
  farmers: FarmerLocation[]
  hub: { x: number; y: number; name: string }
  routes: Route[]
  isOptimized: boolean
}

const RISK_COLORS = {
  low: "#4ade80",
  medium: "#fbbf24",
  high: "#f97316",
  critical: "#ef4444",
}

export function RouteMap({ farmers, hub, routes, isOptimized }: RouteMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [hoveredFarmer, setHoveredFarmer] = useState<FarmerLocation | null>(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 })
  const animationRef = useRef<number>(0)
  const progressRef = useRef(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width > 0 && height > 0) {
          setDimensions({ width: Math.floor(width), height: Math.floor(height) })
        }
      }
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const drawMap = useCallback(
    (progress: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const dpr = window.devicePixelRatio || 1
      canvas.width = dimensions.width * dpr
      canvas.height = dimensions.height * dpr
      ctx.scale(dpr, dpr)

      const w = dimensions.width
      const h = dimensions.height

      // Background
      ctx.fillStyle = "#f9fafb"
      ctx.fillRect(0, 0, w, h)

      // Grid
      ctx.strokeStyle = "rgba(148,163,184,0.25)"
      ctx.lineWidth = 1
      const gridSize = 40
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      // Scale coordinates to canvas
      const scaleX = (v: number) => 60 + v * (w - 120)
      const scaleY = (v: number) => 50 + v * (h - 100)

      // Draw routes with animation
      if (isOptimized && routes.length > 0) {
        routes.forEach((route) => {
          if (route.path.length < 2) return
          const totalPoints = route.path.length
          const visiblePoints = Math.floor(totalPoints * progress)

          if (visiblePoints < 2) return

          // Route glow
          ctx.strokeStyle = route.color + "30"
          ctx.lineWidth = 8
          ctx.lineCap = "round"
          ctx.lineJoin = "round"
          ctx.beginPath()
          ctx.moveTo(scaleX(route.path[0][0]), scaleY(route.path[0][1]))
          for (let i = 1; i < visiblePoints; i++) {
            ctx.lineTo(scaleX(route.path[i][0]), scaleY(route.path[i][1]))
          }
          ctx.stroke()

          // Route line
          ctx.strokeStyle = route.color
          ctx.lineWidth = 2.5
          ctx.setLineDash([8, 4])
          ctx.beginPath()
          ctx.moveTo(scaleX(route.path[0][0]), scaleY(route.path[0][1]))
          for (let i = 1; i < visiblePoints; i++) {
            ctx.lineTo(scaleX(route.path[i][0]), scaleY(route.path[i][1]))
          }
          ctx.stroke()
          ctx.setLineDash([])

          // Animated dot on leading edge
          if (progress < 1 && visiblePoints > 0) {
            const dotIdx = Math.min(visiblePoints - 1, totalPoints - 1)
            const dx = scaleX(route.path[dotIdx][0])
            const dy = scaleY(route.path[dotIdx][1])

            ctx.beginPath()
            ctx.arc(dx, dy, 5, 0, Math.PI * 2)
            ctx.fillStyle = route.color
            ctx.fill()

            ctx.beginPath()
            ctx.arc(dx, dy, 10, 0, Math.PI * 2)
            ctx.fillStyle = route.color + "30"
            ctx.fill()
          }
        })
      }

      // Draw farmer locations
      farmers.forEach((farmer) => {
        const fx = scaleX(farmer.x)
        const fy = scaleY(farmer.y)
        const riskColor = RISK_COLORS[farmer.risk]
        const isHovered = hoveredFarmer?.id === farmer.id

        // Outer glow
        ctx.beginPath()
        ctx.arc(fx, fy, isHovered ? 18 : 14, 0, Math.PI * 2)
        ctx.fillStyle = riskColor + "15"
        ctx.fill()

        // Inner ring
        ctx.beginPath()
        ctx.arc(fx, fy, isHovered ? 10 : 7, 0, Math.PI * 2)
        ctx.fillStyle = riskColor + "30"
        ctx.fill()
        ctx.strokeStyle = riskColor
        ctx.lineWidth = 1.5
        ctx.stroke()

        // Center dot
        ctx.beginPath()
        ctx.arc(fx, fy, 3, 0, Math.PI * 2)
        ctx.fillStyle = riskColor
        ctx.fill()

        // Label
        if (isHovered) {
          const labelText = `${farmer.name} - ${farmer.quantity}kg`
          ctx.font = "600 11px 'Geist', system-ui, sans-serif"
          const metrics = ctx.measureText(labelText)
          const labelW = metrics.width + 16
          const labelH = 26
          const labelX = fx - labelW / 2
          const labelY = fy - 30

          ctx.fillStyle = "#1a1f2e"
          ctx.strokeStyle = riskColor + "60"
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.roundRect(labelX, labelY, labelW, labelH, 4)
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = "#e2e8f0"
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"
          ctx.fillText(labelText, fx, labelY + labelH / 2)
        }
      })

      // Draw hub
      const hx = scaleX(hub.x)
      const hy = scaleY(hub.y)

      // Hub glow
      ctx.beginPath()
      ctx.arc(hx, hy, 24, 0, Math.PI * 2)
      ctx.fillStyle = "rgba(74, 222, 128, 0.08)"
      ctx.fill()

      // Hub shape
      ctx.beginPath()
      ctx.arc(hx, hy, 14, 0, Math.PI * 2)
      ctx.fillStyle = "#0f1219"
      ctx.fill()
      ctx.strokeStyle = "#4ade80"
      ctx.lineWidth = 2
      ctx.stroke()

      // Hub icon (factory)
      ctx.fillStyle = "#4ade80"
      ctx.font = "bold 12px 'Geist', system-ui, sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("H", hx, hy)

      // Hub label
      ctx.font = "600 10px 'Geist', system-ui, sans-serif"
      ctx.fillStyle = "#94a3b8"
      ctx.textAlign = "center"
      ctx.fillText(hub.name, hx, hy + 26)
    },
    [dimensions, farmers, hub, routes, isOptimized, hoveredFarmer]
  )

  useEffect(() => {
    if (isOptimized) {
      progressRef.current = 0
      const animate = () => {
        progressRef.current = Math.min(progressRef.current + 0.02, 1)
        drawMap(progressRef.current)
        if (progressRef.current < 1) {
          animationRef.current = requestAnimationFrame(animate)
        }
      }
      animationRef.current = requestAnimationFrame(animate)
      return () => cancelAnimationFrame(animationRef.current)
    } else {
      progressRef.current = 0
      drawMap(0)
    }
  }, [isOptimized, drawMap])

  useEffect(() => {
    if (!isOptimized) {
      drawMap(0)
    } else {
      drawMap(progressRef.current)
    }
  }, [hoveredFarmer, drawMap, isOptimized])

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    setMousePos({ x: mx, y: my })

    const w = dimensions.width
    const h = dimensions.height
    const scaleX = (v: number) => 60 + v * (w - 120)
    const scaleY = (v: number) => 50 + v * (h - 100)

    let found: FarmerLocation | null = null
    for (const farmer of farmers) {
      const fx = scaleX(farmer.x)
      const fy = scaleY(farmer.y)
      const dist = Math.sqrt((mx - fx) ** 2 + (my - fy) ** 2)
      if (dist < 20) {
        found = farmer
        break
      }
    }
    setHoveredFarmer(found)
  }

  return (
    <div className="relative h-full w-full" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        style={{ width: dimensions.width, height: dimensions.height }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredFarmer(null)}
      />

      {/* Legend */}
      <div className="absolute bottom-3 left-3 flex items-center gap-4 rounded-md bg-card/90 backdrop-blur-sm border border-border px-3 py-2">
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

      {/* Status indicator */}
      <div className="absolute top-3 right-3 flex items-center gap-2 rounded-md bg-card/90 backdrop-blur-sm border border-border px-3 py-1.5">
        <div className={`h-1.5 w-1.5 rounded-full ${isOptimized ? "bg-primary animate-pulse" : "bg-muted-foreground"}`} />
        <span className="text-[10px] font-medium text-muted-foreground">
          {isOptimized ? "Routes Active" : "Awaiting Optimization"}
        </span>
      </div>
    </div>
  )
}
