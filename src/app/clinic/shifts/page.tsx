"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Plus,
  Calendar,
  Clock,
  DollarSign,
  User,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Clinic, Shift, ShiftStatus, Profile } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const statusColors: Record<string, string> = {
  open: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  claimed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  in_progress:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  completed:
    "bg-gray-100 text-gray-600 dark:bg-gray-800/50 dark:text-gray-400",
  cancelled: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

const tabFilters: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "claimed", label: "Claimed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function ShiftsPage() {
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [formDate, setFormDate] = useState("");
  const [formStartTime, setFormStartTime] = useState("08:00");
  const [formEndTime, setFormEndTime] = useState("17:00");
  const [formRate, setFormRate] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const loadShifts = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: clinicData } = await supabase
      .from("clinics")
      .select("*")
      .eq("owner_id", user.id)
      .single();

    if (!clinicData) {
      setLoading(false);
      return;
    }
    setClinic(clinicData as Clinic);

    const { data: shiftData } = await supabase
      .from("shifts")
      .select(
        "*, assigned_od:profiles!shifts_assigned_od_id_fkey(id, full_name, avatar_url)"
      )
      .eq("clinic_id", clinicData.id)
      .order("date", { ascending: false })
      .order("start_time", { ascending: false });

    setShifts((shiftData || []) as Shift[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinic) return;
    setSubmitting(true);

    const supabase = createClient();
    const { error } = await supabase.from("shifts").insert({
      clinic_id: clinic.id,
      date: formDate,
      start_time: formStartTime,
      end_time: formEndTime,
      offered_rate: parseFloat(formRate),
      notes: formNotes || null,
    });

    if (!error) {
      setDialogOpen(false);
      setFormDate("");
      setFormStartTime("08:00");
      setFormEndTime("17:00");
      setFormRate("");
      setFormNotes("");
      await loadShifts();
    }
    setSubmitting(false);
  };

  const filteredShifts =
    activeTab === "all"
      ? shifts
      : shifts.filter((s) => s.status === activeTab);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading shifts...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Shifts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage and post shifts for your clinic.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button className="bg-teal-600 hover:bg-teal-700">
                <Plus className="size-4" />
                Post New Shift
              </Button>
            }
          />
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Post a New Shift</DialogTitle>
              <DialogDescription>
                Fill in the details for the shift you want to post.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateShift}>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="shift-date">Date</Label>
                  <Input
                    id="shift-date"
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="shift-start">Start Time</Label>
                    <Input
                      id="shift-start"
                      type="time"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shift-end">End Time</Label>
                    <Input
                      id="shift-end"
                      type="time"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shift-rate">Offered Rate ($/hr)</Label>
                  <Input
                    id="shift-rate"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 85.00"
                    value={formRate}
                    onChange={(e) => setFormRate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shift-notes">Notes (optional)</Label>
                  <Textarea
                    id="shift-notes"
                    placeholder="Any special requirements or notes..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter className="mt-4">
                <Button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700"
                  disabled={submitting}
                >
                  {submitting && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  Post Shift
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tab Filters */}
      <Tabs
        defaultValue="all"
        onValueChange={(val) => setActiveTab(val as string)}
      >
        <TabsList variant="line" className="mb-6">
          {tabFilters.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              {tab.value !== "all" && (
                <span className="ml-1 text-xs text-muted-foreground">
                  (
                  {
                    shifts.filter((s) =>
                      tab.value === "all" ? true : s.status === tab.value
                    ).length
                  }
                  )
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Shift Cards */}
        {tabFilters.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            {filteredShifts.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <Calendar className="mb-3 size-12 text-muted-foreground/30" />
                <p className="text-sm font-medium text-muted-foreground">
                  No {tab.value === "all" ? "" : tab.label.toLowerCase() + " "}
                  shifts found
                </p>
                <p className="mt-1 text-xs text-muted-foreground/70">
                  {tab.value === "all"
                    ? "Post your first shift to get started."
                    : `You don't have any ${tab.label.toLowerCase()} shifts.`}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredShifts.map((shift) => (
                  <Link
                    key={shift.id}
                    href={`/clinic/shifts/${shift.id}`}
                    className="block"
                  >
                    <Card className="transition-shadow hover:shadow-md">
                      <CardContent className="px-4 pt-4 pb-4">
                        <div className="mb-3 flex items-start justify-between">
                          <div>
                            <p className="text-sm font-semibold">
                              {format(
                                new Date(shift.date + "T00:00:00"),
                                "EEEE, MMM d, yyyy"
                              )}
                            </p>
                          </div>
                          <Badge
                            variant="secondary"
                            className={statusColors[shift.status] || ""}
                          >
                            {shift.status.replace("_", " ")}
                          </Badge>
                        </div>

                        <div className="space-y-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Clock className="size-3.5" />
                            <span>
                              {shift.start_time.slice(0, 5)} -{" "}
                              {shift.end_time.slice(0, 5)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className="size-3.5" />
                            <span>${shift.offered_rate}/hr</span>
                          </div>
                          {shift.assigned_od ? (
                            <div className="flex items-center gap-2">
                              <User className="size-3.5" />
                              <div className="flex items-center gap-1.5">
                                <Avatar size="sm">
                                  {(shift.assigned_od as Profile)
                                    .avatar_url && (
                                    <AvatarImage
                                      src={
                                        (shift.assigned_od as Profile)
                                          .avatar_url!
                                      }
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
                                <span>
                                  {(shift.assigned_od as Profile).full_name}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <User className="size-3.5" />
                              <span className="italic">No OD assigned</span>
                            </div>
                          )}
                        </div>

                        {shift.notes && (
                          <p className="mt-3 line-clamp-2 text-xs text-muted-foreground/70">
                            {shift.notes}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
