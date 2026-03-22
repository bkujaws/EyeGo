"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Search,
  Star,
  MapPin,
  Briefcase,
  DollarSign,
  Heart,
  Loader2,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Clinic, OdProfile, Profile, PreferredOd } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

interface OdWithProfile extends OdProfile {
  profile: Profile;
  avgRating: number;
  reviewCount: number;
}

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA",
  "HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
];

export default function OdMarketplace() {
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [ods, setOds] = useState<OdWithProfile[]>([]);
  const [preferredIds, setPreferredIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [togglingPreferred, setTogglingPreferred] = useState<string | null>(null);
  const [selectedOd, setSelectedOd] = useState<OdWithProfile | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [minRate, setMinRate] = useState("");
  const [maxRate, setMaxRate] = useState("");

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Get clinic
      const { data: clinicData } = await supabase
        .from("clinics")
        .select("*")
        .eq("owner_id", user.id)
        .single();

      if (clinicData) {
        setClinic(clinicData as Clinic);

        // Get preferred ODs
        const { data: preferred } = await supabase
          .from("preferred_ods")
          .select("od_id")
          .eq("clinic_id", clinicData.id);

        setPreferredIds(
          new Set((preferred || []).map((p) => p.od_id))
        );
      }

      // Get all OD profiles with user info
      const { data: odProfiles } = await supabase
        .from("od_profiles")
        .select("*, profile:profiles!od_profiles_user_id_fkey(*)");

      // Get all reviews for ratings
      const { data: reviews } = await supabase
        .from("reviews")
        .select("reviewee_id, rating");

      // Build rating map
      const ratingMap: Record<string, { total: number; count: number }> = {};
      (reviews || []).forEach((r) => {
        if (!ratingMap[r.reviewee_id]) {
          ratingMap[r.reviewee_id] = { total: 0, count: 0 };
        }
        ratingMap[r.reviewee_id].total += r.rating;
        ratingMap[r.reviewee_id].count += 1;
      });

      const enriched: OdWithProfile[] = ((odProfiles || []) as (OdProfile & { profile: Profile })[]).map((od) => {
        const ratings = ratingMap[od.user_id];
        return {
          ...od,
          profile: od.profile,
          avgRating: ratings ? Math.round((ratings.total / ratings.count) * 10) / 10 : 0,
          reviewCount: ratings ? ratings.count : 0,
        };
      });

      setOds(enriched);
      setLoading(false);
    }

    loadData();
  }, []);

  const handleTogglePreferred = async (odUserId: string) => {
    if (!clinic) return;
    setTogglingPreferred(odUserId);
    const supabase = createClient();

    if (preferredIds.has(odUserId)) {
      await supabase
        .from("preferred_ods")
        .delete()
        .eq("clinic_id", clinic.id)
        .eq("od_id", odUserId);

      setPreferredIds((prev) => {
        const next = new Set(prev);
        next.delete(odUserId);
        return next;
      });
    } else {
      await supabase.from("preferred_ods").insert({
        clinic_id: clinic.id,
        od_id: odUserId,
      });

      setPreferredIds((prev) => new Set(prev).add(odUserId));
    }
    setTogglingPreferred(null);
  };

  const filteredOds = useMemo(() => {
    return ods.filter((od) => {
      // Search by name
      if (
        searchQuery &&
        !od.profile.full_name
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      // State filter
      if (
        stateFilter &&
        stateFilter !== "all" &&
        !od.licensed_states.includes(stateFilter)
      ) {
        return false;
      }
      // Rate filter
      if (minRate && od.hourly_rate_max < parseFloat(minRate)) return false;
      if (maxRate && od.hourly_rate_min > parseFloat(maxRate)) return false;
      return true;
    });
  }, [ods, searchQuery, stateFilter, minRate, maxRate]);

  const preferredOds = filteredOds.filter((od) =>
    preferredIds.has(od.user_id)
  );
  const otherOds = filteredOds.filter(
    (od) => !preferredIds.has(od.user_id)
  );

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading optometrists...
          </p>
        </div>
      </div>
    );
  }

  function OdCard({ od }: { od: OdWithProfile }) {
    const isPreferred = preferredIds.has(od.user_id);
    return (
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="px-4 pt-4 pb-4">
          <div className="flex items-start justify-between">
            <div
              className="flex items-center gap-3 cursor-pointer"
              onClick={() => setSelectedOd(od)}
            >
              <Avatar size="lg">
                {od.profile.avatar_url && (
                  <AvatarImage src={od.profile.avatar_url} />
                )}
                <AvatarFallback>
                  {od.profile.full_name
                    ?.split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold">
                  {od.profile.full_name}
                </p>
                {od.avgRating > 0 && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    <span className="text-xs text-muted-foreground">
                      {od.avgRating.toFixed(1)} ({od.reviewCount})
                    </span>
                  </div>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => handleTogglePreferred(od.user_id)}
              disabled={togglingPreferred === od.user_id}
            >
              {togglingPreferred === od.user_id ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Heart
                  className={`size-4 ${
                    isPreferred
                      ? "fill-rose-500 text-rose-500"
                      : "text-muted-foreground"
                  }`}
                />
              )}
            </Button>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
            {od.licensed_states.length > 0 && (
              <div className="flex items-center gap-1.5">
                <MapPin className="size-3 shrink-0" />
                <span>{od.licensed_states.join(", ")}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <DollarSign className="size-3 shrink-0" />
              <span>
                ${od.hourly_rate_min} - ${od.hourly_rate_max}/hr
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Briefcase className="size-3 shrink-0" />
              <span>{od.years_experience} years experience</span>
            </div>
          </div>

          {od.specialties.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {od.specialties.slice(0, 3).map((spec) => (
                <Badge key={spec} variant="secondary" className="text-[10px]">
                  {spec}
                </Badge>
              ))}
              {od.specialties.length > 3 && (
                <Badge variant="outline" className="text-[10px]">
                  +{od.specialties.length - 3}
                </Badge>
              )}
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={() => setSelectedOd(od)}
          >
            View Profile
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Find Optometrists
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse and connect with qualified ODs for your shifts.
        </p>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="px-4 pt-4 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label className="text-xs">Search</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="w-full sm:w-36 space-y-1.5">
              <Label className="text-xs">State</Label>
              <Select value={stateFilter} onValueChange={(val) => setStateFilter(val ?? "all")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All states" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All states</SelectItem>
                  {US_STATES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-28 space-y-1.5">
              <Label className="text-xs">Min Rate</Label>
              <Input
                type="number"
                placeholder="$0"
                value={minRate}
                onChange={(e) => setMinRate(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-28 space-y-1.5">
              <Label className="text-xs">Max Rate</Label>
              <Input
                type="number"
                placeholder="$999"
                value={maxRate}
                onChange={(e) => setMaxRate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preferred ODs */}
      {preferredOds.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Heart className="size-4 fill-rose-500 text-rose-500" />
            Preferred ODs ({preferredOds.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {preferredOds.map((od) => (
              <OdCard key={od.id} od={od} />
            ))}
          </div>
          <Separator className="mt-8" />
        </div>
      )}

      {/* All ODs */}
      <div>
        {preferredOds.length > 0 && (
          <h2 className="mb-3 text-sm font-semibold">
            All Optometrists ({otherOds.length})
          </h2>
        )}
        {filteredOds.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Users className="mb-3 size-12 text-muted-foreground/30" />
            <p className="text-sm font-medium text-muted-foreground">
              No optometrists found
            </p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              Try adjusting your search filters.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {(preferredOds.length > 0 ? otherOds : filteredOds).map((od) => (
              <OdCard key={od.id} od={od} />
            ))}
          </div>
        )}
      </div>

      {/* OD Profile Dialog */}
      <Dialog
        open={!!selectedOd}
        onOpenChange={(open) => !open && setSelectedOd(null)}
      >
        {selectedOd && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{selectedOd.profile.full_name}</DialogTitle>
              <DialogDescription>Optometrist Profile</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-4">
                <Avatar size="lg">
                  {selectedOd.profile.avatar_url && (
                    <AvatarImage src={selectedOd.profile.avatar_url} />
                  )}
                  <AvatarFallback>
                    {selectedOd.profile.full_name
                      ?.split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">
                    {selectedOd.profile.full_name}
                  </p>
                  {selectedOd.avgRating > 0 && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-sm text-muted-foreground">
                        {selectedOd.avgRating.toFixed(1)} (
                        {selectedOd.reviewCount} reviews)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Licensed States
                  </p>
                  <p className="mt-0.5">
                    {selectedOd.licensed_states.join(", ") || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Experience
                  </p>
                  <p className="mt-0.5">
                    {selectedOd.years_experience} years
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Rate Range
                  </p>
                  <p className="mt-0.5">
                    ${selectedOd.hourly_rate_min} - $
                    {selectedOd.hourly_rate_max}/hr
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    License #
                  </p>
                  <p className="mt-0.5">
                    {selectedOd.license_number || "Not provided"}
                  </p>
                </div>
              </div>

              {selectedOd.specialties.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1.5">
                    Specialties
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedOd.specialties.map((spec) => (
                      <Badge key={spec} variant="secondary">
                        {spec}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedOd.bio && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Bio
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedOd.bio}
                  </p>
                </div>
              )}

              <Separator />

              <div className="flex gap-2">
                <Button
                  className="flex-1 bg-teal-600 hover:bg-teal-700"
                  onClick={() => {
                    handleTogglePreferred(selectedOd.user_id);
                  }}
                  disabled={togglingPreferred === selectedOd.user_id}
                >
                  {togglingPreferred === selectedOd.user_id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Heart
                      className={`size-4 ${
                        preferredIds.has(selectedOd.user_id)
                          ? "fill-white"
                          : ""
                      }`}
                    />
                  )}
                  {preferredIds.has(selectedOd.user_id)
                    ? "Remove from Preferred"
                    : "Add to Preferred"}
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
