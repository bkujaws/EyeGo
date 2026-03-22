"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  CalendarDays,
  Save,
  CheckCircle2,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIME_SLOTS = [
  { id: "morning", label: "Morning", time: "8:00 AM - 12:00 PM" },
  { id: "afternoon", label: "Afternoon", time: "12:00 PM - 5:00 PM" },
  { id: "evening", label: "Evening", time: "5:00 PM - 9:00 PM" },
];

interface WeeklyAvailability {
  [day: string]: string[];
}

const STORAGE_KEY = "eyego_od_availability";
const BLACKOUT_KEY = "eyego_od_blackout_dates";

export default function AvailabilityPage() {
  const [availability, setAvailability] = useState<WeeklyAvailability>({});
  const [blackoutDates, setBlackoutDates] = useState<string[]>([]);
  const [newBlackoutDate, setNewBlackoutDate] = useState("");
  const [saved, setSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const storedAvailability = localStorage.getItem(STORAGE_KEY);
      if (storedAvailability) {
        setAvailability(JSON.parse(storedAvailability));
      }
      const storedBlackouts = localStorage.getItem(BLACKOUT_KEY);
      if (storedBlackouts) {
        setBlackoutDates(JSON.parse(storedBlackouts));
      }
    } catch {
      // Ignore parse errors
    }
    setLoaded(true);
  }, []);

  const toggleSlot = (day: string, slotId: string) => {
    setAvailability((prev) => {
      const daySlots = prev[day] || [];
      const updated = daySlots.includes(slotId)
        ? daySlots.filter((s) => s !== slotId)
        : [...daySlots, slotId];
      return { ...prev, [day]: updated };
    });
    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(availability));
    localStorage.setItem(BLACKOUT_KEY, JSON.stringify(blackoutDates));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const addBlackoutDate = () => {
    if (!newBlackoutDate || blackoutDates.includes(newBlackoutDate)) return;
    const updated = [...blackoutDates, newBlackoutDate].sort();
    setBlackoutDates(updated);
    setNewBlackoutDate("");
    setSaved(false);
  };

  const removeBlackoutDate = (date: string) => {
    setBlackoutDates((prev) => prev.filter((d) => d !== date));
    setSaved(false);
  };

  const totalSlots = DAYS.reduce(
    (sum, day) => sum + (availability[day]?.length || 0),
    0
  );

  if (!loaded) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading availability...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Availability
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set your weekly availability and blackout dates.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="text-sm text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="size-4" />
              Saved
            </span>
          )}
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={handleSave}
          >
            <Save className="size-4" />
            Save Changes
          </Button>
        </div>
      </div>

      <div className="max-w-4xl space-y-6">
        {/* Weekly Grid */}
        <Card>
          <CardHeader className="px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-emerald-600" />
                <CardTitle className="text-base font-semibold">
                  Weekly Schedule
                </CardTitle>
              </div>
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
                {totalSlots} slot{totalSlots !== 1 ? "s" : ""} selected
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {/* Desktop Grid */}
            <div className="hidden sm:block">
              <div className="grid grid-cols-8 gap-2">
                {/* Header row */}
                <div />
                {DAYS.map((day) => (
                  <div
                    key={day}
                    className="text-center text-xs font-medium text-muted-foreground"
                  >
                    {day.slice(0, 3)}
                  </div>
                ))}

                {/* Slot rows */}
                {TIME_SLOTS.map((slot) => (
                  <>
                    <div
                      key={`label-${slot.id}`}
                      className="flex items-center text-xs font-medium text-muted-foreground"
                    >
                      <div>
                        <p>{slot.label}</p>
                        <p className="text-[10px] text-muted-foreground/60">
                          {slot.time}
                        </p>
                      </div>
                    </div>
                    {DAYS.map((day) => {
                      const isActive = availability[day]?.includes(slot.id);
                      return (
                        <button
                          key={`${day}-${slot.id}`}
                          onClick={() => toggleSlot(day, slot.id)}
                          className={cn(
                            "flex items-center justify-center rounded-lg border-2 py-3 transition-all",
                            isActive
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                              : "border-transparent bg-muted/30 text-muted-foreground/40 hover:bg-muted hover:text-muted-foreground"
                          )}
                        >
                          {isActive ? (
                            <CheckCircle2 className="size-4" />
                          ) : (
                            <Plus className="size-4" />
                          )}
                        </button>
                      );
                    })}
                  </>
                ))}
              </div>
            </div>

            {/* Mobile Grid */}
            <div className="sm:hidden space-y-4">
              {DAYS.map((day) => (
                <div key={day}>
                  <p className="mb-2 text-sm font-medium">{day}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const isActive = availability[day]?.includes(slot.id);
                      return (
                        <button
                          key={`${day}-${slot.id}`}
                          onClick={() => toggleSlot(day, slot.id)}
                          className={cn(
                            "rounded-lg border-2 px-2 py-2 text-xs font-medium transition-all",
                            isActive
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                              : "border-transparent bg-muted/30 text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <Separator className="my-4" />
            <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-3">
              <CalendarDays className="mt-0.5 size-4 text-muted-foreground" />
              <div className="text-xs text-muted-foreground">
                <p className="font-medium text-foreground">How it works</p>
                <p className="mt-0.5">
                  Select the time slots when you&#39;re available to work. Clinics
                  can see your general availability when considering you for
                  shifts. This is stored locally for now.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Blackout Dates */}
        <Card>
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <X className="size-4 text-red-500" />
              <CardTitle className="text-base font-semibold">
                Blackout Dates
              </CardTitle>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Add specific dates when you are not available.
            </p>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="flex items-end gap-3 mb-4">
              <div className="flex-1 space-y-2">
                <Label htmlFor="blackout-date">Add Date</Label>
                <Input
                  id="blackout-date"
                  type="date"
                  value={newBlackoutDate}
                  onChange={(e) => setNewBlackoutDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <Button
                variant="outline"
                onClick={addBlackoutDate}
                disabled={!newBlackoutDate}
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>

            {blackoutDates.length === 0 ? (
              <div className="flex flex-col items-center py-6 text-center">
                <CalendarDays className="mb-2 size-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">
                  No blackout dates added
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {blackoutDates.map((date) => (
                  <Badge
                    key={date}
                    variant="secondary"
                    className="flex items-center gap-1.5 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400"
                  >
                    {format(new Date(date + "T00:00:00"), "MMM d, yyyy")}
                    <button
                      onClick={() => removeBlackoutDate(date)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-red-100 dark:hover:bg-red-900/30"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
