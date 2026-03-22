"use client";

import { useEffect, useState } from "react";
import {
  Save,
  User,
  CreditCard,
  CheckCircle2,
  Loader2,
  X,
  Plus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, OdProfile } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY","DC",
];

const SPECIALTY_OPTIONS = [
  "General Optometry",
  "Pediatric Optometry",
  "Contact Lenses",
  "Low Vision",
  "Sports Vision",
  "Ocular Disease",
  "Glaucoma",
  "Dry Eye",
  "Myopia Management",
  "Vision Therapy",
];

export default function OdSettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [odProfile, setOdProfile] = useState<OdProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Profile form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  // OD Profile form
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licensedStates, setLicensedStates] = useState<string[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [hourlyRateMin, setHourlyRateMin] = useState("");
  const [hourlyRateMax, setHourlyRateMax] = useState("");
  const [bio, setBio] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");

  // State/specialty adding
  const [newState, setNewState] = useState("");
  const [newSpecialty, setNewSpecialty] = useState("");

  useEffect(() => {
    async function loadSettings() {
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

      if (profileData) {
        const p = profileData as Profile;
        setProfile(p);
        setFullName(p.full_name || "");
        setPhone(p.phone || "");
      }

      // Fetch OD profile
      const { data: odData } = await supabase
        .from("od_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (odData) {
        const od = odData as OdProfile;
        setOdProfile(od);
        setLicenseNumber(od.license_number || "");
        setLicensedStates(od.licensed_states || []);
        setSpecialties(od.specialties || []);
        setHourlyRateMin(od.hourly_rate_min?.toString() || "");
        setHourlyRateMax(od.hourly_rate_max?.toString() || "");
        setBio(od.bio || "");
        setYearsExperience(od.years_experience?.toString() || "");
      }

      setLoading(false);
    }

    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSaved(false);

    const supabase = createClient();

    // Update profiles table
    await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        phone: phone || null,
      })
      .eq("id", profile.id);

    // Update od_profiles table
    if (odProfile) {
      await supabase
        .from("od_profiles")
        .update({
          license_number: licenseNumber,
          licensed_states: licensedStates,
          specialties,
          hourly_rate_min: hourlyRateMin ? parseFloat(hourlyRateMin) : 0,
          hourly_rate_max: hourlyRateMax ? parseFloat(hourlyRateMax) : 0,
          bio: bio || null,
          years_experience: yearsExperience ? parseInt(yearsExperience) : 0,
        })
        .eq("id", odProfile.id);
    }

    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 3000);
  };

  const addState = () => {
    const state = newState.toUpperCase().trim();
    if (state && US_STATES.includes(state) && !licensedStates.includes(state)) {
      setLicensedStates((prev) => [...prev, state].sort());
      setNewState("");
    }
  };

  const removeState = (state: string) => {
    setLicensedStates((prev) => prev.filter((s) => s !== state));
  };

  const toggleSpecialty = (specialty: string) => {
    setSpecialties((prev) =>
      prev.includes(specialty)
        ? prev.filter((s) => s !== specialty)
        : [...prev, specialty]
    );
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your professional profile and preferences.
        </p>
      </div>

      <div className="max-w-3xl space-y-8">
        {/* Professional Profile Form */}
        <Card>
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <User className="size-4 text-emerald-600" />
              <CardTitle className="text-base font-semibold">
                Professional Profile
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="full-name">Full Name</Label>
                  <Input
                    id="full-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Jane Smith"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="license-number">License Number</Label>
                  <Input
                    id="license-number"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="OPT-12345"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="years-experience">Years of Experience</Label>
                  <Input
                    id="years-experience"
                    type="number"
                    min="0"
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    placeholder="5"
                  />
                </div>
              </div>

              {/* Licensed States */}
              <div className="space-y-2">
                <Label>Licensed States</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={newState}
                    onChange={(e) => setNewState(e.target.value)}
                    placeholder="e.g. CA"
                    maxLength={2}
                    className="w-24"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addState();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addState}
                  >
                    <Plus className="size-3.5" />
                    Add
                  </Button>
                </div>
                {licensedStates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {licensedStates.map((state) => (
                      <Badge
                        key={state}
                        variant="secondary"
                        className="flex items-center gap-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                      >
                        {state}
                        <button
                          type="button"
                          onClick={() => removeState(state)}
                          className="ml-0.5 rounded-full p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Specialties */}
              <div className="space-y-2">
                <Label>Specialties</Label>
                <div className="flex flex-wrap gap-2">
                  {SPECIALTY_OPTIONS.map((specialty) => {
                    const isSelected = specialties.includes(specialty);
                    return (
                      <button
                        key={specialty}
                        type="button"
                        onClick={() => toggleSpecialty(specialty)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          isSelected
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                            : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {isSelected && (
                          <CheckCircle2 className="mr-1 inline size-3" />
                        )}
                        {specialty}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rate Range */}
              <div className="space-y-2">
                <Label>Hourly Rate Range ($/hr)</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Minimum</span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={hourlyRateMin}
                      onChange={(e) => setHourlyRateMin(e.target.value)}
                      placeholder="65.00"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Maximum</span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={hourlyRateMax}
                      onChange={(e) => setHourlyRateMax(e.target.value)}
                      placeholder="120.00"
                    />
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell clinics about your experience, interests, and practice style..."
                  rows={4}
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : saved ? (
                    <CheckCircle2 className="size-4" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {saved ? "Saved" : "Save Changes"}
                </Button>
                {saved && (
                  <span className="text-sm text-emerald-600">
                    Changes saved successfully
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Payout Setup */}
        <Card>
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-emerald-600" />
              <CardTitle className="text-base font-semibold">
                Payout Setup
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="rounded-lg border border-dashed p-6 text-center">
              <CreditCard className="mx-auto mb-3 size-10 text-muted-foreground/40" />
              <p className="text-sm font-medium">
                Connect your Stripe account to receive payouts
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                You&#39;ll receive payments directly to your bank account after
                completing shifts.
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  alert(
                    "Stripe Connect integration coming soon! This will allow you to set up direct payouts to your bank account."
                  );
                }}
              >
                <CreditCard className="size-4" />
                Connect with Stripe
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
