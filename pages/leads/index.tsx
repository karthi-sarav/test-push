import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  TrendingUp,
  DollarSign,
  Plus,
  BarChart2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeadsTable } from "@/components/leads/LeadsTable";
import { LeadForm } from "@/components/leads/LeadForm";
import type { Lead } from "@/pages/api/leads/index";
import type { LeadsStats } from "@/pages/api/leads/stats";
import type { LeadFormValues } from "@/lib/schemas/leads";

// ── Status / source display helpers ──────────────────────────────────────────

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-amber-100 text-amber-700",
  qualified: "bg-purple-100 text-purple-700",
  proposal: "bg-orange-100 text-orange-700",
  won: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

const sourceLabels: Record<string, string> = {
  website: "Website",
  referral: "Referral",
  cold_call: "Cold Call",
  email: "Email",
  social_media: "Social Media",
  event: "Event",
  other: "Other",
  unknown: "Unknown",
};

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  title,
  value,
  icon: Icon,
  sub,
  loading,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  sub?: string;
  loading?: boolean;
}) {
  return (
    <Card className="border shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {title}
            </p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-2xl font-semibold tracking-tight">{value}</p>
            )}
            {sub && !loading && (
              <p className="text-xs text-muted-foreground">{sub}</p>
            )}
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="size-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Mini bar chart (pure CSS) ─────────────────────────────────────────────────

