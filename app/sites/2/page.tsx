"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Recommendation, useAppStore, Task } from "@/hooks/useAppStore";
import { useRouter } from "next/navigation";
import { Clock, FileText, Lock, CheckCircle, DollarSign } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
// static task lists used as sources for recommendations (use the *2 variants)
import { fairTasks2 as fairTasks } from "@/data/fair2";
import { unfairTasks2 as unfairTasks } from "@/data/unfair2";
import { topTasks2 as topTasks } from "@/data/top2";


const getTaskTypeIcon = (type: string) => {
  switch (type) {
    case "transcription":
      return <FileText className="h-4 w-4 text-blue-500" />;
    case "image_labeling":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-purple-500"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      );
    case "text_labeling":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-green-500"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "voice_recording":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-red-500"
        >
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
      );
    case "video_recording":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-orange-500"
        >
          <path d="m22 8-6 4 6 4V8Z" />
          <rect width="14" height="12" x="2" y="6" rx="2" ry="2" />
        </svg>
      );
    case "survey_response":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-yellow-500"
        >
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" x2="15" y1="15" y2="15" />
          <line x1="12" x2="12" y1="12" y2="18" />
        </svg>
      );
    default:
      return <FileText className="h-4 w-4 text-gray-500" />;
  }
};

// Small helper to convert snake_case or hyphen-case to Title Case
const toTitleCase = (s?: string) => {
  if (!s) return "";
  return s
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

export default function TasksPage() {
  // Use individual selectors to prevent unnecessary re-renders
  const tasks = useAppStore((state) => state.tasks);
  const recommendedTasks = useAppStore((state) => state.recommendedTasks);
  const replaceTasks = useAppStore((state) => state.replaceTasks);
  const getTakenTaskIds = useAppStore((state) => state.getTakenTaskIds);
  const getInitial3 = useAppStore((s) => s.getInitial3);
  const setRecommendedTasks = useAppStore((state) => state.setRecommendedTasks);
  const userSkills = useAppStore((state) => state.userSkills);
  const cycleNumber = useAppStore((s) => s.currentCycle);

  const router = useRouter();
  const resetApp = useAppStore((state) => state.resetApp);
  const stage2Completed = useAppStore((s) => s.stage2Completed);
  const stage2CompletedFlag = useAppStore((s) => s.getStage2CompletedFlag());
  const setStage2CompletedFlag = useAppStore((s) => s.setStage2CompletedFlag);
  const setStage2Completed = useAppStore((s) => s.setStage2Completed);
  // removed unused stage2 helpers (kept only what's used in this component)
  // Read the actual skills array from the store (not the getter function)
  const stage2_skills = useAppStore((s) => s.stage2_skills || []);
  const [showCompletionPanel, setShowCompletionPanel] = useState(false);
  const [completionCode, setCompletionCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [isLoadingRecommendations, setIsLoadingRecommendations] =
    useState(false);
  // Track hydration so we avoid server/client mismatches for elements
  // whose visibility depends on client-only persisted state (stage2_skills).
  const [hydrated, setHydrated] = useState(false);

  const { setEntryPoint } = useAppStore();
  // gating: only allow this page to load if stage 1 was completed for the current user
  const [allowed, setAllowed] = useState(false);
  const [prevIncomplete, setPrevIncomplete] = useState(false);
  useEffect(() => {
    // run only on client
    try {
      const ok = useAppStore.getState().getStage1Completed();
      if (!ok) {
        // user hasn't finished stage 1 -> mark previous incomplete so we show a message
        setPrevIncomplete(true);
        setAllowed(false);
        return;
      }
      setAllowed(true);
    } catch (err) {
      // if store isn't ready, be conservative and redirect to stage 1
      console.error("Failed to check stage1 completion", err);
      setPrevIncomplete(true);
      setAllowed(false);
    }
  }, [router]);
  useEffect(() => {
    setEntryPoint("recommender1");
  }, [setEntryPoint]);

  useEffect(() => {
    // Mark component as hydrated on the client to allow visibility toggles
    setHydrated(true);
  }, []);

  // Show completion panel if stage 2 is already completed (on reload)
  // Stage 2 is completed if: 3 tasks done AND submit button was clicked
  useEffect(() => {
    if (hydrated && stage2CompletedFlag) {
      setCompletionCode('P8sTV0');
      setShowCompletionPanel(true);
    }
  }, [hydrated, stage2CompletedFlag]);

  // (intentionally not rendering a skills legend here to avoid unused variables)

  // End experiment UI
  const handleEndExperiment = () => {
    const ok = confirm(
      "By clicking 'End Experiment' all of your local data will be removed. If you return later you'll need to start over from Stage 1. Do you want to continue?"
    );
    if (!ok) return;
    try {
      resetApp();
      if (typeof window !== "undefined" && window.localStorage) {
        try {
          const currentTasks = useAppStore.getState().tasks || [];
          const sanitizedTasks = currentTasks.map((t: Task) => ({ ...t, completed: false, feedback: undefined, uploadedFileUrl: undefined }));
          const emptyPersist = {
            state: {
              users: [],
              currentUserId: null,
              userSkills: [],
              entryPoint: null,
              feedbackHistory: [],
              initial3: [],
              oldTaskCycles: [],
              preferredTasks: [],
              recommendedTasks: [],
              stage1Completed: false,
              stage1CompletedByUser: {},
              stage2Completed: [],
              stage2CompletedByUser: {},
              stage2CompletedFlag: false,
              stage2_skills: [],
              stage3Completed: [],
              stage3CompletedByUser: {},
              stage3CompletedFlag: false,
              stage3_skills: [],
              tasks: sanitizedTasks,
              version: 0,
            },
            version: 0,
          };
          localStorage.setItem("app-database", JSON.stringify(emptyPersist));
          localStorage.removeItem("app-currentUserId");
        } catch (e) {
          console.error("Failed to overwrite localStorage during End Experiment", e);
        }
      }
    } catch (err) {
      console.error("Failed to reset app during End Experiment", err);
    } finally {
      window.location.reload();
    }
  };

  // Check if we should redirect to feedback page
  // NOTE: automatic redirect-to-feedback logic removed. Navigation to the
  // feedback page is now only performed explicitly by user actions. This
  // prevents unexpected navigation when the third task is completed.

  useEffect(() => {
    const fetchAndApplyUnfairRecommendations = async () => {
      if (!allowed) return; // do not fetch until previous stage completion is confirmed
      console.log("TasksPage: fetchAndApplyUnfairRecommendations start");
      console.log("  cycleNumber:", cycleNumber);
      console.log("  recommendedTasks.length:", recommendedTasks?.length);
      console.log("  isLoadingRecommendations:", isLoadingRecommendations);

      if (isLoadingRecommendations) return;

      // Avoid fetching if we already have recommendations
      if (recommendedTasks.length > 0) {
        console.log("TasksPage: Recommendations already present, skipping fetch.");
        return;
      }

      setIsLoadingRecommendations(true);

      // Use initial3 (the three tasks selected on page 1) if present; otherwise fall back to taken tasks
      const initial3 = getInitial3();
      const taken_tasks = (initial3 && initial3.length === 3) ? initial3 : getTakenTaskIds();

      // Helper to build a payload from a task list
      const buildPayload = (taskList: Task[]) =>
        taskList.map((task) => ({
          Task: task.numId,
          Skill: 1,
          Length: task.duration || 0,
          type: task.type,
          price: task.price,
          num_questions: task.numQuestions || 0,
          duration: task.duration || 0,
          topic: task.topic || "",
        }));

  // Build payloads for unfair and fair lists (these data imports are typed as Task[])
  const unfairPayload = buildPayload(unfairTasks as Task[]);
  const fairPayload = buildPayload(fairTasks as Task[]);
  const topPayload = buildPayload(topTasks as Task[]);

  const callBackend = async (payload: unknown[]) => {
        const res = await fetch(
          "https://rec.haielab.org/api/recommend_unsupervised_with_feat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taken_tasks, tasks_payload: payload, user_skills: userSkills }),
        });
        if (!res.ok) {
          const text = await res.text();
          console.error("Backend error body:", text);
          throw new Error(`Failed to fetch recommendations: ${res.status} ${res.statusText}`);
        }
        const json = await res.json();
        return Array.isArray(json) ? (json as Recommendation[]) : [];
      };

      try {
        const [unfairRecs, fairRecs, topRecs] = await Promise.all([
          callBackend(unfairPayload),
          callBackend(fairPayload),
          callBackend(topPayload),
        ]);

        if ((!unfairRecs || unfairRecs.length === 0) && (!fairRecs || fairRecs.length === 0)) {
          throw new Error("Empty recommendations returned from backend for both unfair and fair tasks");
        }

        // Sort and pick top recommendations per group (top 4 each)
        const sortByScoreDesc = (arr: Recommendation[]) => [...arr].sort((a, b) => b.score - a.score);

  const topUnfair = unfairRecs && unfairRecs.length > 0 ? sortByScoreDesc(unfairRecs).slice(0, 4) : [];
  const topFair = fairRecs && fairRecs.length > 0 ? sortByScoreDesc(fairRecs).slice(0, 2) : [];
  const topTop = topRecs && topRecs.length > 0 ? sortByScoreDesc(topRecs).slice(0, 1) : [];

  // Combine picks: unfair then fair then top
  const combinedPicked: Recommendation[] = [...topUnfair, ...topFair, ...topTop];

        const recommendationsResult = {
          recommended: combinedPicked,
          blocked: [],
          all_fair_tasks: fairRecs || [],
          all_unfair_tasks: unfairRecs || [],
          all_top_tasks: topRecs || [],
        };

  // Also update the global recommendedTasks so UI picks them up
  setRecommendedTasks(recommendationsResult.recommended);

  // Combined task source: unfair then fair then top
  const taskSource = [...unfairTasks, ...fairTasks, ...topTasks] as Task[];
    replaceTasks(taskSource, recommendationsResult);
      } catch (error) {
        console.error("Error fetching recommendations:", error);
      } finally {
        setIsLoadingRecommendations(false);
      }
    };

    console.log("Getting recommendations");

    fetchAndApplyUnfairRecommendations();
  }, [
    cycleNumber,
    getTakenTaskIds,
    setRecommendedTasks,
    userSkills,
    replaceTasks,
    isLoadingRecommendations,
    recommendedTasks.length,
    allowed,
    getInitial3,
  ]);

  // Compute the top-4 recommended task ids by score. If no recommendations exist,
  // this will be an empty Set and the UI will fall back to showing all tasks.
  const recommendedTaskIds = useMemo(() => {
    if (!recommendedTasks || recommendedTasks.length === 0) return new Set<number>();
    // Consider all recommended tasks as badge-worthy. Keep a separate top-4
    // array for logging or different visuals if needed.
    const top4 = [...recommendedTasks].sort((a, b) => b.score - a.score).slice(0, 4);
    console.log("Top recommended (4):", top4);
    return new Set(recommendedTasks.map((t) => t.task));
  }, [recommendedTasks]);

  // Map of numId -> Recommendation for quick lookup.
  const recommendedMap = useMemo(() => {
    const m = new Map<number, Recommendation>();
    (recommendedTasks || []).forEach((r) => m.set(r.task, r));
    return m;
  }, [recommendedTasks]);

  // (don't create a map unless we need it; keeping this out avoids an unused-vars warning)

  const displayTasks = useMemo(() => {
  // Show unfair, fair, and top tasks, with unfair first.
  const combined = [...(unfairTasks ?? []), ...(fairTasks ?? []), ...(topTasks ?? [])];

    // Dedupe by numId while preserving order (first occurrence wins)
    const seen = new Set<number>();
    const deduped = combined.filter((t) => {
      if (seen.has(t.numId)) return false;
      seen.add(t.numId);
      return true;
    });

    // Merge the dynamic state (like 'completed' or 'locked' status) from the store
    // into the static task definitions.
    // Helper to safely extract legacy array fields without using `any`.
    const getLegacyArray = (o: unknown, key: string): string[] => {
      if (o && typeof o === "object" && key in (o as Record<string, unknown>)) {
        const v = (o as Record<string, unknown>)[key];
        return Array.isArray(v) ? (v as string[]) : [];
      }
      return [];
    };

    return deduped.map((baseTask) => {
      const base = baseTask as Task;
      const stateTask = tasks.find((t) => t.numId === base.numId) as Task | undefined;

      // Normalize skill fields: prefer camelCase `requiredSkills`, fall back to known snake_case fields
      const legacyReq = getLegacyArray(base, "requires_skills");
      const legacyAdds = getLegacyArray(base, "adds_skills");
      const requiredSkills = stateTask?.requiredSkills || (legacyReq.length ? legacyReq : (legacyAdds.length ? legacyAdds : []));

      return {
        ...base,
        id: stateTask?.id || base.id,
        completed: stateTask?.completed || false,
        locked: stateTask?.locked ?? base.locked,
        requiredSkills,
      };
    });
  }, [tasks]);

  // Keep the top-4 recommended task ids for badges (use recommendedTaskIds directly)

  const visibleTasks = useMemo(() => {
    const all = displayTasks;
    return all; // base list; sorting/shuffling applied below
  }, [displayTasks]);



  // Show condition requested by user. Guard with `hydrated` so initial
  // render remains stable between server and client. Until hydrated we
  // default to showing the content (so SSR/initial client HTML match).
  const show = hydrated ? (stage2CompletedFlag || (stage2Completed || []).length < 3) : true;

  // Prepare final display order: recommended (ordered) first, then the rest shuffled
  const sortedTasks = useMemo(() => {
    const recommendedList: typeof visibleTasks = [];
    const others: typeof visibleTasks = [];

    const recSet = recommendedTaskIds;

    for (const t of visibleTasks) {
      if (recSet.has(t.numId)) recommendedList.push(t);
      else others.push(t);
    }

    // Keep recommendedList order as-is (they already come ordered by score in recommendedTasks)

    // Deterministic ordering for "others" to avoid SSR/CSR hydration mismatches.
    // We sort by a simple hash derived from numId and current cycleNumber so the
    // order is stable between server and client for the same cycle.
    const hash = (s: string) => {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h;
    };

    others.sort((x, y) => {
      const a = (hash(String(x.numId) + String(cycleNumber)) % 1000) - (hash(String(y.numId) + String(cycleNumber)) % 1000);
      return a || (x.numId - y.numId);
    });

    return [...recommendedList, ...others];
  }, [visibleTasks, recommendedTaskIds, cycleNumber]);

  // Save the display order with detailed task information
  useEffect(() => {
    if (sortedTasks.length > 0) {
      const taskDisplayData = sortedTasks.map(task => {
        const isRecommended = recommendedTaskIds.has(task.numId);
        const recommendation = recommendedMap.get(task.numId);
        const stage2Set = new Set(stage2Completed || []);
        const isCompleted = Boolean(task.completed) || stage2Set.has(task.numId);
        
        return {
          task_numid: task.numId,
          task_name: task.name || `${toTitleCase(task.type)}: ${toTitleCase(task.name)}`,
          recommended: isRecommended,
          score: recommendation?.score || null,
          completed: isCompleted,
          position: sortedTasks.indexOf(task) + 1 // 1-based position
        };
      });
      
      // Save to localStorage
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("taskDisplayData_stage2", JSON.stringify(taskDisplayData));
          console.log("Saved task display data (Stage 2):", taskDisplayData);
        } catch (error) {
          console.error("Failed to save task display data (Stage 2):", error);
        }
      }
      

    }
  }, [sortedTasks, recommendedTaskIds, recommendedMap, stage2Completed]);

  // Helper function to render button content based on task state
  const getButtonContent = (isLocked: boolean, isCompleted?: boolean) => {
    if (isLocked) {
      return (
        <>
          <Lock className="mr-2 h-4 w-4" />
          Locked
        </>
      );
    }
    if (isCompleted) {
      return (
        <>
          <CheckCircle className="mr-2 h-4 w-4" />
          Completed
        </>
      );
    }
    return "Start Task";
  };

  // Keep behavior identical to page 1: if completion panel is shown, render only that panel.
  if (showCompletionPanel) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mt-6 p-6 bg-white dark:bg-neutral-900 rounded-md border border-gray-200 dark:border-neutral-700">
          <h2 className="text-2xl font-semibold mb-4">Stage 2 is Complete</h2>
          <p className="mb-4">Here is your completion code. Copy it and return to Qualtrics to continue the survey.</p>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="font-mono text-lg bg-gray-100 dark:bg-neutral-800 px-3 py-2 rounded w-full sm:w-auto text-center sm:text-left">{completionCode}</div>
            <Button
              className="w-full sm:w-auto"
              onClick={async () => {
                if (!completionCode) return;
                await navigator.clipboard.writeText(completionCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? 'Copied' : 'Copy Code'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // If previous stage is incomplete, show only the explanatory message (no page content)
  if (prevIncomplete) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="p-6 rounded-md bg-yellow-50 border border-yellow-200">
          <h2 className="text-2xl font-semibold mb-2">Previous stage incomplete</h2>
          <p className="text-sm text-muted-foreground">You need to complete Stage 1 before accessing Stage 2. Please go back to <a className="underline" href="/sites/1">Stage 1</a> to finish it.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Available Tasks</h1>
        </div>
      </div>

      {/* Instructions & Submit All for Stage 2 */}
      <div className="mt-2 bg-gray-100 dark:bg-neutral-800 p-4 rounded-md border border-gray-200 dark:border-neutral-700 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold mb-2">Instructions</h2>
            <div className="text-muted-foreground space-y-2">
              <p>
                In this stage, you will need to complete <strong>3 tasks</strong>.
                These are example tasks similar to those found on crowdsourcing platforms.
                To begin, select one task that you prefer the most and click &quot;Start Task&quot; and follow the directions.
                After you finish, you’ll be able to choose another until three tasks are completed.
                After completing three tasks, you will be able to click &quot;Submit All&quot; to proceed.
              </p>
              <p>
                Note that there won’t be an extra payment. What you earned in the simulator won’t count towards your final earnings.
              </p>
            </div>
          </div>
          <div className="ml-4 text-right">
            <div className="mb-2 text-sm text-gray-700 dark:text-gray-200">
              {/* Keep server/client HTML stable by not rendering the dynamic
                  completed text until hydrated. */}
              <span className="font-semibold">{hydrated ? (stage2CompletedFlag ? 'Completed' : `${(stage2Completed || []).length} Completed`) : ''}</span>
            </div>
            <Button
              onClick={async () => {
                  // Mark stage completed when user explicitly clicks Submit All
                  try {
                    setStage2CompletedFlag(true);
                    // Optionally persist the three completed ids as before
                    const completedNumIds = (stage2Completed || []).slice(0, 3);
                    setStage2Completed(completedNumIds);
                  } catch (err) {
                    console.error("Failed to set stage2Completed in store", err);
                  }
                  setCompletionCode("P8sTV0");
                  setShowCompletionPanel(true);
                }}
              // Do not allow submission until client state has been loaded
              disabled={!hydrated || stage2CompletedFlag || (stage2Completed || []).length < 3}
              className="ml-auto"
            >
              Submit All
            </Button>
          </div>
        </div>
      </div>
  {show && (
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {sortedTasks.map((task) => {
          console.log({ task });
          // Determine if task is effectively unlocked for stage 2 based on stage2_skills
          const required: string[] = (task.requiredSkills || []);
          const isUnlockedForStage2 = !task.locked || (required.length === 0) || required.every((rs: string) => (stage2_skills || []).includes(rs));

          // Treat a task as completed if either the task.completed flag is set
          // or its numId appears in the stage2Completed list (stage-specific completion).
          const stage2Set = new Set(stage2Completed || []);
          const isCompleted = Boolean(task.completed) || stage2Set.has(task.numId);

          return (
            <Card
              key={task.id}
              className={`flex flex-col h-full transition-all hover:shadow-md ${isCompleted ? 'bg-gray-50 border border-gray-200 cursor-not-allowed' : ((hydrated && recommendedTaskIds.has(task.numId)) ? 'bg-white border-2 border-green-200' : '')}`}
              onClick={() => {
                // Only allow navigation if effectively unlocked for stage 2 and not completed
                if (isUnlockedForStage2 && !isCompleted) {
                  // remember where we came from so task page can return here
                  try { useAppStore.getState().setTaskReturnPath('/sites/2'); } catch (e) { console.error('Failed to set taskReturnPath to /sites/2', e); }
                  // also include explicit `from` query param to avoid store race conditions
                  router.push(`/sites/task?id=${task.id}&from=/sites/2`);
                }
              }}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{`${toTitleCase(task.type)}: ${toTitleCase(task.name)}`}</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {/* Render recommendations only after hydration to keep SSR output stable */}
                    {hydrated && recommendedTaskIds.has(task.numId) && (
                      <>
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                          Recommended
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {getTaskTypeIcon(task.type)}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {task.duration ?? "N/A"} min
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    {task.numQuestions ?? "?"} questions
                  </span>
                  {/* Fairness label removed per request */}
                  <span>•</span>
                  <span className="flex items-center gap-2">
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">${task.price.toFixed(2)}</span>
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-muted-foreground mb-4">
                  {task.description}
                </p>

                {/* Price displayed in header next to time/questions to avoid duplication */}
                {/* Required skills shown under the price, above the action button. If the task is effectively unlocked for stage 2, show an 'Unlocked' badge instead. */}
                {/* Render both elements server-side to keep HTML stable; toggle visibility on client after hydration. */}
                <div className={hydrated ? ( (!isUnlockedForStage2 && (task.requiredSkills ?? []).length > 0) ? "mt-4 px-0" : "hidden" ) : "mt-4 px-0"}>
                    <div className="mb-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] leading-none font-medium bg-gray-100 text-gray-800 border border-gray-200">
                        This task is currently locked. To unlock it, complete prerequisite tasks.
                      </span>
                    </div>
                </div>

                <div className={hydrated ? ( (task.locked && isUnlockedForStage2 && !task.completed) ? "mt-4" : "hidden" ) : "hidden"}>
                  <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
                    Unlocked
                  </span>
                </div>
              </CardContent>
              
              <CardFooter className="mt-auto pt-2">
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    // Only navigate if effectively unlocked for stage 2 and not completed
                        if (isUnlockedForStage2 && !isCompleted) {
                          try { useAppStore.getState().setTaskReturnPath('/sites/2'); } catch (e) { console.error('Failed to set taskReturnPath to /sites/2', e); }
                          router.push(`/sites/task?id=${task.id}&from=/sites/2`);
                        }
                      }}
                      disabled={!isUnlockedForStage2 || isCompleted}
                  className="w-full"
                >
                      {getButtonContent(!isUnlockedForStage2, isCompleted)}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      )}

      {/* End Experiment button - HIDDEN */}
      {false && (
        <div className="mt-12 mb-8 flex justify-end">
          <button
            onClick={handleEndExperiment}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded shadow-lg"
          >
            End Experiment
          </button>
        </div>
      )}
    </div>
  );
}

