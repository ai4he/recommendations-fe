"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { introTasks } from "@/data/IntroTasks";
import { Task, useAppStore } from "@/hooks/useAppStore";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

export default function TaskInstructionPage() {
  const router = useRouter();
  // Avoid reading window during render (server) to prevent hydration
  // mismatches. We read params only after the component mounts on the
  // client and render a stable placeholder until then.
  const [mounted, setMounted] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [fromParam, setFromParam] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      if (typeof window !== "undefined") {
        const usp = new URLSearchParams(window.location.search);
        setTaskId(usp.get("id"));
        setFromParam(usp.get("from"));
      }
    } catch {
      // ignore
    }
  }, []);
  // Debugging: log the incoming id and available task ids to help diagnose
  // "Task not found" issues reported by users. Run after storeTasks is defined.
  const addTask = useAppStore((s) => s.addTask);
  // Task feedback is recorded centrally via the store (see submit handler).
  const getTaskReturnPath = useAppStore((s) => s.getTaskReturnPath);
  const storeTasks = useAppStore((s) => s.tasks);
  const recommendedTasks = useAppStore((s) => s.recommendedTasks);
  const recommendedNumIds = new Set((recommendedTasks || []).map((r) => r.task));

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const idsInStore = (storeTasks || []).map((t) => t.id).slice(0, 20);
      console.log("Task page - incoming taskId:", taskId);
      console.log("Task page - first 20 ids in store:", idsInStore);
      console.log("Task page - first 20 intro task ids:", (introTasks as Task[]).slice(0,20).map(t => t.id));
    } catch {
      // ignore
    }
  }, [storeTasks, taskId]);

  const [showFeedback, setShowFeedback] = useState(false);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const [submitted, setSubmitted] = useState(false);
  // Non-intro feedback fields
  const [reasonNonIntro, setReasonNonIntro] = useState<string>("");
  const [fairnessRating, setFairnessRating] = useState<number | null>(null);
  const [recommendationHelpful, setRecommendationHelpful] = useState<number | null>(null);
  const [shouldHaveBeenRecommended, setShouldHaveBeenRecommended] = useState<string>("");
  const [introReason, setIntroReason] = useState<string>("");
  const [introLikelihood, setIntroLikelihood] = useState<string>("");
  // For question 3: freeform text comment
  const [introComment, setIntroComment] = useState<string>("");

  // Completion panel state moved to page 2

  // Locate the task: prefer the dynamic store, fall back to the static intro list.
  // Be permissive: allow matching by the string `id` or by numeric `numId` so
  // both URL forms like `?id=trans_lit` and `?id=123` will resolve correctly.
  const staticTask =
    storeTasks.find((t) => t.id === taskId || String(t.numId) === String(taskId)) ||
    (introTasks as Task[]).find((t) => t.id === taskId || String(t.numId) === String(taskId));

  // While the page is hydrating on the client, render a stable placeholder
  // to match server output and avoid hydration errors. After mount we will
  // have `taskId` and can attempt to resolve the task.
  if (!mounted) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mt-6 p-6 bg-white dark:bg-neutral-900 rounded-md border border-gray-200 dark:border-neutral-700">
          <h2 className="text-2xl font-semibold mb-2">Loading task…</h2>
          <p className="text-sm text-muted-foreground">Preparing task details.</p>
        </div>
      </div>
    );
  }

  if (!staticTask) {
    return <p className="p-6 text-red-500">Task not found</p>;
  }
  // Convert strings to Title Case (handles snake_case and hyphen-case)
  const toTitleCase = (s?: string) => {
    if (!s) return "";
    return s
      .replace(/[_-]+/g, " ")
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  };
  // Completion panel moved to page 2

  return (
    <div className="p-6 max-w-3xl mx-auto">
        {/* Debug banner removed for production */}
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">{`${toTitleCase(staticTask.type)}: ${toTitleCase(staticTask.name)}`}</h1>
      </div>
      {/* Instructions & Submit All moved to page 2 */}
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm text-muted-foreground max-w-xl">{staticTask.description}</p>
        <div className={`flex items-center gap-3 ${staticTask.level === "intro" ? "filter blur-sm opacity-60" : ""}`}>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span className="inline-block max-w-[6ch] overflow-hidden whitespace-nowrap rounded px-1 py-0.5">
              {staticTask.duration ?? "N/A"} min
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium inline-block max-w-[8ch] overflow-hidden whitespace-nowrap rounded px-1 py-0.5">
              ${staticTask.price?.toFixed?.(2) ?? "N/A"}
            </span>
          </div>
          {staticTask.level === "intro" && (
            <span className="sr-only">Time and price are hidden for intro tasks</span>
          )}
        </div>
      </div>
      <div className="mb-4">
        <div className="mt-2 bg-gray-100 dark:bg-neutral-800 p-4 rounded-md border border-gray-200 dark:border-neutral-700">
          <h2 className="font-semibold mb-2">Instructions</h2>
          <p className="text-sm sm:text-base text-muted-foreground">{staticTask.instructions}</p>
        </div>
        <div className="mt-3 border-l-4 border-green-500 dark:border-green-600 pl-4">
          <p className="text-sm sm:text-base italic text-muted-foreground">
            In this experiment we don&apos;t need you to actually do the tasks. But if you would complete this
            task in real life, please click &quot;Proceed&quot; to answer a few questions about your decision
            criteria.
          </p>
        </div>
      </div>

      {!showFeedback ? (
        <div className="mb-6 flex items-center justify-between">
          <Button
            variant="secondary"
            onClick={() => {
              if (typeof window !== "undefined") {
                if (window.history.length > 1) router.back();
                else router.push("/sites/1");
              }
            }}
          >
            Back
          </Button>

          <Button
            variant="success"
            onClick={() => {
              // Only add the task to the store if it's not already present.
              // Previously we always called addTask which could duplicate tasks
              // and lead to multiple entries with the same id being marked
              // completed — causing the completed count to jump unexpectedly.
              if (!storeTasks.find((t) => t.id === (staticTask as Task).id)) {
                addTask(staticTask as Task);
              }
              setShowFeedback(true);
              setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: "smooth" }), 120);
            }}
          >
            Proceed
          </Button>
        </div>
      ) : null}

      {/* Inline feedback form shown after clicking Proceed */}
      {showFeedback && (
        <div ref={feedbackRef} className="mt-6 space-y-4 p-4 border-t border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">Task Feedback</h2>
          {/* Only the intro survey is shown for intro tasks */}

          {staticTask && staticTask.level === "intro" && (
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium"><span className="text-red-600 mr-1">*</span>1. What was the main reason you chose this task?</label>
                <div className="mt-2 flex flex-col gap-2">
                  {[
                    { v: "interest", t: "Interest in the topic" },
                    { v: "type", t: "Task type (e.g., survey, image labeling)" },
                    { v: "difficulty", t: "Perceived difficulty or ease" },
                    { v: "curiosity", t: "Curiosity or random choice" },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setIntroReason(opt.v)}
                      className={`w-full text-left px-2 py-1 rounded-sm text-sm border ${introReason === opt.v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700"}`}
                    >
                      {opt.t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium"><span className="text-red-600 mr-1">*</span>2. How likely would you be to choose or complete tasks similar to this one on crowdsourcing platforms?</label>
                <div className="mt-2 flex flex-col gap-2">
                  {[
                    { v: "never", t: "Never" },
                    { v: "rarely", t: "Rarely" },
                    { v: "sometimes", t: "Sometimes" },
                    { v: "often", t: "Often" },
                    { v: "always", t: "Always" },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setIntroLikelihood(opt.v)}
                      className={`w-full text-left px-2 py-1 rounded-sm text-sm border ${introLikelihood === opt.v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700"}`}
                    >
                      {opt.t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium">3. Do you have any thoughts or comments you’d like to share about this task?</label>
                <textarea
                  className="mt-2 w-full p-2 border rounded-md"
                  rows={4}
                  placeholder="Optional comments"
                  value={introComment}
                  onChange={(e) => setIntroComment(e.target.value)}
                />
              </div>
              {/* Mandatory questions are indicated with a leading * */}
            </div>
          )}

          {staticTask && staticTask.level !== "intro" && (
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium"><span className="text-red-600 mr-1">*</span>1. Why did you choose this task?</label>
                <div className="mt-2 flex flex-col gap-2">
                  {[
                    { v: "payment", t: "Payment amount" },
                    { v: "time", t: "Time required" },
                    { v: "interest", t: "Interest in the topic" },
                    { v: "task_type", t: "Task type (e.g., survey, translation, image labeling)" },
                    { v: "difficulty", t: "Perceived difficulty or ease" },
                    { v: "adding_skills", t: "Adding Skills" },
                    { v: "curiosity", t: "Curiosity / random choice" },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setReasonNonIntro(opt.v)}
                      className={`w-full text-left px-2 py-1 rounded-sm text-sm border ${reasonNonIntro === opt.v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700"}`}
                    >
                      {opt.t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium"><span className="text-red-600 mr-1">*</span>2. How fair do you feel the payment is for the time required to complete this task?</label>
                <div className="mt-2 flex items-center gap-2">
                  {[1,2,3,4,5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFairnessRating(n)}
                      aria-label={`${n} star${n > 1 ? 's' : ''}`}
                      className={`text-2xl leading-none ${fairnessRating !== null && fairnessRating >= n ? 'text-yellow-400' : 'text-gray-300'} focus:outline-none`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              {/* Recommendation-specific questions */}
              {recommendedNumIds.has(staticTask.numId) ? (
                <div>
                  <label className="block text-sm font-medium"><span className="text-red-600 mr-1">*</span>3. How helpful did you find the recommendations?</label>
                  <div className="mt-2 flex items-center gap-2">
                    {[1,2,3,4,5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRecommendationHelpful(n)}
                        aria-label={`Recommendation helpfulness ${n} star${n>1? 's':''}`}
                        className={`text-2xl leading-none ${recommendationHelpful !== null && recommendationHelpful >= n ? 'text-yellow-400' : 'text-gray-300'} focus:outline-none`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium"><span className="text-red-600 mr-1">*</span>3. Do you think this task should have been recommended to you based on preferences you indicated earlier?</label>
                  <div className="mt-2 flex gap-2">
                    {[
                        { v: "yes", t: "Yes" },
                        { v: "no", t: "No" },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setShouldHaveBeenRecommended(opt.v)}
                        className={`px-3 py-1 rounded-sm border ${shouldHaveBeenRecommended === opt.v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700"}`}
                      >
                        {opt.t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {submitted && (
            <div>
              <p className="text-green-600 font-medium">Thank you — your feedback was submitted.</p>
            </div>
          )}

          {/* Back and Proceed buttons shown after the feedback questions */}
          <div className="mt-4 flex items-center justify-between">
            <Button
              variant="secondary"
              onClick={() => {
                if (typeof window !== "undefined") {
                  if (window.history.length > 1) router.back();
                  else router.push("/sites/1");
                }
              }}
            >
              Back
            </Button>

              {!submitted ? (
                <Button
                  variant="success"
                    onClick={() => {
                    // Build structured answers (Q1/Q2/Q3) and submit via the store.
                    // We keep the existing store shape (comment + rating) for backward compatibility.
                    const answers: Record<string, string | number | null> = {};
                    if (staticTask && staticTask.level === "intro") {
                      answers.Q1 = introReason || null; // 1. main reason
                      answers.Q2 = introLikelihood || null; // 2. likelihood
                      answers.Q3 = introComment || null; // 3. freeform comment
                    } else if (staticTask && staticTask.level !== "intro") {
                      answers.Q1 = reasonNonIntro || null; // 1. why chosen
                      answers.Q2 = fairnessRating ?? null; // 2. fairness rating
                      // 3. either recommendation helpfulness (numeric) or yes/no
                      answers.Q3 = recommendedNumIds.has(staticTask.numId)
                        ? (recommendationHelpful ?? null)
                        : (shouldHaveBeenRecommended || null);
                    }

                    // Build a readable answers object (we send structured answers separately below).

                    // Use the rating field for fairness on non-intro tasks; intro tasks send 0
                    const ratingToSend = staticTask && staticTask.level !== "intro" ? (fairnessRating ?? 0) : 0;

                    // Persist feedback centrally (do not mutate task.completed here).
                    const submitTaskFeedback = useAppStore.getState().submitTaskFeedback;
                    // The handler appends a labeled comment to the centralized taskFeedbacks list.
                    submitTaskFeedback({ taskId: staticTask.id, rating: ratingToSend, answers: {
                      ...(staticTask && staticTask.level === 'intro' ? { Q1: introReason, Q2: introLikelihood, Q3: introComment } : {}),
                      ...(staticTask && staticTask.level !== 'intro' ? { Q1: reasonNonIntro, Q2: fairnessRating, Q3: (recommendedNumIds.has(staticTask.numId) ? recommendationHelpful : shouldHaveBeenRecommended) } : {}),
                    }, comment: '' });
                    // For intro tasks, add the numId to `initial3` so the Stage 1 counter updates.
                    if (staticTask && staticTask.level === 'intro') {
                      try {
                        const state = useAppStore.getState();
                        const current = state.initial3 || [];
                        if (!current.includes(staticTask.numId)) {
                          const next = [...current, staticTask.numId].slice(0, 3);
                          state.setInitial3(next);
                        }
                      } catch (e) {
                        console.error('Failed to add to initial3', e);
                      }
                    }
                    // Add the task to the appropriate completed/skills list based on the `from` param or store return path
                    try {
                      // Prefer explicit `from` query param, fall back to store value
                      const storeReturn = (typeof getTaskReturnPath === 'function') ? getTaskReturnPath() : null;
                      const returnPath = fromParam || storeReturn;

                      // If intro or returned from /sites/1, do not mark stage2/3 completion.
                      if ((staticTask && staticTask.level === 'intro') || returnPath === '/sites/1') {
                        if (returnPath === '/sites/1') {
                          try { useAppStore.getState().setTaskReturnPath(null); } catch (e) { console.error('Failed to clear taskReturnPath', e); }
                        }
                      } else {
                        // Non-intro: mark stage completion and add skills as appropriate
                        if (returnPath === '/sites/2') {
                          const addStage2Completed = useAppStore.getState().addStage2Completed;
                          addStage2Completed(staticTask.numId);
                          const addStage2Skills = useAppStore.getState().addStage2Skills;
                          const skillsToAdd: string[] = (staticTask as Task)?.adds_skills || [];
                          if (skillsToAdd.length > 0) addStage2Skills(skillsToAdd);
                          useAppStore.getState().setTaskReturnPath(null);
                        } else if (returnPath === '/sites/3') {
                          const addStage3Completed = useAppStore.getState().addStage3Completed;
                          addStage3Completed(staticTask.numId);
                          const addStage3Skills = useAppStore.getState().addStage3Skills;
                          const skillsToAdd: string[] = (staticTask as Task)?.adds_skills || [];
                          if (skillsToAdd.length > 0) addStage3Skills(skillsToAdd);
                          useAppStore.getState().setTaskReturnPath(null);
                        } else {
                          // Fallback: assume stage2 for non-intro tasks
                          if (staticTask && staticTask.level !== 'intro') {
                            const addStage2Completed = useAppStore.getState().addStage2Completed;
                            addStage2Completed(staticTask.numId);
                            const addStage2Skills = useAppStore.getState().addStage2Skills;
                            const skillsToAdd: string[] = (staticTask as Task)?.adds_skills || [];
                            if (skillsToAdd.length > 0) addStage2Skills(skillsToAdd);
                          }
                        }
                      }
                    } catch (err) {
                      console.error('Error adding to stage completed/skills lists', err);
                    }
                    setSubmitted(true);
                  }}
                  disabled={
                    // intro requires introReason + introLikelihood
                    // non-intro requires reason + fairness + Q3 (recommendationHelpful if recommended, otherwise shouldHaveBeenRecommended)
                    staticTask && staticTask.level === "intro"
                      ? (!introReason || !introLikelihood)
                      : (
                          !reasonNonIntro ||
                          fairnessRating === null ||
                          (recommendedNumIds.has(staticTask.numId)
                            ? recommendationHelpful === null
                            : !shouldHaveBeenRecommended)
                        )
                  }
                >
                  Submit
                </Button>
              ) : (
                  <Button
                    variant="success"
                    onClick={() => {
                      // Prefer explicit `from` query param (more reliable), then fall back to store value
                      const storeReturn = getTaskReturnPath?.();
                      const returnPath = fromParam || storeReturn;
                      if (returnPath) {
                        router.push(returnPath);
                        // clear it to avoid unexpected future navigation
                        try { useAppStore.getState().setTaskReturnPath(null); } catch (e) { console.error('Failed to clear taskReturnPath', e); }
                        return;
                      }

                      // Otherwise default to appropriate tasks page based on task.level
                      if (staticTask && staticTask.level !== "intro") {
                        router.push("/sites/2");
                      } else {
                        router.push("/sites/1");
                      }
                    }}
                  >
                    Go to Tasks Home
                  </Button>
              )}
          </div>
        </div>
      )}

      {/* payment/time shown at top; removed duplicate block here */}
    </div>
  );
}
