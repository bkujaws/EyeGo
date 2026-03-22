"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowLeft,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Video,
  Star,
  CheckCircle2,
  XCircle,
  Loader2,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Shift, ShiftClaim, Profile, Review } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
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

export default function ShiftDetailPage() {
  const params = useParams();
  const router = useRouter();
  const shiftId = params.id as string;

  const [shift, setShift] = useState<Shift | null>(null);
  const [claims, setClaims] = useState<ShiftClaim[]>([]);
  const [existingReview, setExistingReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function loadShift() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch shift
      const { data: shiftData } = await supabase
        .from("shifts")
        .select(
          "*, assigned_od:profiles!shifts_assigned_od_id_fkey(id, full_name, avatar_url, phone)"
        )
        .eq("id", shiftId)
        .single();

      if (shiftData) {
        setShift(shiftData as Shift);

        // Fetch claims if open
        if (shiftData.status === "open") {
          const { data: claimsData } = await supabase
            .from("shift_claims")
            .select(
              "*, od_profile:profiles!shift_claims_od_id_fkey(id, full_name, avatar_url)"
            )
            .eq("shift_id", shiftId)
            .eq("status", "pending");

          setClaims((claimsData || []) as ShiftClaim[]);
        }

        // Check for existing review
        if (shiftData.status === "completed" && shiftData.assigned_od_id) {
          const { data: reviewData } = await supabase
            .from("reviews")
            .select("*")
            .eq("shift_id", shiftId)
            .eq("reviewer_id", user.id)
            .maybeSingle();

          if (reviewData) {
            setExistingReview(reviewData as Review);
          }
        }
      }

      setLoading(false);
    }

    loadShift();
  }, [shiftId]);

  const handleAcceptClaim = async (claimId: string, odId: string) => {
    setActionLoading(claimId);
    const supabase = createClient();

    // Accept this claim
    await supabase
      .from("shift_claims")
      .update({ status: "accepted" })
      .eq("id", claimId);

    // Reject other pending claims
    await supabase
      .from("shift_claims")
      .update({ status: "rejected" })
      .eq("shift_id", shiftId)
      .neq("id", claimId)
      .eq("status", "pending");

    // Update shift
    await supabase
      .from("shifts")
      .update({ status: "claimed", assigned_od_id: odId })
      .eq("id", shiftId);

    setActionLoading(null);
    // Reload by navigating
    router.refresh();
    window.location.reload();
  };

  const handleRejectClaim = async (claimId: string) => {
    setActionLoading(claimId);
    const supabase = createClient();

    await supabase
      .from("shift_claims")
      .update({ status: "rejected" })
      .eq("id", claimId);

    setClaims((prev) => prev.filter((c) => c.id !== claimId));
    setActionLoading(null);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shift?.assigned_od_id) return;
    setSubmittingReview(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("reviews")
      .insert({
        shift_id: shiftId,
        reviewer_id: user.id,
        reviewee_id: shift.assigned_od_id,
        rating: reviewRating,
        comment: reviewComment || null,
      })
      .select()
      .single();

    if (!error && data) {
      setExistingReview(data as Review);
    }
    setSubmittingReview(false);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">
            Loading shift details...
          </p>
        </div>
      </div>
    );
  }

  if (!shift) {
    return (
      <div className="flex h-full flex-col items-center justify-center">
        <p className="text-sm text-muted-foreground">Shift not found.</p>
        <Button
          variant="ghost"
          className="mt-3"
          render={<Link href="/clinic/shifts" />}
        >
          <ArrowLeft className="size-4" />
          Back to Shifts
        </Button>
      </div>
    );
  }

  const assignedOd = shift.assigned_od as Profile | undefined;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        render={<Link href="/clinic/shifts" />}
      >
        <ArrowLeft className="size-4" />
        Back to Shifts
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Shift Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="px-5">
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg font-semibold">
                  Shift Details
                </CardTitle>
                <Badge
                  variant="secondary"
                  className={statusColors[shift.status] || ""}
                >
                  {shift.status.replace("_", " ")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-950/30">
                    <Calendar className="size-4 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Date</p>
                    <p className="text-sm font-medium">
                      {format(
                        new Date(shift.date + "T00:00:00"),
                        "EEEE, MMMM d, yyyy"
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/30">
                    <Clock className="size-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Time</p>
                    <p className="text-sm font-medium">
                      {shift.start_time.slice(0, 5)} -{" "}
                      {shift.end_time.slice(0, 5)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                    <DollarSign className="size-4 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Rate</p>
                    <p className="text-sm font-medium">
                      ${shift.offered_rate}/hr
                    </p>
                  </div>
                </div>
                {shift.notes && (
                  <div className="flex items-start gap-3 sm:col-span-2">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <FileText className="size-4 text-gray-500" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Notes</p>
                      <p className="text-sm">{shift.notes}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pending Claims (Open status) */}
          {shift.status === "open" && (
            <Card>
              <CardHeader className="px-5">
                <CardTitle className="text-base font-semibold">
                  Pending Claims ({claims.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                {claims.length === 0 ? (
                  <div className="flex flex-col items-center py-8 text-center">
                    <User className="mb-2 size-10 text-muted-foreground/30" />
                    <p className="text-sm text-muted-foreground">
                      No ODs have claimed this shift yet.
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground/60">
                      Claims will appear here as ODs express interest.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {claims.map((claim) => {
                      const od = claim.od_profile as Profile | undefined;
                      return (
                        <div
                          key={claim.id}
                          className="flex items-center justify-between rounded-lg border p-3"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar>
                              {od?.avatar_url && (
                                <AvatarImage src={od.avatar_url} />
                              )}
                              <AvatarFallback>
                                {od?.full_name
                                  ?.split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2) || "?"}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">
                                {od?.full_name || "Unknown OD"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Applied{" "}
                                {format(
                                  new Date(claim.created_at),
                                  "MMM d, h:mm a"
                                )}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={actionLoading === claim.id}
                              onClick={() => handleRejectClaim(claim.id)}
                            >
                              {actionLoading === claim.id ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <XCircle className="size-3.5" />
                              )}
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              className="bg-teal-600 hover:bg-teal-700"
                              disabled={actionLoading === claim.id}
                              onClick={() =>
                                handleAcceptClaim(claim.id, claim.od_id)
                              }
                            >
                              {actionLoading === claim.id ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="size-3.5" />
                              )}
                              Accept
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Review Form (Completed status) */}
          {shift.status === "completed" && shift.assigned_od_id && (
            <Card>
              <CardHeader className="px-5">
                <CardTitle className="text-base font-semibold">
                  {existingReview ? "Your Review" : "Leave a Review"}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                {existingReview ? (
                  <div>
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`size-5 ${
                            star <= existingReview.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    {existingReview.comment && (
                      <p className="text-sm text-muted-foreground">
                        {existingReview.comment}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground/60">
                      Reviewed{" "}
                      {format(
                        new Date(existingReview.created_at),
                        "MMM d, yyyy"
                      )}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Rating</Label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className="p-0.5"
                          >
                            <Star
                              className={`size-6 transition-colors ${
                                star <= reviewRating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-gray-200 hover:text-amber-200"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="review-comment">
                        Comment (optional)
                      </Label>
                      <Textarea
                        id="review-comment"
                        placeholder="How was your experience with this OD?"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="bg-teal-600 hover:bg-teal-700"
                      disabled={submittingReview}
                    >
                      {submittingReview && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      Submit Review
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Assigned OD */}
          {(shift.status === "claimed" ||
            shift.status === "in_progress" ||
            shift.status === "completed") &&
            assignedOd && (
              <Card>
                <CardHeader className="px-5">
                  <CardTitle className="text-base font-semibold">
                    Assigned OD
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-5">
                  <div className="flex flex-col items-center text-center">
                    <Avatar size="lg">
                      {assignedOd.avatar_url && (
                        <AvatarImage src={assignedOd.avatar_url} />
                      )}
                      <AvatarFallback>
                        {assignedOd.full_name
                          ?.split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2) || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <p className="mt-3 text-sm font-semibold">
                      {assignedOd.full_name}
                    </p>
                    {assignedOd.phone && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {assignedOd.phone}
                      </p>
                    )}
                  </div>

                  {(shift.status === "claimed" ||
                    shift.status === "in_progress") && (
                    <>
                      <Separator className="my-4" />
                      <Button
                        className="w-full bg-teal-600 hover:bg-teal-700"
                        onClick={() => {
                          // Mock video call
                          alert(
                            "Video room feature coming soon! The video call would launch here."
                          );
                        }}
                      >
                        <Video className="size-4" />
                        Join Video Call
                      </Button>
                      <Button
                        variant="outline"
                        className="mt-2 w-full"
                        render={
                          <Link
                            href={`/clinic/messages?user=${assignedOd.id}`}
                          />
                        }
                      >
                        Send Message
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

          {/* Shift Status Info */}
          <Card>
            <CardHeader className="px-5">
              <CardTitle className="text-base font-semibold">
                Status Info
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 text-sm text-muted-foreground space-y-2">
              <p>
                <span className="font-medium text-foreground">Created:</span>{" "}
                {format(new Date(shift.created_at), "MMM d, yyyy 'at' h:mm a")}
              </p>
              <p>
                <span className="font-medium text-foreground">Status:</span>{" "}
                {shift.status.replace("_", " ").replace(/\b\w/g, (c) =>
                  c.toUpperCase()
                )}
              </p>
              {shift.status === "open" && (
                <p className="text-xs text-muted-foreground/60">
                  This shift is visible to ODs in the marketplace.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
