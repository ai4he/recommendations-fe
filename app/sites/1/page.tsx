"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Recommendation, useAppStore } from "@/hooks/useAppStore";
import { useRouter } from "next/navigation";
import { Clock, FileText, Lock, CheckCircle, RotateCcw, DollarSign } from "lucide-react";
import { use, useEffect, useMemo, useState } from "react";
import { initialTasks } from "@/data/initialTasks";
import { advancedTasks } from "@/data/advancedTasks";
import { introTasks } from "@/data/IntroTasks";
import { Task } from "@/hooks/useAppStore";

const userSkillsMapping = {
  transcription: "Medical Transcription",
  image_labeling: "Image Labeling",
  text_labeling: "Text Labeling",
  voice_recording: "Voice Recording",
  video_recording: "Video Recording",
  survey_response: "Survey Response",
  audio_processing: "Audio Processing",
  medical_terminology: "Medical Terminology",
  image_annotation: "Image Annotation",
  data_entry: "Data Entry",
  computer_vision: "Computer Vision",
  content_analysis: "Content Analysis",
  natural_language_processing: "Natural Language Processing",
  ai_training: "AI Training",
  content_moderation: "Content Moderation",
  market_research: "Market Research",
  legal_terminology: "Legal Terminology",
  medical_image_segmentation: "Medical Image Segmentation",
  social_media: "Social Media",
};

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
  const setRecommendedTasks = useAppStore((state) => state.setRecommendedTasks);
  const userSkills = useAppStore((state) => state.userSkills);
  const feedbackHistory = useAppStore((state) => state.feedbackHistory);

  const router = useRouter();
  const resetApp = useAppStore((state) => state.resetApp);
  const cycleNumber = useAppStore(s => s.currentCycle);
  const [isLoadingRecommendations, setIsLoadingRecommendations] =
    useState(false);
  const [isNavigatingAway, setIsNavigatingAway] = useState(false);
  const [showCompletionPanel, setShowCompletionPanel] = useState(false);
  const [completionCode, setCompletionCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Set entry point to "tasks" when this component mounts
  const { setEntryPoint } = useAppStore();
  const setInitial3 = useAppStore((s) => s.setInitial3);
  useEffect(() => {
    setEntryPoint("tasks");
  }, [setEntryPoint]);


  const handleStartOver = () => {
    if (
      confirm(
        "Are you sure you want to start over? This will clear all your progress and reset the application."
      )
    ) {
      resetApp();
      window.location.href = "/sites/tasks"; // Force a full page reload to reset the state
    }
  };

  // Check if we should redirect to feedback page
  useEffect(() => {
    // Solo ejecutar si no estamos ya en la página de feedback
    if (
      typeof window !== "undefined" &&
      window.location.pathname === "/sites/feedback"
    ) {
      return;
    }

    const completedCount = tasks.filter((t) => t.completed).length;

    // El ciclo actual es el número de entradas en feedbackHistory
    // Si feedbackHistory.length = 0, estamos en el ciclo 0
    // Si feedbackHistory.length = 1, estamos en el ciclo 1, etc.

    // Solo redirigir si:
    // 1. Tenemos 3 o más tareas completadas
    // 2. Estamos en los ciclos 0, 1, o 2
    // 3. No estamos navegando
    const shouldRedirect =
      completedCount >= 3 &&
      cycleNumber < 3 && // Solo hasta el ciclo 2
      !isNavigatingAway;

    console.log("TasksPage - Navigation check:", {
      completedCount,
      cycleNumber,
      shouldRedirect,
      currentPath:
        typeof window !== "undefined" ? window.location.pathname : "",
      isNavigatingAway,
      feedbackHistoryLength: feedbackHistory.length,
    });

    if (shouldRedirect) {
      console.log("TasksPage - Redirecting to feedback page");
      setIsNavigatingAway(true);
      // Usar setTimeout para asegurar que el render actual se complete
      const timer = setTimeout(() => {
        router.push("/sites/feedback");
      }, 100); // Aumentar el delay ligeramente
      return () => clearTimeout(timer);
    }
  }, [tasks, feedbackHistory.length, router, isNavigatingAway]); // Cambiar la dependencia

  useEffect(() => {
    const fetchRecommendationsIfNeeded = async () => {
      console.log("TasksPage useEffect: Checking recommendations...");
      console.log("  cycleNumber:", cycleNumber);
      console.log("  recommendedTasks.length:", recommendedTasks?.length);
      console.log("  isLoadingRecommendations:", isLoadingRecommendations);

      // We only fetch recommendations for cycle 2 and beyond.
      if (cycleNumber > 0 && !isLoadingRecommendations) {
        // Avoid fetching if we already have recommendations for the current cycle
        if (recommendedTasks.length > 0) {
          console.log(
            "TasksPage useEffect: Recommendations already exist for this cycle, skipping fetch."
          );
          return;
        }

        console.log(
          "TasksPage useEffect: Conditions met, fetching recommendations..."
        );
        setIsLoadingRecommendations(true);
        const taken_tasks = getTakenTaskIds();

            // Always use introTasks as the canonical base for this page
            const tasks_payload = (introTasks as Task[]).map((task: Task) => ({
          Task: task.numId,
          Skill: 1, // Placeholder, adjust as needed
          Length: task.duration || 0,
          type: task.type,
          price: task.price,
          num_questions: task.numQuestions || 0,
          duration: task.duration || 0,
          topic: task.topic || "",
        }));

        try {
          const response = await fetch(
            "http://localhost:5000/api/recommend_unsupervised_with_feat",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                taken_tasks,
                tasks_payload,
                user_skills: userSkills,
              }),
            }
          );

          if (!response.ok) {
            throw new Error("Failed to fetch recommendations");
          }

          const recommendations = await response.json();
          console.log("Fetched recommendations:", recommendations);

          // The API returns an array directly, not an object with a .recommended property
          const recommendedList = Array.isArray(recommendations)
            ? recommendations
            : [];

          // Sort recommendations by score and take the top 5
          const top5Recommended = [...recommendedList]
            .sort((a: Recommendation, b: Recommendation) => b.score - a.score)
            .slice(0, 5);

          console.log("Top 5 recommended:", top5Recommended);

          // Create a new recommendations object that matches the expected type in the store
          const top5RecommendationsResult = {
            recommended: top5Recommended,
            blocked: [], // Assuming no blocked tasks from this endpoint
            all_fair_tasks: [],
            all_unfair_tasks: [],
          };

          const taskSource = introTasks as Task[];

          // Pass the top 5 to replaceTasks to correctly lock/unlock tasks and set recommendations
          replaceTasks(taskSource, top5RecommendationsResult);
        } catch (error) {
          console.error("Error fetching recommendations:", error);
        } finally {
          setIsLoadingRecommendations(false);
        }
      }
    };
    console.log("Getting recommendations");

    fetchRecommendationsIfNeeded();
  }, [
    cycleNumber,
    getTakenTaskIds,
    setRecommendedTasks,
    userSkills,
    replaceTasks,
    isLoadingRecommendations,
    recommendedTasks.length,
  ]);

  const recommendedTaskIds = useMemo(() => {
    console.log({ recommendedTasks });
    return new Set(recommendedTasks?.map((t) => t.task) || []);
  }, [recommendedTasks]);

  const displayTasks = useMemo(() => {
    // Always display tasks from introTasks for this page
    const baseTasks = introTasks as Task[];

    // Merge the dynamic state (like 'completed' or 'locked' status) from the store
    // into the static task definitions.
    return baseTasks.map((baseTask: Task) => {
      const stateTask = tasks.find((t) => t.numId === baseTask.numId);
      return {
        ...baseTask,
        id: stateTask?.id || baseTask.id, // Use the ID from the state if available
        completed: stateTask?.completed || false,
        locked: stateTask?.locked ?? baseTask.locked, // Use locked status from state, fallback to definition
      };
    });
  }, [cycleNumber, tasks]);

  console.log("Before rendering cards:");
  console.log("  recommendedTaskIds:", recommendedTaskIds);
  console.log("  cycleNumber:", cycleNumber);

  // Sort tasks: recommended first, then by price descending
  const sortedTasks = [...displayTasks]
    .filter((t) => !t.completed) // hide completed tasks from the Tasks Home listing
    .sort((a, b) => {
    const aIsRecommended = recommendedTaskIds.has(a.numId);
    const bIsRecommended = recommendedTaskIds.has(b.numId);

    if (aIsRecommended && !bIsRecommended) {
      return -1; // a comes first
    }
    if (!aIsRecommended && bIsRecommended) {
      return 1; // b comes first
    }

    // If both have the same recommendation status, sort by price
    return b.price - a.price;
  });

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

  return (
    <div className="space-y-6 p-6">
      {!showCompletionPanel && (
        <>
          <h1 className="text-2xl font-bold">Available Tasks</h1>
          <div>
            <div className="mt-2 bg-gray-100 dark:bg-neutral-800 p-4 rounded-md border border-gray-200 dark:border-neutral-700">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-semibold mb-2">Instructions</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      In this stage, you will need to complete <strong>3 tasks</strong>.
                      These are example tasks similar to those found on crowdsourcing platforms.
                      To begin, select one task that you prefer the most and click "Start Task" and follow the directions.
                      After you finish, you’ll be able to choose another until three tasks are completed.
                      After completing three tasks, you will be able to click "Submit All" to proceed.
                    </p>
                  </div>
                </div>
                <div className="ml-4 text-right">
                  <div className="mb-2 text-sm text-gray-700 dark:text-gray-200">
                    <span className="font-semibold">{tasks.filter((t: Task) => t.completed).length} Completed</span>
                  </div>
                  <Button
                    onClick={async () => {
                        const completedCount = tasks.filter((t: Task) => t.completed).length;
                        if (completedCount >= 3) {
                          // use sample code for now
                          const sample = 'Stage1Pass';
                          // Save the numId of the three completed tasks as initial3
                          const completedNumIds = tasks.filter((t: Task) => t.completed).map((t: Task) => t.numId).slice(0,3);
                          try {
                            setInitial3(completedNumIds);
                          } catch (err) {
                            console.error('Failed to set initial3 in store', err);
                          }
                          setCompletionCode(sample);
                          setShowCompletionPanel(true);
                        }
                      }}
                    disabled={tasks.filter((t: Task) => t.completed).length < 3}
                    className="ml-auto"
                  >
                    Submit All
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {showCompletionPanel ? (
        <div className="mt-6 p-6 bg-white dark:bg-neutral-900 rounded-md border border-gray-200 dark:border-neutral-700">
          <h2 className="text-2xl font-semibold mb-4">Stage 1 is Complete</h2>
          <p className="mb-4">Here is your completion code. Copy it and return to Qualtrics to continue the survey.</p>
          <div className="flex items-center gap-4">
            <div className="font-mono text-lg bg-gray-100 dark:bg-neutral-800 px-3 py-2 rounded">{completionCode}</div>
            <Button
              onClick={async () => {
                if (!completionCode) return;
                await navigator.clipboard.writeText(completionCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? 'Copied' : 'Copy Code'}
            </Button>
            <a href="https://clemson.ca1.qualtrics.com/jfe/form/SV_0vsvk97l1Si8JwO" target="_blank" rel="noopener noreferrer">
              <Button variant="outline">Go to Qualtrics survey</Button>
            </a>
          </div>
        </div>
      ) : (
      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
        {sortedTasks.map((task) => {
          console.log({ task });
          return (
              <Card
              key={task.id}
              className="flex flex-col h-full transition-all hover:shadow-md"
              onClick={() =>
                task.locked !== true && router.push(`/sites/task?id=${task.id}`)
              }
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{`${toTitleCase(task.type)}: ${toTitleCase(task.name)}`}</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {recommendedTaskIds.has(task.numId) && cycleNumber > 0 && (
                      <>
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                          Recommended
                        </span>
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                          Score: {recommendedTasks.find((t) => t.task === task.numId)?.score.toFixed(2)}
                        </span>
                        {recommendedTasks.find((t) => t.task === task.numId)?.top_feature && (
                          <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
                            Picked for you because: {recommendedTasks.find((t) => t.task === task.numId)?.top_feature}
                          </span>
                        )}
                        {(task as Task).locked && ((task as Task).requiredSkills ?? []).length > 0 && (
                          <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-200/40">
                            {(() => {
                              const skills = ((task as Task).requiredSkills ?? []).map((s: string) => userSkillsMapping[s as keyof typeof userSkillsMapping] ?? s);
                              return skills.length === 1
                                ? `Requires "${skills[0]}" skill`
                                : `Requires skills: ${skills.join(', ')}`;
                            })()}
                          </span>
                        )}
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
                    {/* Permanently blurred duration (no reveal) */}
                    <span
                      className="inline-block max-w-[6ch] overflow-hidden whitespace-nowrap rounded px-1 py-0.5 blur-sm"
                      aria-hidden={true}
                    >
                      {task.duration ?? "N/A"} min
                    </span>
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
                    {/* Questions count */}
                    <span className="flex items-center gap-1">
                      <span className="inline-block max-w-[4ch] overflow-hidden whitespace-nowrap rounded px-1 py-0.5 blur-sm" aria-hidden={true}>
                        {task.numQuestions ?? "?"} questions
                      </span>
                      <span className="mx-2">•</span>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="inline-block max-w-[8ch] overflow-hidden whitespace-nowrap rounded px-1 py-0.5 blur-sm" aria-hidden={true}>
                          ${task.price.toFixed(2)}
                        </span>
                      </div>
                    </span>
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-muted-foreground mb-4">
                  {task.description}
                </p>

                {/* Price displayed in header next to questions - removed duplicate payment block here */}
              </CardContent>
              {userSkills.length > 0 && (
                <div className="px-4 pb-2">
                  <ul className="flex flex-wrap gap-2">
                    {userSkills.map(
                      (skill) =>
                        (task as Task).requiredSkills?.includes(skill) && (
                          <li 
                            key={skill}
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                          >
                            {userSkillsMapping[skill as keyof typeof userSkillsMapping]}
                          </li>
                        )
                    )}
                  </ul>
                </div>
              )}
              <CardFooter className="mt-auto pt-2">
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/sites/task?id=${task.id}`);
                  }}
                  disabled={task.locked === true}
                  className="w-full"
                >
                  {getButtonContent(task.locked === true, task.completed)}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      )}
    </div>
  );
}
