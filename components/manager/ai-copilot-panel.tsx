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
  const [drafting, setDrafting] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const [draft, setDraft] = React.useState<ReviewAssistDraft | null>(null);
  const [preDraftComment, setPreDraftComment] = React.useState<string | null>(null);
  const [align, setAlign] = React.useState<ReviewAssistAlign | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Reset AI results when the employee or month changes (render-time adjustment).
  const [resetKey, setResetKey] = React.useState(`${employeeId}|${reviewMonth}`);
  const currentKey = `${employeeId}|${reviewMonth}`;
  if (resetKey !== currentKey) {
    setResetKey(currentKey);
    setDraft(null);
    setAlign(null);
    setError(null);
    setPreDraftComment(null);
  }

  const draftWithGemini = async () => {
    if (roughNotes.trim().length < 5) {
      setError("Add a few shorthand notes first — even one short line helps Gemini draft specific feedback.");
      return;
    }
    setDrafting(true);
    setError(null);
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
      if (!result.suggestedComment.trim()) throw new Error("Gemini returned an empty draft. Try with more specific notes.");
      setPreDraftComment(comment);
      setDraft(result);
      onCommentChange(result.suggestedComment);
      onDraftUsed?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gemini could not draft feedback right now. Write the note directly below.");
    } finally {
      setDrafting(false);
    }
  };

  const checkAlignment = async () => {
    if (comment.trim().length < 10) {
      setAlign({
        aligned: false,
        confidence: "low",
        warning: "Write at least a sentence of feedback first so alignment can be checked.",
        suggestedAddition: null,
        source: "fallback",
      });
      return;
    }
    setChecking(true);
    setError(null);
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
      setError(e instanceof Error ? e.message : "Alignment check failed. Review the scores and note manually before saving.");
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

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="rough-notes">
          Rough notes <span className="font-normal text-muted-foreground">(optional — for Gemini)</span>
        </Label>
        <Textarea
          id="rough-notes"
          value={roughNotes}
          onChange={(e) => onRoughNotesChange(e.target.value)}
          disabled={disabled || drafting}
          rows={2}
          placeholder="e.g. late to 2 morning dispatches, excellent cold-room calibration, helped Deepak with the new route…"
          className="resize-y"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={draftWithGemini}
            disabled={disabled || drafting || checking}
          >
            {drafting ? (
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
            ) : (
              <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} />
            )}
            Draft with Gemini
          </Button>
          <span className="text-xs text-muted-foreground">
            Uses {employeeName.split(" ")[0]}’s recent scores as context.
          </span>
        </div>
      </div>

      {draft ? (
        <div className="rounded-lg border border-primary/25 bg-primary/5 px-3.5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-4 text-primary" />
              AI draft inserted — review and edit before saving
            </span>
            {sourceBadge(draft.source)}
            <Badge variant="outline" className="capitalize text-[0.68rem]">
              {draft.tone}
            </Badge>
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
          <Button type="button" variant="ghost" size="sm" className="mt-2 -ml-2 h-7" onClick={undoDraft}>
            Undo draft
          </Button>
        </div>
      ) : null}

      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="review-comment">Written feedback</Label>
          <span
            className={cn(
              "font-mono text-[0.68rem] tabular-nums",
              comment.trim().length >= 10 ? "text-muted-foreground" : "text-score-watch",
            )}
          >
            {comment.trim().length} / 10 min chars
          </span>
        </div>
        <Textarea
          id="review-comment"
          value={comment}
          onChange={(e) => onCommentChange(e.target.value)}
          disabled={disabled}
          rows={5}
          maxLength={2000}
          placeholder="Specific feedback Priya can stand behind: what happened, what it meant for the team, and what to do next…"
          className="resize-y leading-relaxed"
          aria-describedby="comment-hint"
        />
        <p id="comment-hint" className="text-xs text-muted-foreground">
          This is what {employeeName.split(" ")[0]} will read. Name concrete work, not general praise.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-score-critical/30 bg-score-critical/10 px-3.5 py-2.5 text-sm text-score-critical">
          {error}
        </p>
      ) : null}

      <div className="grid gap-2.5">
        <div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={checkAlignment}
            disabled={disabled || checking || drafting}
          >
            {checking ? (
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
            ) : (
              <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} />
            )}
            Check score–comment alignment
          </Button>
        </div>

        {align ? (
          align.aligned ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-score-exceptional/30 bg-score-exceptional/10 px-3.5 py-3 text-sm"
            >
              <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="mt-0.5 size-4 shrink-0 text-score-exceptional" />
              <div>
                <p className="font-medium text-foreground">Scores and feedback are aligned.</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Confidence: {align.confidence} · {align.source === "fallback" ? "Offline check" : "Gemini check"}
                </p>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="rounded-lg border border-score-watch/35 bg-score-watch/10 px-3.5 py-3 text-sm"
            >
              <p className="flex items-start gap-2">
                <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} className="mt-0.5 size-4 shrink-0 text-score-watch" />
                <span className="font-medium text-foreground">
                  Hold on — the note and scores do not quite match.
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
    </div>
  );
}
