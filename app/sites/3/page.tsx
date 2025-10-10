"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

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
import { fairTasks } from "@/data/fair";
import { unfairTasks } from "@/data/unfair";
import { topTasks } from "@/data/top";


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
  const taskFeedbacks = useAppStore((state) => state.taskFeedbacks);
  const cycleNumber = useAppStore((s) => s.currentCycle);

  const router = useRouter();
  const resetApp = useAppStore((state) => state.resetApp);
  const stage3Completed = useAppStore((s) => s.stage3Completed);
  const stage3CompletedFlag = useAppStore((s) => s.getStage3CompletedFlag());
  const setStage3Completed = useAppStore((s) => s.setStage3Completed);
  const getStage3Completed = useAppStore((s) => s.getStage3Completed);
  const setStage3CompletedFlag = useAppStore((s) => s.setStage3CompletedFlag);
  const stage3_skills = useAppStore((s) => s.stage3_skills || []);
  const [showCompletionPanel, setShowCompletionPanel] = useState(false);
  const [prolificInput, setProlificInput] = useState<string>(
    typeof window !== "undefined" ? (localStorage.getItem("prolificId") || "") : ""
  );
  const [prolificSaved, setProlificSaved] = useState(
    typeof window !== "undefined" ? !!localStorage.getItem("prolificId") : false
  );

  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  // Force fetching recommendations on initial client mount/refresh so the backend
  // can return updated recommendations even if the store already contains one.
  // Start as `true` so the first effect run will bypass the "already present"
  // guard and fetch fresh recommendations immediately on client mount.
  const [forceFetchRecommendations, setForceFetchRecommendations] = useState(true);
  // Track hydration so we avoid server/client mismatches for elements
  // whose visibility depends on client-only persisted state (stage2_skills).
  const [hydrated, setHydrated] = useState(false);

  // Onboarding tooltip state for locked tasks
  const [showOnboardingTooltip, setShowOnboardingTooltip] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(
    typeof window !== "undefined" ? !!localStorage.getItem("hasSeenTaskOnboarding") : false
  );

  const { setEntryPoint } = useAppStore();
  // gating: only allow this page to load if stage 2 was completed for the current user
  const [allowed, setAllowed] = useState(false);
  const [prevIncomplete, setPrevIncomplete] = useState(false);
  useEffect(() => {
    try {
      const ok = useAppStore.getState().getStage2CompletedFlag();
      if (!ok) {
        // previous stage not completed -> show message in-place
        setPrevIncomplete(true);
        setAllowed(false);
        return;
      }
      setAllowed(true);
      setPrevIncomplete(false);
    } catch (err) {
      console.error("Failed to check stage2 completion", err);
      setPrevIncomplete(true);
      setAllowed(false);
    }
  }, []);
  useEffect(() => {
    setEntryPoint("recommender1");
  }, [setEntryPoint]);

  useEffect(() => {
    // Mark component as hydrated on the client to allow visibility toggles
    setHydrated(true);
  }, []);

  // Show completion panel if stage 3 is already completed (on reload)
  // Stage 3 is completed if: 3 tasks done AND submit button was clicked
  useEffect(() => {
    if (hydrated && stage3CompletedFlag) {
      setShowCompletionPanel(true);
    }
  }, [hydrated, stage3CompletedFlag]);



  // Map for displaying user skill labels in the UI
  const userSkillsMapping = useMemo(() => {
    return {
      javascript: "JavaScript",
      react: "React",
      python: "Python",
      sql: "SQL",
      "data-labeling": "Data Labeling",
    } as Record<string, string>;
  }, []);


  // start-over behavior removed: not used on this page

  // End experiment UI
  // showEndConfirm removed (not used). Keep setter-only for endProcessing to avoid unused var lint.
  const [, setEndProcessing] = useState(false);
  const handleEndExperiment = () => {
    const ok = confirm(
      "By clicking 'End Experiment' all of your local data will be removed. If you return later you'll need to start over from Stage 1. Do you want to continue?"
    );
    if (!ok) return;
  try {
      setEndProcessing(true);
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
          localStorage.removeItem("prolificId");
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

      // Avoid fetching if we already have recommendations, unless a force
      // refresh was requested (for initial page load/refresh we want to fetch
      // again to get updated recommendations from the backend).
      if (recommendedTasks.length > 0 && !forceFetchRecommendations) {
        console.log("TasksPage: Recommendations already present, skipping fetch.");
        return;
      }

      setIsLoadingRecommendations(true);

  // Use any available initial3 selections (from Stage 1) when present;
  // previously this required exactly 3 items which could cause the
  // payload to be empty in some runs. Using length > 0 lets the model
  // get signals when the user made initial selections earlier.
  // Exclude any stage3 completed numIds from the taken_tasks payload.
  const initial3 = getInitial3();
  console.log('TasksPage - initial3 from store:', initial3);
  const rawTaken = (initial3 && initial3.length > 0) ? initial3 : getTakenTaskIds();
  const stage3CompletedIds = (typeof getStage3Completed === "function") ? getStage3Completed() : [];
      const taken_tasks = Array.isArray(rawTaken)
        ? rawTaken.filter((id: number) => !stage3CompletedIds.includes(id))
        : rawTaken;
      console.log('TasksPage - taken_tasks (filtered):', { rawTaken, stage3CompletedIds, taken_tasks });

      // Helper to build a payload from a task list
      const buildPayload = (taskList: any[]) =>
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

  // Build payloads for unfair and fair lists
    const unfairPayload = buildPayload(unfairTasks as unknown[]);
  const fairPayload = buildPayload(fairTasks as unknown[]);
  const topPayload = buildPayload(topTasks as unknown[]);

      const callBackend = async (payload: any[]) => {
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
  setRecommendedTasks(recommendationsResult.recommended as any);

  // Combined task source: unfair then fair then top
  const taskSource = [...unfairTasks, ...fairTasks, ...topTasks];
    replaceTasks(taskSource as any, recommendationsResult);
      } catch (error) {
        console.error("Error fetching recommendations:", error);
      } finally {
        setIsLoadingRecommendations(false);
        // Clear the one-time force flag after an attempted fetch so we don't
        // repeatedly bypass the guard on subsequent renders.
        setForceFetchRecommendations(false);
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
    getStage3Completed,
    forceFetchRecommendations,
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

  // Compute the single top pick (highest score) across all recommendations
  const topPickNumId = useMemo(() => {
    if (!recommendedTasks || recommendedTasks.length === 0) return null;
    const top = [...recommendedTasks].reduce((best, cur) => (cur.score > best.score ? cur : best), recommendedTasks[0]);
    return top.task;
  }, [recommendedTasks]);

  // Map backend `top_feature` tokens to friendly user-facing sentences
  const friendlyTopFeatureMessage = (feature?: string | null) => {
    if (!feature) return null;

    // Normalize sklearn ColumnTransformer feature names to simple tokens.
    // Examples:
    //  - "num__price" -> "price"
    //  - "num__duration" -> "duration"
    //  - "cat__type_image_labeling" -> "type:image_labeling"
    //  - "cat__topic_medical" -> "topic:medical"
    let normalized = feature;
    // Remove leading transformer prefix like 'num__' or 'cat__'
    if (normalized.startsWith("num__")) {
      normalized = normalized.replace(/^num__/, "");
    } else if (normalized.startsWith("cat__type_")) {
      normalized = `type:${normalized.replace(/^cat__type_/, "")}`;
    } else if (normalized.startsWith("cat__topic_")) {
      normalized = `topic:${normalized.replace(/^cat__topic_/, "")}`;
    } else if (normalized.startsWith("cat__")) {
      // Generic cat prefix fallback
      normalized = normalized.replace(/^cat__/, "");
    }

    // Now categorize into four buckets and return requested phrasing
    if (normalized === "price") {
      return "Recommended for you: fair pay, consistent with your past choices.";
    }
    if (normalized === "duration") {
      return "Recommended for you: Matches your preferred duration.";
    }
    if (normalized.startsWith("type:")) {
      const typeVal = normalized.split(":")[1] || "this type";
      // Map some common internal skill names to friendly skill text when possible
      const skillMap: Record<string, string> = {
        image_labeling: "image labeling",
        text_labeling: "text labeling",
        transcription: "transcription",
        voice_recording: "voice recording",
        video_recording: "video recording",
        survey_response: "survey response",
        audio_transcription: "audio transcription",
        translation: "translation",
      };
      const skillText = skillMap[typeVal] || typeVal.replace(/_/g, " ");
      return `Recommended for you: plays to your strengths in ${skillText}.`;
    }
    if (normalized.startsWith("topic:")) {
      const topicVal = normalized.split(":")[1] || "this topic";
      // Friendly fallback for common topics
      const topicMap: Record<string, string> = {
        general: "general knowledge",
        medical: "medical topics",
        psychology: "psychology",
        literature: "literature",
        research: "research",
        ecommerce: "ecommerce",
        technology: "technology",
      };
      const topicText = topicMap[topicVal] || topicVal.replace(/_/g, " ");
      return `Recommended for you: ${topicText}, consistent with your past selections.`;
    }

    // Fallback: try to handle raw simple tokens like 'image_labeling'
    const fallbackMap: Record<string, string> = {
      image_labeling: "Recommended for you: plays to your strengths in image labeling.",
      text_labeling: "Recommended for you: plays to your strengths in text labeling.",
      transcription: "Recommended for you: plays to your strengths in transcription.",
      survey_response: "Recommended for you: plays to your strengths in survey tasks.",
      price: "Recommended for you: fair pay, consistent with your past choices.",
      duration: "Recommended for you: Matches your preferred duration.",
    };

    if (fallbackMap[normalized]) return fallbackMap[normalized];

    // Generic fallback
    return `Recommended for you: matched on ${normalized.replace(/_/g, " ")}.`;
  };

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
    return deduped.map((baseTask) => {
      const stateTask = tasks.find((t) => t.numId === baseTask.numId);

      // Normalize skill fields: prefer camelCase `requiredSkills`, fall back to known snake_case fields
      const requiredSkills = (
        // stateTask may already have camelCase
        (stateTask as any)?.requiredSkills ||
        // or snake_case in state
        (stateTask as any)?.requires_skills ||
        // or the base definition uses requires_skills
        (baseTask as any)?.requires_skills ||
        []
      );

      // Preserve adds_skills explicitly so downstream UI can reliably read it
      const addsSkills = (stateTask as any)?.adds_skills || (baseTask as any)?.adds_skills || [];

      return {
        ...baseTask,
        id: (stateTask as any)?.id || baseTask.id,
        completed: (stateTask as any)?.completed || false,
        locked: (stateTask as any)?.locked ?? baseTask.locked,
        requiredSkills,
        adds_skills: addsSkills,
      };
    });
  }, [tasks]);

  // Keep the top-4 recommended task ids for badges (exposed via recommendedTaskIds).

  const visibleTasks = useMemo(() => {
    const all = displayTasks;
    return all; // base list; sorting/shuffling applied below
  }, [displayTasks]);

  // Show onboarding tooltip for locked tasks
  useEffect(() => {
    if (hydrated && !hasSeenOnboarding && displayTasks.length > 0) {
      // Check if there are any locked tasks
      const hasLockedTasks = displayTasks.some(task => {
        const required = task.requiredSkills || [];
        const isLocked = task.locked && required.length > 0 && !required.every((rs: string) => (stage3_skills || []).includes(rs));
        return isLocked;
      });
      
      if (hasLockedTasks) {
        setShowOnboardingTooltip(true);
      }
    }
  }, [hydrated, hasSeenOnboarding, displayTasks, stage3_skills]);

  // threeOrMoreCompleted not currently used; compute on-demand if needed.

  // Show condition: use per-user stage3 completed flag or show until 3 completed
  const show = (stage3CompletedFlag || (stage3Completed || []).length < 3);

  console.log("Before rendering cards:");
  console.log("  recommendedTaskIds:", recommendedTaskIds);
  console.log("  cycleNumber:", cycleNumber);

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
        const stage3Set = new Set(stage3Completed || []);
        const isCompleted = Boolean(task.completed) || stage3Set.has(task.numId);
        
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
          localStorage.setItem("taskDisplayData_stage3", JSON.stringify(taskDisplayData));
          console.log("Saved task display data:", taskDisplayData);
        } catch (error) {
          console.error("Failed to save task display data:", error);
        }
      }
      

    }
  }, [sortedTasks, recommendedTaskIds, recommendedMap, stage3Completed]);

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

  // Function to dismiss onboarding tooltip
  const dismissOnboardingTooltip = () => {
    setShowOnboardingTooltip(false);
    setHasSeenOnboarding(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("hasSeenTaskOnboarding", "true");
    }
  };

  // Keep behavior identical to page 1: if completion panel is shown, render only that panel.
  // Avoid rendering the full client-only UI until hydration completes to prevent
  // SSR/CSR mismatches (hydration errors). Return a stable placeholder while
  // the client finishes mounting.
  if (!hydrated) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mt-6 p-6 bg-white dark:bg-neutral-900 rounded-md border border-gray-200 dark:border-neutral-700">
          <h2 className="text-2xl font-semibold mb-4">Loading...</h2>
          <p className="text-sm text-muted-foreground">Preparing the page for you.</p>
        </div>
      </div>
    );
  }

  if (showCompletionPanel) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mt-6 p-6 bg-white dark:bg-neutral-900 rounded-md border border-gray-200 dark:border-neutral-700">
          <h2 className="text-2xl font-semibold mb-4">Stage 3 is Complete</h2>
          <p className="mb-2">You have successfully completed all stages.</p>
          <p className="mb-2">Please enter your Prolific ID below and click <em>Save ID</em> so we can mark you as a completed participant. Then, download the CSV file below and upload it to the survey to continue the study.</p>

          <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <input
              id="prolific"
              aria-label="Prolific ID"
              placeholder="Your Prolific ID"
              value={prolificInput}
              onChange={(e) => setProlificInput(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 border rounded bg-white text-sm"
            />
            <div className="flex gap-2">
              <Button
                onClick={async () => {
                  const trimmed = prolificInput.trim();
                  if (!trimmed) {
                    alert("Please enter your Prolific ID before saving.");
                    return;
                  }

                  try {
                    // Get task display data from both stages
                    const stage2Data = typeof window !== "undefined" ? 
                      (() => {
                        try {
                          const saved = localStorage.getItem("taskDisplayData_stage2");
                          return saved ? JSON.parse(saved) : [];
                        } catch (e) {
                          console.error("Failed to retrieve Stage 2 data:", e);
                          return [];
                        }
                      })() : [];

                    const stage3Data = typeof window !== "undefined" ? 
                      (() => {
                        try {
                          const saved = localStorage.getItem("taskDisplayData_stage3");
                          return saved ? JSON.parse(saved) : [];
                        } catch (e) {
                          console.error("Failed to retrieve Stage 3 data:", e);
                          return [];
                        }
                      })() : [];

                    // Send data to server
                    await fetch("https://rec.haielab.org/api/save-prolific-data", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ 
                        prolificId: trimmed,
                        taskDisplayData: {
                          stage2: stage2Data,
                          stage3: stage3Data
                        }
                      }),
                    });

                    // Save locally
                    localStorage.setItem("prolificId", trimmed);
                    setProlificSaved(true);
                    alert("Prolific ID and study data saved successfully!");
                  } catch (err) {
                    console.error("Error:", err);
                    alert("Failed to save. Please try again.");
                  }
                }}
                disabled={prolificSaved}
              >
                Save ID
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                try {
                  // Generate CSV with all task feedback data
                  const feedbacks = taskFeedbacks || [];
                  
                  if (feedbacks.length === 0) {
                    alert("No feedback data available to download.");
                    return;
                  }
                  
                  // Create CSV headers
                  const headers = ['taskId', 'Q1', 'Q2', 'Q3'];
                  
                  // Map feedback data to CSV rows
                  const rows = feedbacks.map((feedback) => {
                    // Parse the comment field to extract Q1, Q2, Q3 answers
                    const comment = feedback.comment || '';
                    let q1 = '', q2 = '', q3 = '';
                    
                    // The comment field structure is: "original comment\n\nQ1: value\nQ2: value\nQ3: value"
                    // Split by double newline to separate original comment from answers
                    const parts = comment.split('\n\n');
                    const answersSection = parts.length > 1 ? parts[parts.length - 1] : comment;
                    
                    // Split by single newlines and extract answers from the answers section
                    const lines = answersSection.split('\n');
                    lines.forEach(line => {
                      if (line.startsWith('Q1: ')) {
                        q1 = line.substring(4); // Remove 'Q1: ' prefix
                      } else if (line.startsWith('Q2: ')) {
                        q2 = line.substring(4); // Remove 'Q2: ' prefix
                      } else if (line.startsWith('Q3: ')) {
                        q3 = line.substring(4); // Remove 'Q3: ' prefix
                      }
                    });
                    
                    return [
                      `"${(feedback.taskId || '').replace(/"/g, '""')}"`, // Properly quote taskId
                      `"${q1.replace(/"/g, '""')}"`, // Properly quote Q1
                      `"${q2.replace(/"/g, '""')}"`, // Properly quote Q2  
                      `"${q3.replace(/"/g, '""')}"` // Properly quote Q3
                    ].join(',');
                  });
                  const csv = [headers.join(','), ...rows].join('\n');
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "task_feedbacks.csv";
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                } catch (err) {
                  console.error("Failed to generate CSV", err);
                }
              }}
              >
                Download CSV
              </Button>
            </div>
          </div>

          {/* End Experiment button in completion panel */}
          {false && (
            <div className="mt-8 pt-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={handleEndExperiment}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded shadow-lg"
              >
                End Experiment
              </button>
            </div>
          )}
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
          <p className="text-sm text-muted-foreground">You need to complete Stage 2 before accessing Stage 3. Please go back to <a className="underline" href="/sites/2">Stage 2</a> to finish it.</p>
        </div>
      </div>
    );
  }

  return (
    <div suppressHydrationWarning={true} className="space-y-6 p-6">
      {prevIncomplete && (
        <div className="p-4 mb-4 rounded-md bg-yellow-50 border border-yellow-200">
          <h2 className="text-lg font-semibold">Previous stage incomplete</h2>
          <p className="text-sm text-muted-foreground">You need to complete Stage 2 before accessing Stage 3. Please go back to <a className="underline" href="/sites/2">Stage 2</a> to finish it.</p>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Available Tasks</h1>
        </div>
      </div>

      {/* Instructions & Submit All for Stage 3 */}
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
              <span className="font-semibold">{(stage3Completed || []).length} Completed</span>
            </div>
            <Button
              onClick={async () => {
                // Mark stage 3 as completed when user clicks Submit All
                try {
                  const completedNumIds = (stage3Completed || []).slice(0, 3);
                  setStage3Completed(completedNumIds);
                  setStage3CompletedFlag(true);
                } catch (err) {
                  console.error("Failed to set stage3Completed in store", err);
                }
                setShowCompletionPanel(true);
              }}
              disabled={useAppStore.getState().getStage3CompletedFlag() || (stage3Completed || []).length < 3}
              className="ml-auto"
            >
              Submit All
            </Button>
          </div>
        </div>
      </div>

      {/* Onboarding Tooltip for Locked Tasks */}
      {showOnboardingTooltip && (
        <div className="relative mb-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex items-center">
                <div className="flex-shrink-0 mr-3">
                  <svg
                    className="h-5 w-5 text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-blue-800">
                    Understanding Task Dependencies
                  </h3>
                  <p className="text-sm text-blue-700 mt-1">
                    Some tasks are initially locked and will unlock after you complete related ones. 
                    Look for tasks that teach the required skills - completing them will unlock more opportunities!
                  </p>
                </div>
              </div>
              <button
                onClick={dismissOnboardingTooltip}
                className="flex-shrink-0 ml-4 text-blue-400 hover:text-blue-600 focus:outline-none"
                aria-label="Dismiss tooltip"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

        {show && (
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {sortedTasks.map((task) => {
          console.log({ task });
          // Determine if task is effectively unlocked for stage 3 based on stage3_skills
          const required: string[] = (task.requiredSkills || []);
          const isUnlockedForStage2 = !task.locked || (required.length === 0) || required.every((rs: string) => (stage3_skills || []).includes(rs));

          // Treat a task as completed if either the task.completed flag is set
          // on the task object or its numId appears in the stage3Completed list.
          const stage3Set = new Set(stage3Completed || []);
          const isCompleted = Boolean(task.completed) || stage3Set.has(task.numId);

          return (
            <Card
              key={task.id}
              className={`relative flex flex-col h-full transition-all hover:shadow-md ${isCompleted ? 'bg-gray-50 border border-gray-200 cursor-not-allowed' : (recommendedTaskIds.has(task.numId) ? 'bg-white border-2 border-green-200' : '')}`}
              onClick={() => {
                // Only allow navigation if effectively unlocked for stage 3 and not completed
                if (isUnlockedForStage2 && !isCompleted) {
                  // remember where we came from so task page can return here
                  try { useAppStore.getState().setTaskReturnPath('/sites/3'); } catch (e) { console.error('Failed to set taskReturnPath to /sites/3', e); }
                  // also include explicit `from` query param to avoid store race conditions
                  router.push(`/sites/task?id=${task.id}&from=/sites/3`);
                }
              }}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{`${toTitleCase(task.type)}: ${toTitleCase(task.name)}`}</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {recommendedTaskIds.has(task.numId) && (
                      <>
                        {topPickNumId === task.numId && (
                          <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                            Top pick for you
                          </span>
                        )}
                      </>
                    )}

                    {/* Completion UI moved to top-level when showCompletionPanel is true. */}
                    {/* Unlock preview badge: show if completing this task grants skills that would unlock locked tasks */}
                    {/* unlock-preview badge removed from header; rendered in 'Requires' area for locked tasks below */}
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
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">${task.price.toFixed(2)}</span>
                  </span>
                  {/* Fairness label removed per request */}
                </div>
                {/* Friendly recommended message (moved here under the topic/duration row) */}
                {recommendedMap.get(task.numId)?.top_feature && (
                  <div className="mt-2">
                    <span className="inline-flex items-center rounded-full bg-green-50 px-3 py-1 text-sm font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                      {friendlyTopFeatureMessage(recommendedMap.get(task.numId)!.top_feature)}
                    </span>
                  </div>
                )}
                {/* Recommender score badge (subtle) */}
                {recommendedMap.get(task.numId) && (
                  <div className="mt-2 flex items-center gap-3">
                    {(() => {
                      const rec = recommendedMap.get(task.numId)!;
                      // Show score as percent, round to nearest integer
                      const pct = Math.round((rec.score ?? 0) * 100);
                      // Compute hourly estimate when duration is available
                      const dur = Number(task.duration || 0);
                      let hourlyBadge = null;
                      if (dur && dur > 0) {
                        const hourly = (Number(task.price) / dur) * 60;
                        const formatted = hourly.toFixed(2);
                        hourlyBadge = (
                          <span className="inline-flex items-center rounded-full bg-white/90 border border-green-100 px-2 py-0.5 text-xs font-medium text-green-700 shadow-sm">
                            {`Approximately $${formatted}/hr`}
                          </span>
                        );
                      }
                      return (
                        <>
                          <span className="inline-flex items-center rounded-full bg-white/90 border border-green-100 px-2 py-0.5 text-xs font-medium text-green-700 shadow-sm">
                            {`${pct}% matches you`}
                          </span>
                          {hourlyBadge}
                        </>
                      );
                    })()}
                  </div>
                )}
              </CardHeader>
              <CardContent className="flex-1 pb-[60px]">
                <p className="text-sm text-muted-foreground mb-4">
                  {task.description}
                </p>

                {/* Price is displayed in the header next to time/questions to avoid duplication */}
                {/* removed placeholder - badge box will be bottom-anchored with controlled margin */}

                {/* Bottom-anchored unified requires/unlock-preview box so it appears above the action button consistently */}
                {(() => {
                  const hasRequirements = (task.requiredSkills || []).length > 0;
                  const adds = Array.isArray((task as any).adds_skills) ? (task as any).adds_skills : [];
                  const unlockedIds = new Set<number>();
                  adds.forEach((skill: string) => {
                    displayTasks
                      .filter((t: any) => t.numId !== task.numId && t.locked && Array.isArray(t.requiredSkills) && t.requiredSkills.includes(skill))
                      .forEach((t: any) => unlockedIds.add(t.numId));
                  });
                  const totalUnlock = unlockedIds.size;

                  const shouldShowBox = (hydrated ? (!isUnlockedForStage2 && hasRequirements) : hasRequirements) || totalUnlock > 0;
                  if (!shouldShowBox) return null;

                  const requirementLabels = (task.requiredSkills || []).map((s: string) => userSkillsMapping[s as keyof typeof userSkillsMapping] ?? s.replace(/_/g, ' '));
                  const addsLabels = adds.map((s: string) => userSkillsMapping[s as keyof typeof userSkillsMapping] ?? s.replace(/_/g, ' '));

                  return (
                    <div className="absolute left-6 right-6 bottom-[90px] px-0">
                      <div className="w-full bg-gray-100 text-gray-800 border border-gray-200 rounded-md px-3 py-2 text-sm space-y-1">
                        {hasRequirements && (hydrated ? (!isUnlockedForStage2) : true) && (
                          <div className="text-sm text-gray-800 dark:text-gray-200">
                            To unlock this: complete one task with these skills:
                            <span className="ml-2 inline-flex items-center gap-2">
                              {requirementLabels.map((label: string, idx: number) => (
                                <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/90 dark:bg-neutral-900/80 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-neutral-700 shadow-sm">
                                  {label}
                                </span>
                              ))}
                            </span>
                          </div>
                        )}

                        {totalUnlock > 0 && (
                          <div className="text-sm text-gray-800">
                            By completing this you unlock {totalUnlock} {totalUnlock === 1 ? 'task' : 'tasks'} that require:
                            <span className="ml-2 inline-flex items-center gap-2">
                              {addsLabels.map((label: string, idx: number) => (
                                <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/90 dark:bg-neutral-900/80 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-neutral-700 shadow-sm">
                                  {label}
                                </span>
                              ))}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className={hydrated ? ( (task.locked && isUnlockedForStage2 && !task.completed) ? "absolute left-6 right-6 bottom-[90px]" : "hidden" ) : "hidden"}>
                  <span className="inline-flex w-full justify-center items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
                    Unlocked
                  </span>
                </div>
              </CardContent>
              
                <CardFooter className="mt-auto h-14 pt-0 px-6">
                <Button
                  onClick={(e) => {
                      e.stopPropagation();
                      // Only navigate if effectively unlocked for stage 3 and not completed
                      if (isUnlockedForStage2 && !isCompleted) {
                        try { useAppStore.getState().setTaskReturnPath('/sites/3'); } catch { }
                        router.push(`/sites/task?id=${task.id}&from=/sites/3`);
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

