"use client";

import { useEffect, useState } from "react";
import {
  Save,
  Building2,
  CreditCard,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Clinic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";

const subscriptionPlans = [
  {
    id: "trial",
    name: "Trial",
    price: "Free",
    description: "14-day free trial with limited features",
    features: [
      "Post up to 3 shifts/month",
      "Basic OD search",
      "Email support",
    ],
  },
  {
    id: "basic",
    name: "Basic",
    price: "$199/mo",
    description: "Essential features for small practices",
    features: [
      "Unlimited shifts",
      "OD marketplace access",
      "Messaging",
      "Priority support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$399/mo",
    description: "Full suite for growing clinics",
    features: [
      "Everything in Basic",
      "Preferred OD lists",
      "Advanced analytics",
      "Video consultations",
      "Dedicated account manager",
    ],
  },
];

export default function SettingsPage() {
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [description, setDescription] = useState("");
  const [techNotes, setTechNotes] = useState("");

  useEffect(() => {
    async function loadClinic() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("clinics")
        .select("*")
        .eq("owner_id", user.id)
        .single();

      if (data) {
        const c = data as Clinic;
        setClinic(c);
        setName(c.name);
        setAddress(c.address);
        setCity(c.city);
        setState(c.state);
        setZip(c.zip);
        setDescription(c.description || "");
        setTechNotes(c.tech_setup_notes || "");
      }
      setLoading(false);
    }

    loadClinic();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinic) return;
    setSaving(true);
    setSaved(false);

    const supabase = createClient();
    const { error } = await supabase
      .from("clinics")
      .update({
        name,
        address,
        city,
        state,
        zip,
        description: description || null,
        tech_setup_notes: techNotes || null,
      })
      .eq("id", clinic.id);

    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading settings...
          </p>
        </div>
      </div>
    );
  }

  const currentPlan =
    clinic?.subscription_status === "active"
      ? "basic" // default to basic for active
      : clinic?.subscription_status || "trial";

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your clinic profile and subscription.
        </p>
      </div>

      <div className="max-w-3xl space-y-8">
        {/* Clinic Profile Form */}
        <Card>
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-teal-600" />
              <CardTitle className="text-base font-semibold">
                Clinic Profile
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="clinic-name">Clinic Name</Label>
                <Input
                  id="clinic-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinic-address">Address</Label>
                <Input
                  id="clinic-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address"
                />
              </div>

              <div className="grid grid-cols-6 gap-3">
                <div className="col-span-3 space-y-2">
                  <Label htmlFor="clinic-city">City</Label>
                  <Input
                    id="clinic-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="col-span-1 space-y-2">
                  <Label htmlFor="clinic-state">State</Label>
                  <Input
                    id="clinic-state"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    maxLength={2}
                    placeholder="CA"
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="clinic-zip">ZIP</Label>
                  <Input
                    id="clinic-zip"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    maxLength={10}
                    placeholder="90210"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinic-description">Description</Label>
                <Textarea
                  id="clinic-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell ODs about your practice..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinic-tech">
                  Tech / Equipment Notes
                </Label>
                <Textarea
                  id="clinic-tech"
                  value={techNotes}
                  onChange={(e) => setTechNotes(e.target.value)}
                  placeholder="EMR system, equipment, tech setup details..."
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700"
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

        {/* Subscription */}
        <Card>
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-teal-600" />
              <CardTitle className="text-base font-semibold">
                Subscription
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid gap-4 sm:grid-cols-3">
              {subscriptionPlans.map((plan) => {
                const isCurrent = currentPlan === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={cn(
                      "rounded-xl border p-4 transition-all",
                      isCurrent
                        ? "border-teal-300 bg-teal-50/50 ring-1 ring-teal-200 dark:border-teal-800 dark:bg-teal-950/20 dark:ring-teal-900"
                        : "hover:border-muted-foreground/30"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">{plan.name}</h3>
                      {isCurrent && (
                        <Badge className="bg-teal-600 text-[10px]">
                          Current
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xl font-bold">{plan.price}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {plan.description}
                    </p>
                    <Separator className="my-3" />
                    <ul className="space-y-1.5">
                      {plan.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-1.5 text-xs text-muted-foreground"
                        >
                          <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-teal-600" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    {!isCurrent && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4 w-full"
                        onClick={() => {
                          alert(
                            `Upgrade to ${plan.name} plan - payment integration coming soon!`
                          );
                        }}
                      >
                        {plan.id === "trial" ? "Downgrade" : "Upgrade"}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