function MiniBarChart({
  data,
  colorFn,
  labelFn,
}: {
  data: { label: string; count: number }[];
  colorFn?: (label: string) => string;
  labelFn?: (label: string) => string;
}) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="space-y-2">
      {data.map((item) => (
        <div key={item.label} className="flex items-center gap-3">
          <span className="w-24 shrink-0 text-xs text-muted-foreground truncate">
            {labelFn ? labelFn(item.label) : item.label}
          </span>
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${colorFn ? colorFn(item.label) : "bg-primary"}`}
              initial={{ width: 0 }}
              animate={{ width: `${(item.count / max) * 100}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
          <span className="w-6 shrink-0 text-right text-xs font-medium tabular-nums">
            {item.count}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Sparkline (leads over time) ───────────────────────────────────────────────

function Sparkline({ data }: { data: { date: string; count: number }[] }) {
  if (!data.length) {
    return (
      <div className="flex h-24 items-center justify-center text-xs text-muted-foreground">
        No data yet
      </div>
    );
  }

  const max = Math.max(...data.map((d) => d.count), 1);
  const width = 400;
  const height = 80;
  const padX = 4;
  const padY = 8;

  const points = data.map((d, i) => {
    const x = padX + (i / Math.max(data.length - 1, 1)) * (width - padX * 2);
    const y = padY + (1 - d.count / max) * (height - padY * 2);
    return `${x},${y}`;
  });

  const polyline = points.join(" ");
  const areaPoints = [
    `${padX},${height - padY}`,
    ...points,
    `${width - padX},${height - padY}`,
  ].join(" ");

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        preserveAspectRatio="none"
        style={{ height: 80 }}
      >
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.25" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={areaPoints} fill="url(#sparkGrad)" />
        <polyline
          points={polyline}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>{data[0]?.date ? new Date(data[0].date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}</span>
        <span>{data[data.length - 1]?.date ? new Date(data[data.length - 1].date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}</span>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const { status } = useSession();
  const router = useRouter();

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?callbackUrl=/leads");
    }
  }, [status, router]);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadsStats | null>(null);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [leadsError, setLeadsError] = useState<string | null>(null);

  // Dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [editLead, setEditLead] = useState<Lead | null>(null);
  const [deleteLead, setDeleteLead] = useState<Lead | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Fetch leads ──────────────────────────────────────────────────────────
  const fetchLeads = useCallback(async () => {
    setLeadsLoading(true);
    setLeadsError(null);
    try {
      const res = await fetch("/api/leads?limit=200");
      const body = await res.json();
      if (body?.error) throw new Error(body.error);
      setLeads(Array.isArray(body?.leads) ? body.leads : []);
    } catch (e) {
      setLeadsError(e instanceof Error ? e.message : "Failed to load leads");
    } finally {
      setLeadsLoading(false);
    }
  }, []);

  // ── Fetch stats ──────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/leads/stats");
      const body = await res.json();
      if (body?.error) throw new Error(body.error);
      setStats(body?.stats ?? null);
    } catch {
      // stats are non-critical; silently fail
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
    fetchStats();
  }, [fetchLeads, fetchStats]);

  // ── Derived stats ────────────────────────────────────────────────────────
  const totalDealValue = leads.reduce((sum, l) => {
    const v = l.deal_value ? parseFloat(l.deal_value) : 0;
    return sum + (isNaN(v) ? 0 : v);
  }, 0);

  const wonLeads = leads.filter((l) => l.status === "won").length;

  // ── Create ───────────────────────────────────────────────────────────────
  const handleCreate = async (values: LeadFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          email: values.email || null,
          source: values.source || null,
          assigned_to: values.assigned_to || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Failed to create lead");
      toast.success("Lead created successfully");
      setCreateOpen(false);
      await Promise.all([fetchLeads(), fetchStats()]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create lead");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Edit ─────────────────────────────────────────────────────────────────
  const handleEdit = async (values: LeadFormValues) => {
    if (!editLead) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/leads/${editLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          email: values.email || null,
          source: values.source || null,
          assigned_to: values.assigned_to || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Failed to update lead");
      toast.success("Lead updated successfully");
      setEditLead(null);
      await Promise.all([fetchLeads(), fetchStats()]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update lead");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteLead) return;
    try {
      const res = await fetch(`/api/leads/${deleteLead.id}`, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Failed to delete lead");
      toast.success("Lead deleted");
      setDeleteLead(null);
      await Promise.all([fetchLeads(), fetchStats()]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete lead");
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

  // Show nothing while session is loading or redirecting
  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="size-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-6">

        {/* Header */}
        <motion.div
          className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
            <p className="text-sm text-muted-foreground">
              Track and manage your sales pipeline
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { fetchLeads(); fetchStats(); }}
              className="gap-1.5"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
              <Plus className="size-4" />
              Add Lead
            </Button>
          </div>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
        >
          <StatCard
            title="Total Leads"
            value={statsLoading ? "—" : (stats?.totalLeads ?? 0)}
            icon={Users}
            loading={statsLoading}
          />
          <StatCard
            title="Won Leads"
            value={leadsLoading ? "—" : wonLeads}
            icon={TrendingUp}
            loading={leadsLoading}
            sub={`of ${leads.length} total`}
          />
          <StatCard
            title="Pipeline Value"
            value={
              leadsLoading
                ? "—"
                : new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(totalDealValue)
            }
            icon={DollarSign}
            loading={leadsLoading}
          />
          <StatCard
            title="Sources"
            value={statsLoading ? "—" : (stats?.bySource.length ?? 0)}
            icon={BarChart2}
            loading={statsLoading}
            sub="active channels"
          />
        </motion.div>

        {/* Tabs: Dashboard + Leads list */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Tabs defaultValue="leads">
            <TabsList className="mb-4">
              <TabsTrigger value="leads">All Leads</TabsTrigger>
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            </TabsList>

            {/* ── Leads list tab ── */}
            <TabsContent value="leads">
              {leadsError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                  {leadsError}
                </div>
              ) : (
                <LeadsTable
                  data={leads}
                  loading={leadsLoading}
                  onEdit={(row) => setEditLead(row)}
                  onDelete={(row) => setDeleteLead(row)}
                />
              )}
            </TabsContent>

            {/* ── Dashboard tab ── */}
            <TabsContent value="dashboard">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                {/* Leads by status */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">Leads by Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {statsLoading ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
                      </div>
                    ) : !stats?.byStatus.length ? (
                      <p className="text-xs text-muted-foreground">No data yet</p>
                    ) : (
                      <div className="space-y-3">
                        <MiniBarChart
                          data={stats.byStatus.map((s) => ({ label: s.status, count: s.count }))}
                          colorFn={(label) => {
                            const map: Record<string, string> = {
                              new: "bg-blue-500",
                              contacted: "bg-amber-500",
                              qualified: "bg-purple-500",
                              proposal: "bg-orange-500",
                              won: "bg-green-500",
                              lost: "bg-red-400",
                            };
                            return map[label] ?? "bg-primary";
                          }}
                          labelFn={(label) =>
                            label.charAt(0).toUpperCase() + label.slice(1)
                          }
                        />
                        <div className="flex flex-wrap gap-2 pt-1">
                          {stats.byStatus.map((s) => (
                            <span
                              key={s.status}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[s.status] ?? "bg-muted text-muted-foreground"}`}
                            >
                              {s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                              <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[10px]">
                                {s.count}
                              </Badge>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Leads by source */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">Leads by Source</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {statsLoading ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
                      </div>
                    ) : !stats?.bySource.length ? (
                      <p className="text-xs text-muted-foreground">No data yet</p>
                    ) : (
                      <MiniBarChart
                        data={stats.bySource.map((s) => ({ label: s.source, count: s.count }))}
                        labelFn={(label) => sourceLabels[label] ?? label}
                      />
                    )}
                  </CardContent>
                </Card>

                {/* Leads over time */}
                <Card className="border shadow-sm lg:col-span-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Leads Over Time
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        (last 90 days)
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {statsLoading ? (
                      <Skeleton className="h-24 w-full" />
                    ) : (
                      <Sparkline data={stats?.overTime ?? []} />
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>

      {/* ── Create dialog ── */}
      <AnimatePresence>
        {createOpen && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Lead</DialogTitle>
              </DialogHeader>
              <LeadForm
                mode="create"
                onSubmit={handleCreate}
                isSubmitting={isSubmitting}
                onCancel={() => setCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>

      {/* ── Edit dialog ── */}
      <AnimatePresence>
        {editLead && (
          <Dialog open={!!editLead} onOpenChange={(open) => !open && setEditLead(null)}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Lead</DialogTitle>
              </DialogHeader>
              <LeadForm
                mode="edit"
                defaultValues={editLead}
                onSubmit={handleEdit}
                isSubmitting={isSubmitting}
                onCancel={() => setEditLead(null)}
              />
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>

      {/* ── Delete confirm ── */}
      <AlertDialog open={!!deleteLead} onOpenChange={(open) => !open && setDeleteLead(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lead</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteLead?.name}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
