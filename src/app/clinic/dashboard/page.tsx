"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Calendar,
  Users,
  CheckCircle2,
  Star,
  Plus,
  Search,
  Bell,
  ArrowRight,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Clinic, Shift, Notification, Profile } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

interface DashboardStats {
  totalShifts: number;
  activeOds: number;
  completedShifts: number;
  avgRating: number;
}

const statusColors: Record<string, string> = {
  open: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  claimed:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  in_progress:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  completed:
    "bg-gray-100 text-gray-600 dark:bg-gray-800/50 dark:text-gray-400",
  cancelled:
    "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

export default function ClinicDashboard() {
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalShifts: 0,
    activeOds: 0,
    completedShifts: 0,
    avgRating: 0,
  });
  const [upcomingShifts, setUpcomingShifts] = useState<Shift[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch clinic
      const { data: clinicData } = await supabase
        .from("clinics")
        .select("*")
        .eq("owner_id", user.id)
        .single();

      if (clinicData) {
        setClinic(clinicData as Clinic);

        // Fetch shifts for stats
        const { data: shifts } = await supabase
          .from("shifts")
          .select("*")
          .eq("clinic_id", clinicData.id);

        const allShifts = (shifts || []) as Shift[];
        const completed = allShifts.filter((s) => s.status === "completed");
        const activeOdIds = new Set(
          allShifts
            .filter((s) => s.assigned_od_id && s.status !== "cancelled")
            .map((s) => s.assigned_od_id)
        );

        // Fetch avg rating
        const { data: reviews } = await supabase
          .from("reviews")
          .select("rating")
          .eq("reviewee_id", user.id);

        const ratings = (reviews || []).map((r) => r.rating);
        const avgRating =
          ratings.length > 0
            ? ratings.reduce((a, b) => a + b, 0) / ratings.length
            : 0;

        setStats({
          totalShifts: allShifts.length,
          activeOds: activeOdIds.size,
          completedShifts: completed.length,
          avgRating: Math.round(avgRating * 10) / 10,
        });

        // Upcoming shifts
        const today = new Date().toISOString().split("T")[0];
        const { data: upcoming } = await supabase
          .from("shifts")
          .select(
            "*, assigned_od:profiles!shifts_assigned_od_id_fkey(id, full_name, avatar_url)"
          )
          .eq("clinic_id", clinicData.id)
          .gte("date", today)
          .neq("status", "cancelled")
          .order("date", { ascending: true })
          .order("start_time", { ascending: true })
          .limit(5);

        setUpcomingShifts((upcoming || []) as Shift[]);
      }

      // Notifications
      const { data: notifs } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      setNotifications((notifs || []) as Notification[]);
      setLoading(false);
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Shifts",
      value: stats.totalShifts,
      icon: Calendar,
      color: "text-teal-600",
      bg: "bg-teal-50 dark:bg-teal-950/30",
    },
    {
      label: "Active ODs",
      value: stats.activeOds,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      label: "Completed",
      value: stats.completedShifts,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "Avg Rating",
      value: stats.avgRating > 0 ? stats.avgRating.toFixed(1) : "--",
      icon: Star,
      color: "text-amber-500",
      bg: "bg-amber-50 dark:bg-amber-950/30",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back
          {clinic ? `, ${clinic.name}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Here&#39;s what&#39;s happening with your practice today.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="px-4 pt-4 pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold">{stat.value}</p>
                </div>
                <div className={`rounded-lg p-2 ${stat.bg}`}>
                  <stat.icon className={`size-4 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upcoming Shifts */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="px-4 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">
                  Upcoming Shifts
                </CardTitle>
                <Button variant="ghost" size="sm" render={<Link href="/clinic/shifts" />}>
                  View all
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {upcomingShifts.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <Calendar className="mb-3 size-10 text-muted-foreground/40" />
                  <p className="text-sm font-medium text-muted-foreground">
                    No upcoming shifts
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground/70">
                    Post your first shift to get started
                  </p>
                  <Button
                    size="sm"
                    className="mt-4 bg-teal-600 hover:bg-teal-700"
                    render={<Link href="/clinic/shifts" />}
                  >
                    <Plus className="size-3.5" />
                    Post a Shift
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingShifts.map((shift) => (
                    <Link
                      key={shift.id}
                      href={`/clinic/shifts/${shift.id}`}
                      className="flex items-center gap-4 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-950/30">
                        <span className="text-[10px] font-medium uppercase text-teal-600">
                          {format(new Date(shift.date + "T00:00:00"), "MMM")}
                        </span>
                        <span className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                          {format(new Date(shift.date + "T00:00:00"), "d")}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">
                            {format(new Date(shift.date + "T00:00:00"), "EEEE")}
                          </p>
                          <Badge
                            variant="secondary"
                            className={statusColors[shift.status] || ""}
                          >
                            {shift.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {shift.start_time.slice(0, 5)} -{" "}
                            {shift.end_time.slice(0, 5)}
                          </span>
                          <span>${shift.offered_rate}/hr</span>
                        </div>
                      </div>
                      {shift.assigned_od ? (
                        <div className="flex items-center gap-2">
                          <Avatar size="sm">
                            {(shift.assigned_od as Profile).avatar_url && (
                              <AvatarImage
                                src={(shift.assigned_od as Profile).avatar_url!}
                              />
                            )}
                            <AvatarFallback className="text-[10px]">
                              {(shift.assigned_od as Profile).full_name
                                ?.split(" ")
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="hidden text-xs text-muted-foreground sm:block">
                            {(shift.assigned_od as Profile).full_name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground/60">
                          Unassigned
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader className="px-4 pb-3">
              <CardTitle className="text-base font-semibold">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="h-auto flex-col gap-1.5 py-3"
                  render={<Link href="/clinic/shifts" />}
                >
                  <Plus className="size-4 text-teal-600" />
                  <span className="text-xs">Post Shift</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto flex-col gap-1.5 py-3"
                  render={<Link href="/clinic/ods" />}
                >
                  <Search className="size-4 text-teal-600" />
                  <span className="text-xs">Browse ODs</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="px-4 pb-3">
              <CardTitle className="text-base font-semibold">
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <Bell className="mb-2 size-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">
                    No recent activity
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notif) => (
                    <div key={notif.id} className="flex gap-3">
                      <div
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          notif.read ? "bg-muted" : "bg-teal-500"
                        }`}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium leading-snug">
                          {notif.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {notif.message}
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground/60">
                          {format(
                            new Date(notif.created_at),
                            "MMM d, h:mm a"
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
