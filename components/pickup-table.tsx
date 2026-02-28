"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Clock, AlertTriangle, XCircle } from "lucide-react"

export interface PickupRequest {
  id: string
  farmer: string
  location: string
  quantity: number
  risk: "low" | "medium" | "high" | "critical"
  deadline: string
  assignedTruck: string | null
  status: "pending" | "assigned" | "in-transit" | "collected"
}

interface PickupTableProps {
  requests?: PickupRequest[]
  isOptimized: boolean
}

const riskConfig = {
  low: {
    class: "bg-[#4ade80]/10 text-[#4ade80] border-[#4ade80]/20",
    icon: CheckCircle2,
  },
  medium: {
    class: "bg-[#fbbf24]/10 text-[#fbbf24] border-[#fbbf24]/20",
    icon: Clock,
  },
  high: {
    class: "bg-[#f97316]/10 text-[#f97316] border-[#f97316]/20",
    icon: AlertTriangle,
  },
  critical: {
    class: "bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/20",
    icon: XCircle,
  },
}

const statusConfig = {
  pending: { class: "bg-muted text-muted-foreground border-border", label: "Pending" },
  assigned: { class: "bg-primary/10 text-primary border-primary/20", label: "Assigned" },
  "in-transit": { class: "bg-chart-4/10 text-chart-4 border-chart-4/20", label: "In Transit" },
  collected: { class: "bg-[#4ade80]/10 text-[#4ade80] border-[#4ade80]/20", label: "Collected" },
}

export function PickupTable({ requests = [], isOptimized }: PickupTableProps) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-foreground">Pickup Requests</h3>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">
            {requests.length} total
          </span>
        </div>
        {isOptimized && (
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1 text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {requests.filter((r) => r.status === "assigned" || r.status === "in-transit").length} assigned
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
              {requests.filter((r) => r.status === "pending").length} pending
            </span>
          </div>
        )}
      </div>

      <div className="overflow-auto max-h-[280px]">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8 px-4">
                Farmer
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8">
                Location
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8 text-right">
                Quantity
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8">
                Risk
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8">
                Deadline
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8">
                Truck
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold h-8">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((request) => {
              const RiskIcon = riskConfig[request.risk].icon
              const status = statusConfig[request.status]

              return (
                <TableRow key={request.id} className="border-border">
                  <TableCell className="px-4 py-2.5">
                    <span className="text-xs font-medium text-foreground">{request.farmer}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">{request.location}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs font-mono font-medium text-foreground">
                      {request.quantity.toLocaleString()} kg
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`${riskConfig[request.risk].class} text-[10px] gap-1 font-medium`}
                    >
                      <RiskIcon className="h-3 w-3" />
                      {request.risk.charAt(0).toUpperCase() + request.risk.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground font-mono">{request.deadline}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-mono text-foreground">
                      {request.assignedTruck ?? (
                        <span className="text-muted-foreground/50">--</span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`${status.class} text-[10px] font-medium`}>
                      {status.label}
                    </Badge>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
