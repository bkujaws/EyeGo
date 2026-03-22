"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Search,
  Calendar,
  Clock,
  DollarSign,
  MapPin,
  Star,
  Building2,
  Loader2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Shift, Clinic } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type ShiftWithClinic = Shift & { clinic?: Clinic };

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
  pending:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
};

export default function OdShiftsPage() {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [availableShifts, setAvailableShifts] = useState<ShiftWithClinic[]>([]);
  const [claimedShifts, setClaimedShifts] = useState<ShiftWithClinic[]>([]);
  const [completedShifts, setCompletedShifts] = useState<ShiftWithClinic[]>([]);
  const [preferredClinicIds, setPreferredClinicIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("available");

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [rateMin, setRateMin] = useState("");
  const [rateMax, setRateMax] = useState("");
  const [preferredOnly, setPreferredOnly] = useState(false);

  const loadShifts = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setCurrentUserId(user.id);

    // Fetch preferred clinic IDs for this OD
    const { data: prefData } = await supabase
      .from("preferred_ods")
      .select("clinic_id")
      .eq("od_id", user.id);

    const prefIds = new Set((prefData || []).map((p) => p.clinic_id));
    setPreferredClinicIds(prefIds);

    // Available shifts (open, not assigned)
    const today = new Date().toISOString().split("T")[0];
    const { data: openShifts } = await supabase
      .from("shifts")
      .select("*, clinic:clinics!shifts_clinic_id_fkey(*)")
      .eq("status", "open")
      .gte("date", today)
      .order("date", { ascending: true })
      .order("start_time", { ascending: true });

    setAvailableShifts((openShifts || []) as ShiftWithClinic[]);

    // Claimed shifts (assigned to this OD, not completed)
    const { data: myClaimedShifts } = await supabase
      .from("shifts")
      .select("*, clinic:clinics!shifts_clinic_id_fkey(*)")
      .eq("assigned_od_id", user.id)
      .in("status", ["claimed", "in_progress"])
      .order("date", { ascending: true });

    setClaimedShifts((myClaimedShifts || []) as ShiftWithClinic[]);

    // Completed shifts
    const { data: myCompletedShifts } = await supabase
      .from("shifts")
      .select("*, clinic:clinics!shifts_clinic_id_fkey(*)")
      .eq("assigned_od_id", user.id)
      .eq("status", "completed")
      .order("date", { ascending: false })
      .limit(20);

    setCompletedShifts((myCompletedShifts || []) as ShiftWithClinic[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  const handleClaimShift = async (shiftId: string) => {
    if (!currentUserId) return;
    setClaimingId(shiftId);

    const supabase = createClient();
    const { error } = await supabase.from("shift_claims").insert({
      shift_id: shiftId,
      od_id: currentUserId,
      status: "pending",
    });

    if (!error) {
      // Remove from available list since we claimed it
      setAvailableShifts((prev) => prev.filter((s) => s.id !== shiftId));
    }
    setClaimingId(null);
  };

  const clearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setStateFilter("");
    setRateMin("");
    setRateMax("");
    setPreferredOnly(false);
  };

  const hasActiveFilters = dateFrom || dateTo || stateFilter || rateMin || rateMax || preferredOnly;

  // Apply filters to available shifts
  const filteredAvailable = availableShifts.filter((shift) => {
    if (dateFrom && shift.date < dateFrom) return false;
    if (dateTo && shift.date > dateTo) return false;
    if (stateFilter && shift.clinic?.state?.toLowerCase() !== stateFilter.toLowerCase())
      return false;
    if (rateMin && shift.offered_rate < parseFloat(rateMin)) return false;
    if (rateMax && shift.offered_rate > parseFloat(rateMax)) return false;
    if (preferredOnly && !preferredClinicIds.has(shift.clinic_id)) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading shifts...
          </p>
        </div>
      </div>
    );
  }

  const renderShiftCard = (shift: ShiftWithClinic, mode: "available" | "claimed" | "completed") => {
    const isPreferred = preferredClinicIds.has(shift.clinic_id);
    return (
      <Link
        key={shift.id}
        href={`/od/shifts/${shift.id}`}
        className="block"
      >
        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="px-4 pt-4 pb-4">
            <div className="mb-3 flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                  <Building2 className="size-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    {shift.clinic?.name || "Clinic"}
                  </p>
                  {shift.clinic?.city && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3" />
                      {shift.clinic.city}, {shift.clinic.state}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {isPreferred && (
                  <Badge variant="secondary" className="bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    Preferred
                  </Badge>
                )}
                {mode !== "available" && (
                  <Badge
                    variant="secondary"
                    className={statusColors[shift.status] || ""}
                  >
                    {shift.status.replace("_", " ")}
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="size-3.5" />
                <span>
                  {format(
                    new Date(shift.date + "T00:00:00"),
                    "EEEE, MMM d, yyyy"
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="size-3.5" />
                <span>
                  {shift.start_time.slice(0, 5)} - {shift.end_time.slice(0, 5)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <DollarSign className="size-3.5" />
                <span className="font-medium text-foreground">
                  ${shift.offered_rate}/hr
                </span>
              </div>
            </div>

            {shift.notes && (
              <p className="mt-3 line-clamp-2 text-xs text-muted-foreground/70">
                {shift.notes}
              </p>
            )}

            {mode === "available" && (
              <Button
                className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700"
                size="sm"
                disabled={claimingId === shift.id}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleClaimShift(shift.id);
                }}
              >
                {claimingId === shift.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                {claimingId === shift.id ? "Claiming..." : "Claim Shift"}
              </Button>
            )}
          </CardContent>
        </Card>
      </Link>
    );
  };

  const EmptyState = ({ message, sub }: { message: string; sub: string }) => (
    <div className="flex flex-col items-center py-16 text-center">
      <Calendar className="mb-3 size-12 text-muted-foreground/30" />
      <p className="text-sm font-medium text-muted-foreground">{message}</p>
      <p className="mt-1 text-xs text-muted-foreground/70">{sub}</p>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Find Shifts
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse and claim available shifts from clinics.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
          className={hasActiveFilters ? "border-emerald-300 text-emerald-700" : ""}
        >
          <SlidersHorizontal className="size-4" />
          Filters
          {hasActiveFilters && (
            <Badge className="ml-1 size-5 items-center justify-center rounded-full bg-emerald-600 p-0 text-[10px]">
              !
            </Badge>
          )}
        </Button>
      </div>

      {/* Filters */}
      {showFilters && (
        <Card className="mb-6">
          <CardContent className="px-4 pt-4 pb-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-2">
                <Label htmlFor="date-from">From Date</Label>
                <Input
                  id="date-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date-to">To Date</Label>
                <Input
                  id="date-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state-filter">State</Label>
                <Input
                  id="state-filter"
                  placeholder="e.g. CA"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  maxLength={2}
                />
              </div>
              <div className="space-y-2">
                <Label>Rate Range ($/hr)</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Min"
                    type="number"
                    value={rateMin}
                    onChange={(e) => setRateMin(e.target.value)}
                  />
                  <Input
                    placeholder="Max"
                    type="number"
                    value={rateMax}
                    onChange={(e) => setRateMax(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-end gap-2">
                <Button
                  variant={preferredOnly ? "default" : "outline"}
                  className={preferredOnly ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                  onClick={() => setPreferredOnly(!preferredOnly)}
                  size="sm"
                >
                  <Star className="size-3.5" />
                  Preferred Only
                </Button>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                  >
                    <X className="size-3.5" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs
        defaultValue="available"
        onValueChange={(val) => setActiveTab(val as string)}
      >
        <TabsList variant="line" className="mb-6">
          <TabsTrigger value="available">
            Available
            <span className="ml-1 text-xs text-muted-foreground">
              ({filteredAvailable.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="claimed">
            My Claimed
            <span className="ml-1 text-xs text-muted-foreground">
              ({claimedShifts.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed
            <span className="ml-1 text-xs text-muted-foreground">
              ({completedShifts.length})
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="available">
          {filteredAvailable.length === 0 ? (
            <EmptyState
              message="No available shifts found"
              sub={hasActiveFilters ? "Try adjusting your filters." : "Check back later for new shift postings."}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAvailable.map((shift) => renderShiftCard(shift, "available"))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="claimed">
          {claimedShifts.length === 0 ? (
            <EmptyState
              message="No claimed shifts"
              sub="Shifts you claim will appear here."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {claimedShifts.map((shift) => renderShiftCard(shift, "claimed"))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completedShifts.length === 0 ? (
            <EmptyState
              message="No completed shifts"
              sub="Your completed shifts will show here."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {completedShifts.map((shift) => renderShiftCard(shift, "completed"))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
