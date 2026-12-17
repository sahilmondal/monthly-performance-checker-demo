"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  Loading03Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  postJson,
  type ReviewAssistAlign,
  type ReviewAssistDraft,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

export type Scores = {
  outputQuality: number;
  attendance: number;
  teamwork: number;
};

function sourceBadge(source?: string) {
  return source === "fallback" ? (
    <Badge variant="outline" className="text-[0.68rem]">
      Draft helper (offline)
    </Badge>
  ) : (
    <Badge variant="secondary" className="text-[0.68rem]">
      <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3" />
      Gemini draft
    </Badge>
  );
}

export function AiCopilotPanel({
  employeeId,
  employeeName,
  reviewMonth,
  scores,
  roughNotes,
  onRoughNotesChange,
  comment,
  onCommentChange,
  onDraftUsed,
  disabled = false,
}: {
  employeeId: string;
  employeeName: string;
  reviewMonth: string;
  scores: Scores;
  roughNotes: string;
  onRoughNotesChange: (v: string) => void;
  comment: string;
  onCommentChange: (v: string) => void;
  onDraftUsed?: () => void;
  disabled?: boolean;
}) {
  const [drafterOpen, setDrafterOpen] = React.useState(false);
  const [drafting, setDrafting] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const [draft, setDraft] = React.useState<ReviewAssistDraft | null>(null);
  const [preDraftComment, setPreDraftComment] = React.useState<string | null>(null);
  const [align, setAlign] = React.useState<ReviewAssistAlign | null>(null);
  const [draftError, setDraftError] = React.useState<string | null>(null);
  const [alignError, setAlignError] = React.useState<string | null>(null);

  // Reset AI results when the employee or month changes (render-time adjustment).
  const [resetKey, setResetKey] = React.useState(`${employeeId}|${reviewMonth}`);
  const currentKey = `${employeeId}|${reviewMonth}`;
  if (resetKey !== currentKey) {
    setResetKey(currentKey);
    setDraft(null);
    setAlign(null);
    setDraftError(null);
    setAlignError(null);
    setPreDraftComment(null);
    setDrafterOpen(false);
  }

  const draftWithGemini = async () => {
    if (roughNotes.trim().length < 5) {
      setDraftError("Add a few shorthand notes first so AI can draft specific feedback.");
      return;
    }
    setDrafting(true);
    setDraftError(null);
    try {
      const data = await postJson<ReviewAssistDraft>("/api/ai/review-assist", {
        action: "draft",
        employeeId,
        reviewMonth,
        scores,
        roughNotes: roughNotes.trim(),
      });
      const result: ReviewAssistDraft = {
        suggestedComment: String(data.suggestedComment ?? ""),
        tone: (["commendation", "balanced", "coaching"].includes(data.tone ?? "")
          ? data.tone
          : "balanced") as ReviewAssistDraft["tone"],
        keyPointsIncluded: Array.isArray(data.keyPointsIncluded) ? data.keyPointsIncluded : [],
        source: data.source === "fallback" ? "fallback" : "gemini",
      };
      if (!result.suggestedComment.trim()) {
        throw new Error("AI returned an empty draft. Try with more specific notes.");
      }
      setPreDraftComment(comment);
      setDraft(result);
      setAlignError(null);
      onCommentChange(result.suggestedComment);
      onDraftUsed?.();
    } catch (e) {
      setDraftError(
        e instanceof Error
          ? e.message
          : "AI could not draft feedback right now. Write the note directly below.",
      );
    } finally {
      setDrafting(false);
    }
  };

  const checkAlignment = async () => {
    if (comment.trim().length < 10) {
      setAlignError(null);
      setAlign({
        aligned: false,
        confidence: "low",
        warning: "Write at least a sentence of feedback first so AI can check alignment.",
        suggestedAddition: null,
        source: "fallback",
      });
      return;
    }
    setChecking(true);
    setAlignError(null);
    try {
      const data = await postJson<ReviewAssistAlign>("/api/ai/review-assist", {
        action: "align_check",
        employeeId,
        reviewMonth,
        scores,
        draftComment: comment.trim(),
      });
      setAlign({
        aligned: Boolean(data.aligned),
        confidence: (["high", "medium", "low"].includes(data.confidence ?? "")
          ? data.confidence
          : "medium") as ReviewAssistAlign["confidence"],
        warning: data.warning ? String(data.warning) : null,
        suggestedAddition: data.suggestedAddition ? String(data.suggestedAddition) : null,
        source: data.source === "fallback" ? "fallback" : "gemini",
      });
    } catch (e) {
      setAlignError(
        e instanceof Error
          ? e.message
          : "AI alignment check failed. Review the scores and note manually before saving.",
      );
    } finally {
      setChecking(false);
    }
  };

  const undoDraft = () => {
    if (preDraftComment !== null) onCommentChange(preDraftComment);
    setDraft(null);
    setPreDraftComment(null);
  };

  const appendSuggestion = () => {
    if (!align?.suggestedAddition) return;
    const addition = align.suggestedAddition.trim();
    onCommentChange(comment.trim() ? `${comment.trim()} ${addition}` : addition);
    setAlign((a) => (a ? { ...a, aligned: true, warning: null, suggestedAddition: null } : a));
  };

  const firstName = employeeName.split(" ")[0];

  return (
    <div className="grid gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="review-comment" className="text-sm font-medium">
          Written feedback
        </Label>
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "font-mono text-[0.7rem] tabular-nums",
              comment.trim().length >= 10 ? "text-muted-foreground" : "text-score-watch",
            )}
          >
            {comment.trim().length} / 10 min chars
          </span>
          <Button
            type="button"
            variant={drafterOpen ? "secondary" : "outline"}
            size="sm"
            onClick={() => setDrafterOpen((v) => !v)}
            disabled={disabled || drafting}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3.5 text-primary" />
            {drafterOpen ? "Hide AI drafter" : "Draft using AI"}
          </Button>
        </div>
      </div>

      {drafterOpen ? (
        <div className="grid gap-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="rough-notes" className="text-xs font-medium text-foreground">
              Shorthand shift notes
            </Label>
            <span className="text-[0.7rem] text-muted-foreground">
              Uses {firstName}’s recent scores for context
            </span>
          </div>
          <Textarea
            id="rough-notes"
            value={roughNotes}
            onChange={(e) => {
              onRoughNotesChange(e.target.value);
              if (draftError) setDraftError(null);
            }}
            disabled={disabled || drafting}
            rows={2}
            aria-invalid={Boolean(draftError)}
            placeholder="e.g. late to 2 morning dispatches, strong cold-room calibration, helped Deepak with route handover…"
            className="resize-y bg-background text-sm"
          />
          {draftError ? (
            <p
              role="alert"
              className="rounded-lg border border-score-critical/30 bg-score-critical/10 px-3 py-2 text-xs text-score-critical"
            >
              {draftError}
            </p>
          ) : null}
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              size="sm"
              onClick={draftWithGemini}
              disabled={disabled || drafting || checking}
            >
              {drafting ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
              ) : (
                <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} />
              )}
              {drafting ? "Drafting with AI…" : "Generate AI draft"}
            </Button>
          </div>
        </div>
      ) : null}

      {draft ? (
        <div className="rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3.5 text-primary" />
                Draft inserted — review and personalize before saving
              </span>
              {sourceBadge(draft.source)}
              <Badge variant="outline" className="text-[0.68rem] capitalize">
                {draft.tone}
              </Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={undoDraft}
            >
              Undo
            </Button>
          </div>
          {draft.keyPointsIncluded?.length ? (
            <ul className="mt-2 grid gap-1 text-xs leading-relaxed text-muted-foreground">
              {draft.keyPointsIncluded.map((point) => (
                <li key={point} className="flex gap-1.5">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                  {point}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-1.5">
        <Textarea
          id="review-comment"
          value={comment}
          onChange={(e) => {
            onCommentChange(e.target.value);
            if (alignError) setAlignError(null);
          }}
          disabled={disabled}
          rows={5}
          maxLength={2000}
          placeholder={`Write specific monthly feedback ${firstName} can act on: what went well, impact on the shift, and one focus for next month…`}
          className="resize-y leading-relaxed"
          aria-describedby="comment-hint"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="comment-hint" className="text-xs text-muted-foreground">
            Visible to {firstName} in their feedback timeline immediately after saving.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={checkAlignment}
            disabled={disabled || checking || drafting}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            {checking ? (
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-3.5 animate-spin" />
            ) : (
              <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3.5 text-primary" />
            )}
            {checking ? "Checking with AI…" : "Check alignment with AI"}
          </Button>
        </div>
      </div>

      {alignError ? (
        <p
          role="alert"
          className="rounded-lg border border-score-critical/30 bg-score-critical/10 px-3.5 py-2.5 text-sm text-score-critical"
        >
          {alignError}
        </p>
      ) : null}

      {align ? (
        align.aligned ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-score-exceptional/30 bg-score-exceptional/10 px-3.5 py-3 text-sm"
          >
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              strokeWidth={2}
              className="mt-0.5 size-4 shrink-0 text-score-exceptional"
            />
            <div>
              <p className="font-medium text-foreground">Scores and feedback are aligned.</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Confidence: {align.confidence} ({align.source === "fallback" ? "Offline check" : "Gemini check"})
              </p>
            </div>
          </div>
        ) : (
          <div
            role="status"
            className="rounded-xl border border-score-watch/35 bg-score-watch/10 px-3.5 py-3 text-sm"
          >
            <p className="flex items-start gap-2">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                strokeWidth={2}
                className="mt-0.5 size-4 shrink-0 text-score-watch"
              />
              <span className="font-medium text-foreground">
                Note and scores may not match.
              </span>
            </p>
            {align.warning ? (
              <p className="mt-1.5 leading-relaxed text-foreground/85">{align.warning}</p>
            ) : null}
            {align.suggestedAddition ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <p className="flex-1 text-xs leading-relaxed text-muted-foreground">
                  Suggested addition: “{align.suggestedAddition}”
                </p>
                <Button type="button" variant="outline" size="sm" onClick={appendSuggestion}>
                  Append suggestion
                </Button>
              </div>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  );
}
