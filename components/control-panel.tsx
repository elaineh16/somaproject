"use client"

import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Truck, Gauge, Clock, Leaf, RotateCcw } from "lucide-react"
import type { FarmerLocation } from "@/lib/route-types"

interface ControlPanelProps {
  config: {
    truckCapacity: number
    numVehicles: number
    avgSpeed: number
    perishWindow: number
    priority: string
  }
  farmers: FarmerLocation[]
  selectedFarmIds: string[]
  onToggleFarm: (id: string) => void
  onConfigChange: (key: string, value: number | string) => void
  onOptimize: () => void
  onReset: () => void
  isOptimizing: boolean
  isOptimized: boolean
}

export function ControlPanel({
  config,
  farmers,
  selectedFarmIds,
  onToggleFarm,
  onConfigChange,
  onOptimize,
  onReset,
  isOptimizing,
  isOptimized,
}: ControlPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">Route Configuration</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Set parameters for optimization</p>
        <p className="text-[10px] text-muted-foreground mt-1">
          Hub location is optimized by farm production (weighted average).
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-6">
          {/* Truck Capacity */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Truck className="h-3.5 w-3.5 text-primary" />
              </div>
              <Label className="text-xs font-medium text-foreground">Truck Capacity</Label>
            </div>
            <Slider
              value={[config.truckCapacity]}
              onValueChange={([v]) => onConfigChange("truckCapacity", v)}
              min={500}
              max={5000}
              step={100}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">500 kg</span>
              <span className="rounded bg-secondary px-2 py-0.5 text-xs font-mono font-medium text-foreground">
                {config.truckCapacity.toLocaleString()} kg
              </span>
              <span className="text-[10px] text-muted-foreground">5,000 kg</span>
            </div>
          </div>

          {/* Number of Vehicles */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Gauge className="h-3.5 w-3.5 text-primary" />
              </div>
              <Label className="text-xs font-medium text-foreground">Fleet Size</Label>
            </div>
            <Slider
              value={[config.numVehicles]}
              onValueChange={([v]) => onConfigChange("numVehicles", v)}
              min={1}
              max={10}
              step={1}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">1 truck</span>
              <span className="rounded bg-secondary px-2 py-0.5 text-xs font-mono font-medium text-foreground">
                {config.numVehicles} {config.numVehicles === 1 ? "truck" : "trucks"}
              </span>
              <span className="text-[10px] text-muted-foreground">10 trucks</span>
            </div>
          </div>

          {/* Average Speed */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Clock className="h-3.5 w-3.5 text-primary" />
              </div>
              <Label className="text-xs font-medium text-foreground">Avg. Speed</Label>
            </div>
            <Slider
              value={[config.avgSpeed]}
              onValueChange={([v]) => onConfigChange("avgSpeed", v)}
              min={10}
              max={80}
              step={5}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">10 km/h</span>
              <span className="rounded bg-secondary px-2 py-0.5 text-xs font-mono font-medium text-foreground">
                {config.avgSpeed} km/h
              </span>
              <span className="text-[10px] text-muted-foreground">80 km/h</span>
            </div>
          </div>

          {/* Perishability Window */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Leaf className="h-3.5 w-3.5 text-primary" />
              </div>
              <Label className="text-xs font-medium text-foreground">Perish Window</Label>
            </div>
            <Slider
              value={[config.perishWindow]}
              onValueChange={([v]) => onConfigChange("perishWindow", v)}
              min={2}
              max={24}
              step={1}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">2 hrs</span>
              <span className="rounded bg-secondary px-2 py-0.5 text-xs font-mono font-medium text-foreground">
                {config.perishWindow} hours
              </span>
              <span className="text-[10px] text-muted-foreground">24 hrs</span>
            </div>
          </div>

          {/* Priority Mode */}
          <div className="flex flex-col gap-2.5">
            <Label className="text-xs font-medium text-foreground">Optimization Priority</Label>
            <Select value={config.priority} onValueChange={(v) => onConfigChange("priority", v)}>
              <SelectTrigger className="h-9 bg-secondary border-border text-foreground text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="spoilage">Minimize Spoilage</SelectItem>
                <SelectItem value="distance">Minimize Distance</SelectItem>
                <SelectItem value="balanced">Balanced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Included Farms */}
          <div className="flex flex-col gap-2.5">
            <Label className="text-xs font-medium text-foreground">Included Farms</Label>
            <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-1">
              {farmers.map((farm) => {
                const checked = selectedFarmIds.includes(farm.id)
                return (
                  <label
                    key={farm.id}
                    className="flex items-center gap-2 text-[11px] text-foreground cursor-pointer"
                  >
                    <Checkbox
                      className="h-3 w-3"
                      checked={checked}
                      onCheckedChange={() => onToggleFarm(farm.id)}
                    />
                    <span className="truncate">{farm.name}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border p-4 flex flex-col gap-2">
        <Button
          onClick={onOptimize}
          disabled={isOptimizing}
          className="w-full h-10 bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-sm"
        >
          {isOptimizing ? (
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              Optimizing...
            </span>
          ) : (
            "Optimize Routes"
          )}
        </Button>
        {isOptimized && (
          <Button
            onClick={onReset}
            variant="outline"
            className="w-full h-9 text-xs border-border text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3 mr-1.5" />
            Reset
          </Button>
        )}
      </div>
    </div>
  )
}
