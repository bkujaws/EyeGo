"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Calendar,
  DollarSign,
  Star,
  Heart,
  Search,
  CalendarDays,
  ArrowRight,
  Clock,
  MapPin,
  Building2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, Shift, Clinic } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface DashboardStats {
  upcomingShifts: number;
  totalEarnings: number;
  preferredClinics: number;
  avgRating: number;
}

interface PreferredClinic {
  id: string;
  clinic: Clinic;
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

export default function OdDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    upcomingShifts: 0,
    totalEarnings: 0,
    preferredClinics: 0,
    avgRating: 0,
  });
  const [upcomingShifts, setUpcomingShifts] = useState<(Shift & { clinic?: Clinic })[]>([]);
  const [preferredBy, setPreferredBy] = useState<PreferredClinic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileData) setProfile(profileData as Profile);

      // Fetch all shifts assigned to this OD for stats
      const { data: allShifts } = await supabase
        .from("shifts")
        .select("*, clinic:clinics!shifts_clinic_id_fkey(*)")
        .eq("assigned_od_id", user.id);

      const shifts = (allShifts || []) as (Shift & { clinic?: Clinic })[];
      const completed = shifts.filter((s) => s.status === "completed");
      const today = new Date().toISOString().split("T")[0];
      const upcoming = shifts
        .filter(
          (s) =>
            s.date >= today &&
            s.status !== "cancelled" &&
            s.status !== "completed"
        )
        .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));

      // Mock total earnings based on completed shifts
      const totalEarnings = completed.reduce((sum, s) => {
        const startHour = parseInt(s.start_time.split(":")[0]);
        const endHour = parseInt(s.end_time.split(":")[0]);
        const hours = Math.max(endHour - startHour, 1);
        return sum + hours * s.offered_rate;
      }, 0);

      // Fetch preferred OD entries for this OD
      const { data: preferredData } = await supabase
        .from("preferred_ods")
        .select("*, clinic:clinics!preferred_ods_clinic_id_fkey(*)")
        .eq("od_id", user.id);

      const preferred = (preferredData || []) as PreferredClinic[];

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
        upcomingShifts: upcoming.length,
        totalEarnings: Math.round(totalEarnings),
        preferredClinics: preferred.length,
        avgRating: Math.round(avgRating * 10) / 10,
      });

      setUpcomingShifts(upcoming.slice(0, 5));
      setPreferredBy(preferred);
      setLoading(false);
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Upcoming Shifts",
      value: stats.upcomingShifts,
      icon: Calendar,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "Total Earnings",
      value: stats.totalEarnings > 0 ? `$${stats.totalEarnings.toLocaleString()}` : "$0",
      icon: DollarSign,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      label: "Preferred Clinics",
      value: stats.preferredClinics,
      icon: Heart,
      color: "text-rose-500",
      bg: "bg-rose-50 dark:bg-rose-950/30",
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
          {profile ? `, Dr. ${profile.full_name?.split(" ").pop()}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Here&#39;s an overview of your shifts and activity.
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
                <Button variant="ghost" size="sm" render={<Link href="/od/shifts" />}>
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
                    Browse available shifts in the marketplace
                  </p>
                  <Button
                    size="sm"
                    className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                    render={<Link href="/od/shifts" />}
                  >
                    <Search className="size-3.5" />
                    Browse Shifts
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingShifts.map((shift) => (
                    <Link
                      key={shift.id}
                      href={`/od/shifts/${shift.id}`}
                      className="flex items-center gap-4 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                        <span className="text-[10px] font-medium uppercase text-emerald-600">
                          {format(new Date(shift.date + "T00:00:00"), "MMM")}
                        </span>
                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          {format(new Date(shift.date + "T00:00:00"), "d")}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">
                            {shift.clinic?.name || "Clinic"}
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
                          {shift.clinic?.city && (
                            <span className="flex items-center gap-1">
                              <MapPin className="size-3" />
                              {shift.clinic.city}, {shift.clinic.state}
                            </span>
                          )}
                        </div>
                      </div>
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
                  render={<Link href="/od/shifts" />}
                >
                  <Search className="size-4 text-emerald-600" />
                  <span className="text-xs">Browse Shifts</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto flex-col gap-1.5 py-3"
                  render={<Link href="/od/availability" />}
                >
                  <CalendarDays className="size-4 text-emerald-600" />
                  <span className="text-xs">Availability</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Preferred By */}
          <Card>
            <CardHeader className="px-4 pb-3">
              <CardTitle className="text-base font-semibold">
                Preferred By
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {preferredBy.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <Heart className="mb-2 size-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">
                    No clinics have marked you as preferred yet
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {preferredBy.map((pref) => (
                    <div key={pref.id} className="flex items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                        <Building2 className="size-4 text-emerald-600" />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p className="truncate text-sm font-medium">
                          {pref.clinic?.name || "Clinic"}
                        </p>
                        {pref.clinic?.city && (
                          <p className="truncate text-xs text-muted-foreground">
                            {pref.clinic.city}, {pref.clinic.state}
                          </p>
                        )}
                      </div>
                      <Star className="size-4 text-amber-400 fill-amber-400" />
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
