"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
  Loader2,
  MapPin,
  Building2,
  MessageSquare,
  Phone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Shift, Clinic, Review } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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
};

export default function OdShiftDetailPage() {
  const params = useParams();
  const shiftId = params.id as string;

  const [shift, setShift] = useState<ShiftWithClinic | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [existingReview, setExistingReview] = useState<Review | null>(null);
  const [hasClaimed, setHasClaimed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [isPreferred, setIsPreferred] = useState(false);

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
      setCurrentUserId(user.id);

      // Fetch shift with clinic info
      const { data: shiftData } = await supabase
        .from("shifts")
        .select("*, clinic:clinics!shifts_clinic_id_fkey(*)")
        .eq("id", shiftId)
        .single();

      if (shiftData) {
        const s = shiftData as ShiftWithClinic;
        setShift(s);

        // Check if this OD has already claimed this shift
        const { data: claimData } = await supabase
          .from("shift_claims")
          .select("id")
          .eq("shift_id", shiftId)
          .eq("od_id", user.id)
          .maybeSingle();

        if (claimData) setHasClaimed(true);

        // Check preferred status
        if (s.clinic_id) {
          const { data: prefData } = await supabase
            .from("preferred_ods")
            .select("id")
            .eq("clinic_id", s.clinic_id)
            .eq("od_id", user.id)
            .maybeSingle();

          if (prefData) setIsPreferred(true);
        }

        // Check for existing review (if completed and assigned to this OD)
        if (s.status === "completed" && s.assigned_od_id === user.id) {
          const { data: reviewData } = await supabase
            .from("reviews")
            .select("*")
            .eq("shift_id", shiftId)
            .eq("reviewer_id", user.id)
            .maybeSingle();

          if (reviewData) setExistingReview(reviewData as Review);
        }
      }

      setLoading(false);
    }

    loadShift();
  }, [shiftId]);

  const handleClaimShift = async () => {
    if (!currentUserId) return;
    setClaiming(true);

    const supabase = createClient();
    const { error } = await supabase.from("shift_claims").insert({
      shift_id: shiftId,
      od_id: currentUserId,
      status: "pending",
    });

    if (!error) {
      setHasClaimed(true);
    }
    setClaiming(false);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shift?.clinic?.owner_id || !currentUserId) return;
    setSubmittingReview(true);

    const supabase = createClient();
    const { data, error } = await supabase
      .from("reviews")
      .insert({
        shift_id: shiftId,
        reviewer_id: currentUserId,
        reviewee_id: shift.clinic.owner_id,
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
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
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
          render={<Link href="/od/shifts" />}
        >
          <ArrowLeft className="size-4" />
          Back to Shifts
        </Button>
      </div>
    );
  }

  const isAssignedToMe = shift.assigned_od_id === currentUserId;
  const isClaimedOrActive =
    (shift.status === "claimed" || shift.status === "in_progress") && isAssignedToMe;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        render={<Link href="/od/shifts" />}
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
                <div className="flex items-center gap-2">
                  {isPreferred && (
                    <Badge variant="secondary" className="bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      Preferred
                    </Badge>
                  )}
                  <Badge
                    variant="secondary"
                    className={statusColors[shift.status] || ""}
                  >
                    {shift.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                    <Calendar className="size-4 text-emerald-600" />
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

              {/* Claim button for open shifts */}
              {shift.status === "open" && !hasClaimed && (
                <>
                  <Separator className="my-5" />
                  <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleClaimShift}
                    disabled={claiming}
                  >
                    {claiming && <Loader2 className="size-4 animate-spin" />}
                    Claim This Shift
                  </Button>
                </>
              )}

              {shift.status === "open" && hasClaimed && (
                <>
                  <Separator className="my-5" />
                  <div className="rounded-lg bg-blue-50 px-4 py-3 text-center dark:bg-blue-950/20">
                    <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                      You have claimed this shift. Waiting for clinic approval.
                    </p>
                  </div>
                </>
              )}

              {/* Video button for claimed/active shifts */}
              {isClaimedOrActive && (
                <>
                  <Separator className="my-5" />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => {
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
                      className="flex-1"
                      render={
                        <Link
                          href={`/od/messages?user=${shift.clinic?.owner_id}`}
                        />
                      }
                    >
                      <MessageSquare className="size-4" />
                      Message Clinic
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Review Section (Completed + assigned to me) */}
          {shift.status === "completed" && isAssignedToMe && (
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
                        placeholder="How was your experience at this clinic?"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700"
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

        {/* Clinic Info Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="px-5">
              <CardTitle className="text-base font-semibold">
                Clinic Info
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="flex flex-col items-center text-center">
                <div className="flex size-14 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                  <Building2 className="size-7 text-emerald-600" />
                </div>
                <p className="mt-3 text-sm font-semibold">
                  {shift.clinic?.name || "Clinic"}
                </p>
                {shift.clinic?.address && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3" />
                    {shift.clinic.address}
                  </p>
                )}
                {shift.clinic?.city && (
                  <p className="text-xs text-muted-foreground">
                    {shift.clinic.city}, {shift.clinic.state} {shift.clinic.zip}
                  </p>
                )}
                {shift.clinic?.description && (
                  <>
                    <Separator className="my-3 w-full" />
                    <p className="text-xs text-muted-foreground text-left w-full">
                      {shift.clinic.description}
                    </p>
                  </>
                )}
              </div>

              {isClaimedOrActive && (
                <>
                  <Separator className="my-4" />
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Contact
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      render={
                        <Link href={`/od/messages?user=${shift.clinic?.owner_id}`} />
                      }
                    >
                      <MessageSquare className="size-3.5" />
                      Send Message
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Status Info */}
          <Card>
            <CardHeader className="px-5">
              <CardTitle className="text-base font-semibold">
                Status Info
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 text-sm text-muted-foreground space-y-2">
              <p>
                <span className="font-medium text-foreground">Posted:</span>{" "}
                {format(new Date(shift.created_at), "MMM d, yyyy 'at' h:mm a")}
              </p>
              <p>
                <span className="font-medium text-foreground">Status:</span>{" "}
                {shift.status.replace("_", " ").replace(/\b\w/g, (c) =>
                  c.toUpperCase()
                )}
              </p>
              {hasClaimed && shift.status === "open" && (
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  Your claim is pending review by the clinic.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
