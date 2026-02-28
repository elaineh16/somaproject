"use client"

import { TrendingUp, TrendingDown, Package, ShieldCheck, DollarSign, Clock, ArrowRight } from "lucide-react"
import { Progress } from "@/components/ui/progress"

interface ImpactPanelProps {
  isOptimized: boolean
  metrics: {
    totalKg: number
    spoilageAvoided: number
    additionalIncome: number
    avgDeliveryTime: number
    routeEfficiency: number
    farmersServed: number
    totalFarmers: number
  }
  comparison: {
    before: { spoilage: number; time: number; cost: number }
    after: { spoilage: number; time: number; cost: number }
  }
}

export function ImpactPanel({ isOptimized, metrics, comparison }: ImpactPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">Impact Summary</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Post-optimization metrics</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-4">
          {/* Primary KPIs */}
          <div className="rounded-lg border border-border bg-secondary/50 p-3">
            <div className="flex items-center gap-2 mb-3">
              <Package className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-foreground">Total Collection</span>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
              {isOptimized ? metrics.totalKg.toLocaleString() : "---"}
              <span className="text-sm font-normal text-muted-foreground ml-1">kg</span>
            </div>
            {isOptimized && (
              <div className="flex items-center gap-1 mt-1.5">
                <TrendingUp className="h-3 w-3 text-primary" />
                <span className="text-[10px] text-primary font-medium">
                  {metrics.farmersServed}/{metrics.totalFarmers} farmers served
                </span>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-secondary/50 p-3">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-foreground">Spoilage Avoided</span>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
              {isOptimized ? metrics.spoilageAvoided.toLocaleString() : "---"}
              <span className="text-sm font-normal text-muted-foreground ml-1">kg</span>
            </div>
            {isOptimized && (
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-muted-foreground">Prevention Rate</span>
                  <span className="text-[10px] font-mono text-primary font-medium">
                    {Math.round((metrics.spoilageAvoided / metrics.totalKg) * 100)}%
                  </span>
                </div>
                <Progress
                  value={Math.round((metrics.spoilageAvoided / metrics.totalKg) * 100)}
                  className="h-1.5 bg-muted"
                />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-secondary/50 p-3">
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="h-3.5 w-3.5 text-chart-2" />
              <span className="text-xs font-medium text-foreground">Additional Income</span>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
              {isOptimized ? `$${metrics.additionalIncome.toLocaleString()}` : "---"}
            </div>
            {isOptimized && (
              <div className="flex items-center gap-1 mt-1.5">
                <TrendingUp className="h-3 w-3 text-chart-2" />
                <span className="text-[10px] text-chart-2 font-medium">
                  +${Math.round(metrics.additionalIncome / metrics.farmersServed)}/farmer avg
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-secondary/50 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">Avg. Delivery</span>
              </div>
              <div className="text-lg font-bold font-mono text-foreground">
                {isOptimized ? `${metrics.avgDeliveryTime}h` : "--"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-secondary/50 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <TrendingUp className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">Efficiency</span>
              </div>
              <div className="text-lg font-bold font-mono text-foreground">
                {isOptimized ? `${metrics.routeEfficiency}%` : "--"}
              </div>
            </div>
          </div>

          {/* Before vs After */}
          {isOptimized && (
            <div className="rounded-lg border border-border p-3">
              <h3 className="text-xs font-semibold text-foreground mb-3">Before vs After</h3>
              <div className="flex flex-col gap-3">
                <ComparisonRow
                  label="Spoilage Rate"
                  before={`${comparison.before.spoilage}%`}
                  after={`${comparison.after.spoilage}%`}
                  improved
                />
                <ComparisonRow
                  label="Avg. Transit"
                  before={`${comparison.before.time}h`}
                  after={`${comparison.after.time}h`}
                  improved
                />
                <ComparisonRow
                  label="Cost/kg"
                  before={`$${comparison.before.cost.toFixed(2)}`}
                  after={`$${comparison.after.cost.toFixed(2)}`}
                  improved
                />
              </div>
            </div>
          )}

          {!isOptimized && (
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-xs text-muted-foreground">
                Run optimization to see impact metrics and before/after comparison
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ComparisonRow({
  label,
  before,
  after,
  improved,
}: {
  label: string
  before: string
  after: string
  improved: boolean
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-muted-foreground w-20 shrink-0">{label}</span>
      <span className="text-xs font-mono text-muted-foreground/70 line-through">{before}</span>
      <ArrowRight className="h-3 w-3 text-muted-foreground/40 shrink-0" />
      <span className={`text-xs font-mono font-semibold ${improved ? "text-primary" : "text-destructive"}`}>
        {after}
      </span>
      {improved && <TrendingDown className="h-3 w-3 text-primary shrink-0" />}
    </div>
  )
}
