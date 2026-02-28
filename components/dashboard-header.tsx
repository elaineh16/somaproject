"use client"

import { Leaf, Signal } from "lucide-react"

export function DashboardHeader() {
  return (
    <header className="flex h-12 items-center justify-between border-b border-border bg-card px-4">
      <div className="flex items-center gap-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
          <Leaf className="h-4 w-4 text-primary" />
        </div>
        <div className="flex items-center gap-2">
          <h1 className="text-sm font-bold text-foreground tracking-tight">CashewRoute</h1>
          <span className="hidden sm:inline-block rounded bg-secondary px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">
            v2.4
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-2 text-[10px] text-muted-foreground">
          <Signal className="h-3 w-3 text-primary" />
          <span>Engine Online</span>
        </div>
        <div className="flex items-center gap-2 rounded-md bg-secondary px-2.5 py-1">
          <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-[10px] font-medium text-foreground">Live</span>
        </div>
      </div>
    </header>
  )
}
