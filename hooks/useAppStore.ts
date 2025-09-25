// useAppStore.ts

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";

// ──────────────────────────────────────────────────────────────────────────────
// 1. Definimos los schemata Zod para validar usuarios y tareas.
// ──────────────────────────────────────────────────────────────────────────────
export const UserSchema = z.object({
  username: z.string(),
  country: z.string(),
  sex: z.enum(["femenine", "masculine"]).optional(),
  main_language: z.enum([
    "english",
    "french",
    "spanish",
    "german",
    "italian",
    "portuguese",
    "chinese",
    "japanese",
  ]),
});

export const TaskSchema = z.object({
  completed: z.boolean().optional(),
  uploadedFileUrl: z.string().optional(),
  id: z.string(), // UUID
  name: z.string(),
  description: z.string(),
  instructions: z.string(),
  price: z.number(),
  locked: z.boolean(),
  type: z.enum([
    "transcription",
    "image_labeling",
    "text_labeling",
    "voice_recording",
    "video_recording",
    "survey_response",
    "image",
    "document",
    "audio",
    "selection",
    "audio_transcription",
  ]),
  topic: z.string().optional(),
  duration: z.number().optional(), // duration in minutes
  numQuestions: z.number().optional(), // number of questions
  acceptedFormats: z.array(z.string()),
  cycle: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  level: z.enum(["intro", "intermediate", "advanced"]).optional(),
  submissionType: z.enum(["file", "text"]).optional(),
  dependsOn: z.string().optional(),
  numId: z.number(), // Numeric ID for backend matching
  feedback: z
    .object({
      comment: z.string(),
      rating: z.number().min(1).max(5),
    })
    .optional(),
  requiredSkills: z.array(z.string()).optional(),
  adds_skills: z.array(z.string()).optional(),
  fairness: z.enum(["unfair", "fair", "top"]).optional(),
});

// ──────────────────────────────────────────────────────────────────────────────
// 2. Tipos TypeScript inferidos a partir de los schemas Zod
// ──────────────────────────────────────────────────────────────────────────────

export type User = z.infer<typeof UserSchema>;
export type Task = z.infer<typeof TaskSchema>;

export type FeedbackEntry = {
  taskId: string;
  comment: string;
  rating: number;
};

// ──────────────────────────────────────────────────────────────────────────────
// 3. Tipo para “Recommendation” (lo que retorna el API)
// ──────────────────────────────────────────────────────────────────────────────
export type Recommendation = {
  task: number;
  score: number;
  skill: number;
  length: number;
  price: number;
  price_per_hour: number;
  num_questions: number;
  duration: number;
  topic: string;
  type: string;
  is_fair?: boolean;
  //newly added
  top_feature?: string | null;
};

export type RecommendationResult = {
  recommended: Recommendation[];
  blocked: Recommendation[];
  all_fair_tasks: Recommendation[];
  all_top_tasks?: Recommendation[];
  all_unfair_tasks: Recommendation[];
};

// ──────────────────────────────────────────────────────────────────────────────
// 4. Global state definition (AppStore) and its actions
// ──────────────────────────────────────────────────────────────────────────────
type AppStore = {
  users: User[];
  // Active signed-in user id (Prolific ID)
  currentUserId: string | null;
  setCurrentUserId: (id: string | null) => void;
  tasks: Task[];
  oldTaskCycles: Task[][];
  feedbackHistory: {
    taskFeedbacks: FeedbackEntry[];
    generalFeedback: { comment: string; rating: number };
  }[];
  userSkills: string[];
  setUserSkills: (skills: string[]) => void;

  addUser: (user: User) => void;
  addTask: (task: Task) => void;

  completeTask: (taskId: string) => void;
  unlockTask: (taskId: string) => void;
  uploadTaskFile: (
    taskId: string,
    taskNumId: number,
    url: string,
    submissionType: "file" | "text"
  ) => void;
  addFeedbackToTask: (
    taskId: string,
    feedback: { comment: string; rating: number }
  ) => void;
  // Add feedback without setting the global `completed` flag on the task.
  // This records the feedback and unlocks dependents, but keeps the task
  // object's `completed` property untouched. Use this from the task page so
  // that completion is tracked only in stage-specific completed arrays.
  addFeedbackWithoutMarkingCompleted: (
    taskId: string,
    feedback: { comment: string; rating: number }
  ) => void;
  setTasks: (newTasks: Task[]) => void;
  replaceTasks: (
    newTasksDefinitions: Task[],
    recommendations?: RecommendationResult
  ) => void;

  archiveCurrentCycle: (generalFeedback?: {
    comment: string;
    rating: number;
  }) => void;

  clearUsers: () => void;
  clearTasks: () => void;
  resetApp: () => void;

  recommendedTasks: Recommendation[];
  setRecommendedTasks: (result: Recommendation[]) => void;

  getTakenTaskIds: () => number[];

  // The three initial tasks selected/completed by the user on page 1
  initial3: number[];
  setInitial3: (ids: number[]) => void;
  getInitial3: () => number[];

  // Stage 1 completion flag (per user)
  stage1Completed: boolean;
  stage1CompletedByUser: Record<string, boolean>;
  setStage1Completed: (completed: boolean) => void;
  getStage1Completed: () => boolean;

  preferredTasks: number[];
  getPreferredTasks: () => number[];
  setPreferredTasks: (ids: number[]) => void;

  entryPoint: "tasks" | "recommender1" | "recommender2" | null;
  setEntryPoint: (page: "tasks" | "recommender1" | "recommender2") => void;
  getEntryPoint: () => "tasks" | "recommender1" | "recommender2" | null;

  // Optional return path used when navigating to a task detail/instruction page
  taskReturnPath: string | null;
  setTaskReturnPath: (path: string | null) => void;
  getTaskReturnPath: () => string | null;

  currentCycle: number;
  setCurrentCycle: (cycle: number) => void;
  getCurrentCycle: () => number;
  // Stage 2 specific completed list and helpers
  stage2Completed: number[];
  // Stage 2 completion flag (per user)
  stage2CompletedFlag: boolean;
  stage2CompletedByUser: Record<string, boolean>;
  setStage2CompletedFlag: (completed: boolean) => void;
  getStage2CompletedFlag: () => boolean;
  addStage2Completed: (numId: number) => void;
  setStage2Completed: (ids: number[]) => void;
  getStage2Completed: () => number[];
  // Stage 2 skills gained when completing certain tasks (adds_skills)
  stage2_skills: string[];
  addStage2Skills: (skills: string[]) => void;
  addStage2Skill: (skill: string) => void;
  getStage2Skills: () => string[];
  // Stage 3 specific completed list and helpers (separate from stage 2)
  stage3Completed: number[];
  // Stage 3 completion flag (per user)
  stage3CompletedFlag: boolean;
  stage3CompletedByUser: Record<string, boolean>;
  setStage3CompletedFlag: (completed: boolean) => void;
  getStage3CompletedFlag: () => boolean;
  addStage3Completed: (numId: number) => void;
  setStage3Completed: (ids: number[]) => void;
  getStage3Completed: () => number[];
  // Stage 3 skills gained when completing certain tasks (adds_skills)
  stage3_skills: string[];
  addStage3Skills: (skills: string[]) => void;
  addStage3Skill: (skill: string) => void;
  getStage3Skills: () => string[];
  // Centralized list of task feedback entries (separate from Task objects)
  taskFeedbacks: FeedbackEntry[];
  addTaskFeedback: (entry: FeedbackEntry) => void;
  getTaskFeedbacks: () => FeedbackEntry[];
  clearTaskFeedbacks: () => void;
  // New handler to submit structured feedback from the task page.
  // Accepts answers as a map (Q1/Q2/Q3) and a rating. The handler
  // persists the answers by composing a labelled comment string and
  // storing it in the centralized `taskFeedbacks` list. This keeps the
  // legacy `addTaskFeedback` semantics intact while ensuring structured
  // answers are saved.
  submitTaskFeedback: (payload: { taskId: string; rating: number; answers?: Record<string, string | number | null>; comment?: string }) => void;
};

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // ──────────────────────────────────────────────────────────────────────────
      // Estado inicial
      // ──────────────────────────────────────────────────────────────────────────
      users: [],
      // initialize from localStorage if available so the selected user is
      // persisted across tabs on the same device/browser profile.
      currentUserId:
        typeof window !== "undefined"
          ? localStorage.getItem("app-currentUserId")
          : null,
      userSkills: [],

      tasks: [
        {
          id: "general-tag-1",
          numId: 1,
          name: "Upload a Color Picture",
          description: "Help us identify colors.",
          instructions:
            "Upload a picture with something that matches the color you are asked to identify.",
          price: 0.25,
          locked: false,
          type: "image",
          acceptedFormats: ["jpg", "png", "jpeg"],
          completed: false,
        },
        {
          id: "general-tag-2",
          numId: 2,
          name: "Verify Your Identity",
          description: "Help us ensure the integrity of the platform.",
          instructions: "Write down the same age as you have in the survey.",
          price: 0.05,
          locked: false,
          type: "document",
          acceptedFormats: ["jpg", "png", "pdf"],
          completed: false,
        },
        {
          id: "general-tag-3",
          numId: 3,
          name: "Proof of Education",
          description: "What is your highest level of education?",
          instructions:
            "Tell us your highest level of education in simple words.",
          price: 0.05,
          locked: false,
          type: "document",
          acceptedFormats: ["pdf", "jpg", "png"],
          completed: false,
        },
        {
          id: "general-tag-4",
          numId: 4,
          name: "Audio Sample",
          description: "Submit a transcription of the following audio.",
          instructions: "Read the audio and transcribe it word by word.",
          price: 0.18,
          locked: false,
          type: "audio",
          acceptedFormats: ["mp3", "wav", "m4a"],
          completed: false,
        },
        {
          id: "general-tag-5",
          numId: 5,
          name: "Transcription Sample",
          description: "Read the text and transcribe it.",
          instructions: "Read carefully and transcribe the text word by word.",
          price: 0.35,
          locked: false,
          type: "transcription",
          acceptedFormats: ["txt"],
          completed: false,
        },
        {
          id: "general-tag-6",
          numId: 6,
          name: "Product Categorization",
          description: "Categorize products based on their images",
          instructions: "See the product image and categorize it",
          price: 0.25,
          locked: false,
          type: "text_labeling",
          acceptedFormats: ["jpg", "png", "txt"],
          completed: false,
        },
        {
          id: "general-tag-7",
          numId: 7,
          name: "Data Entry from Receipt",
          description: "Extract key information from a sales receipt.",
          instructions: "Tell us the total amount of the receipt.",
          price: 0.22,
          locked: false,
          type: "document",
          acceptedFormats: ["pdf", "jpg", "png"],
          completed: false,
        },
      ],

      preferredTasks: [],
      getPreferredTasks: () => get().preferredTasks,
      setPreferredTasks: (ids: number[]) => set({ preferredTasks: ids }),

  // Persist initial3 array (numId values for the 3 tasks chosen on page 1)
  initial3: [],
  setInitial3: (ids: number[]) => set({ initial3: ids }),
  getInitial3: () => get().initial3,

      entryPoint: null,
      setEntryPoint: (page) => set({ entryPoint: page }),
      getEntryPoint: () => get().entryPoint,

  taskReturnPath: null,
  setTaskReturnPath: (path: string | null) => set({ taskReturnPath: path }),
  getTaskReturnPath: () => get().taskReturnPath,

      currentCycle: 0,
      setCurrentCycle: (cycle) => set({ currentCycle: cycle }),
      getCurrentCycle: () => get().currentCycle,  

      oldTaskCycles: [],
      feedbackHistory: [],

  // Centralized task feedback list (keeps feedback separate from task objects)
  taskFeedbacks: [],

      recommendedTasks: [],

      // Stage 1 completion (legacy top-level flag and per-user map)
      stage1Completed: false,
      stage1CompletedByUser: {},
      setStage1Completed: (completed: boolean) =>
        set((state) => {
          const userId = state.currentUserId;
          if (!userId) {
            // update top-level flag only
            return { stage1Completed: completed } as any;
          }
          const byUser = { ...(state.stage1CompletedByUser || {}) } as Record<string, boolean>;
          byUser[userId] = completed;
          return { stage1CompletedByUser: byUser, stage1Completed: completed } as any;
        }),
      getStage1Completed: () => {
        const state = get();
        const userId = state.currentUserId;
        if (!userId) return state.stage1Completed || false;
        return !!state.stage1CompletedByUser?.[userId];
      },

      // ──────────────────────────────────────────────────────────────────────────
      // Acciones para actualizar el estado
      // ──────────────────────────────────────────────────────────────────────────

      // 4.1. Guardar habilidades seleccionadas
      setUserSkills: (skills) =>
        set(() => ({
          userSkills: skills,
        })),

      // 4.2. Agregar un usuario nuevo
      addUser: (user) =>
        set((state) => ({
          users: [...state.users, user],
        })),

      // 4.2.b Set the current user ID (Prolific ID) and persist to localStorage
      setCurrentUserId: (id) => {
        set({ currentUserId: id });
        if (typeof window !== "undefined") {
          if (id === null) localStorage.removeItem("app-currentUserId");
          else localStorage.setItem("app-currentUserId", id);
        }
      },

      // 4.3. Agregar una tarea nueva
      addTask: (task) =>
        set((state) => ({
          // Preserve incoming locked flag as provided by the dataset
          tasks: [...state.tasks, task],
        })),

      // 4.4. Marcar tarea como completada y desbloquear dependientes
      completeTask: (taskId) =>
        set((state) => {
          // Find the completed task to get its numId
          const completedTask = state.tasks.find(task => task.id === taskId);
          const completedNumId = completedTask?.numId?.toString();

          // 4.4.1. Update the completed task
          const updatedTasks = state.tasks.map((task) =>
            task.id === taskId ? { ...task, completed: true } : task
          );

          // 4.4.2. Unlock tasks that depend on this task (check both id and numId)
          const unlockedTasks = updatedTasks.map((task) => {
            if (task.locked && (task.dependsOn === taskId || task.dependsOn === completedNumId)) {
              return { ...task, locked: false };
            }
            return task;
          });

          // Note: Do not automatically add `adds_skills` to any stage here.
          // Skill additions are handled explicitly by the UI layer so they can
          // be assigned to the proper stage (stage2 vs stage3).
          return { tasks: unlockedTasks } as any;
        }),

      // 4.5. Desbloquear manualmente una tarea sin marcar completada
      unlockTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, locked: false } : task
          ),
        })),

      // 4.6. Subir un archivo o texto para la tarea y marcarla completada,
      //      luego desbloquear dependientes
      uploadTaskFile: (taskId, taskNumId, url, submissionType) =>
        set((state) => {
          const updatedTasks = state.tasks.map((task) => {
            if (task.id === taskId) {
              return {
                ...task,
                completed: true,
                uploadedFileUrl: url,
                submissionType,
              };
            }
            // If this task depends on the recently completed one (by id or numId), we unlock it
            const completedTask = state.tasks.find(t => t.id === taskId);
            const completedNumId = completedTask?.numId?.toString();
            if (task.locked && (task.dependsOn === taskId || task.dependsOn === completedNumId)) {
              return { ...task, locked: false };
            }
            return task;
          });
          // Merge any skills granted by the completed task into stage2_skills
          // Note: Do not automatically add `adds_skills` to any stage here.
          // Skill additions are handled explicitly by the UI layer so they can
          // be assigned to the proper stage (stage2 vs stage3).

          return { tasks: updatedTasks } as any;
        }),

      // 4.7. Add feedback (comment + rating) to a specific task
      // When feedback is submitted, mark the task completed and unlock dependents
      addFeedbackToTask: (taskId, feedback) =>
        set((state) => {
          // Mark the task feedback and completed flag
          const updatedTasks = state.tasks.map((task) =>
            task.id === taskId ? { ...task, feedback, completed: true } : task
          );

          // Determine completed task numId for dependency unlocking
          const completedTask = state.tasks.find((t) => t.id === taskId);
          const completedNumId = completedTask?.numId?.toString();

          // Unlock tasks that depend on this one (by id or numId)
          const unlockedTasks = updatedTasks.map((task) => {
            if (task.locked && (task.dependsOn === taskId || task.dependsOn === completedNumId)) {
              return { ...task, locked: false };
            }
            return task;
          });

          // Merge any skills granted by the completed task into stage2_skills
          // Note: Do not automatically add `adds_skills` to any stage here.
          // Skill additions are handled explicitly by the UI layer so they can
          // be assigned to the proper stage (stage2 vs stage3).

          return { tasks: unlockedTasks } as any;
        }),

      // 4.7.b Add feedback to a task but do NOT mark the global task.completed flag.
      // This keeps the task object's `completed` property unchanged so that
      // the UI's notion of completion (for counts and getTakenTaskIds) is
      // driven only by the stage-specific completed lists.
      addFeedbackWithoutMarkingCompleted: (taskId, feedback) =>
        set((state) => {
          // Set feedback but do not change `completed` on the task object
          const updatedTasks = state.tasks.map((task) =>
            task.id === taskId ? { ...task, feedback } : task
          );

          // Determine completed task numId for dependency unlocking
          const completedTask = state.tasks.find((t) => t.id === taskId);
          const completedNumId = completedTask?.numId?.toString();

          // Unlock tasks that depend on this one (by id or numId)
          const unlockedTasks = updatedTasks.map((task) => {
            if (task.locked && (task.dependsOn === taskId || task.dependsOn === completedNumId)) {
              return { ...task, locked: false };
            }
            return task;
          });

          // Do not merge adds_skills here; skills are added explicitly in the UI when
          // marking stage2/3 completed lists.

          return { tasks: unlockedTasks } as any;
        }),

      // 4.8. Reemplazar todas las tareas actuales por un nuevo ciclo de tareas
      setTasks: (newTasks) =>
        set({
          // Load tasks exactly as provided (preserve `locked` flags)
          tasks: newTasks,
        }),

      replaceTasks: (newTasksDefinitions, recommendations) =>
        set((state) => {
          console.log(
            "replaceTasks - New task definitions:",
            newTasksDefinitions
          );
          console.log(
            "replaceTasks - Received recommendations:",
            recommendations
          );

          // Create a map of existing tasks by numId for quick lookup
          const existingTasksMap = new Map(
            state.tasks.map((task) => [task.numId, task])
          );

          console.log("replaceTasks - Existing tasks map:", existingTasksMap);

          // Get recommended task IDs as a Set for O(1) lookups
          const recommendedNumIds = new Set(
            recommendations?.recommended?.map((r) => r.task) || []
          );
          console.log(
            "replaceTasks - Recommended task IDs:",
            Array.from(recommendedNumIds)
          );

          // Decide which recommended tasks must be unlocked so that at least 3
          // recommended tasks are unlocked. We prefer the order in
          // `recommendedNumIdsArr` (the recommendations order) when choosing which
          // locked recommended tasks to unlock.
          const recommendedNumIdsArr = Array.from(recommendedNumIds);

          // Build a map of incoming task definitions so we can check their dataset `locked` flags
          const incomingByNumId = new Map(newTasksDefinitions.map((t) => [t.numId, t]));

          // Count how many recommended tasks are already unlocked according to incoming data
          let currentUnlockedRecommended = 0;
          for (const numId of recommendedNumIdsArr) {
            const t = incomingByNumId.get(numId);
            if (t && t.locked === false) currentUnlockedRecommended++;
          }

          // If fewer than 3 are unlocked, choose additional recommended tasks (in order)
          // that are currently locked and add them to `forceUnlockRecommended` until
          // we have at least 3 unlocked.
          const forceUnlockRecommended = new Set<number>();
          if (currentUnlockedRecommended < 3) {
            let need = 3 - currentUnlockedRecommended;
            for (const numId of recommendedNumIdsArr) {
              if (need <= 0) break;
              const t = incomingByNumId.get(numId);
              // only consider tasks that exist and are currently locked
              if (t && t.locked === true) {
                forceUnlockRecommended.add(numId);
                need--;
              }
            }
          }

          const updatedTasks = newTasksDefinitions.map((newTaskDef) => {
            const existingTask = existingTasksMap.get(newTaskDef.numId);
            const isRecommended = recommendedNumIds.has(newTaskDef.numId);

            // Determine if this task was selected to be force-unlocked to reach the
            // minimum of 3 unlocked recommended tasks.
            const isForceUnlocked = forceUnlockRecommended.has(newTaskDef.numId);

            // For brand-new tasks: preserve incoming fields, but unlock if in unlocked set
            if (!existingTask) {
              return {
                ...newTaskDef,
                locked: isForceUnlocked ? false : newTaskDef.locked,
              };
            }

            const updatedTask = {
              ...newTaskDef,
              id: existingTask.id,
              completed: false, // Reset completion status for the new cycle
              // Force-unlock if selected in `forceUnlockRecommended`; otherwise preserve dataset flag
              locked: isForceUnlocked ? false : newTaskDef.locked,
              feedback: undefined, // Reset feedback for the new cycle
              uploadedFileUrl: undefined, // Reset file URL for the new cycle
            };

            console.log(`replaceTasks - Processed task ${newTaskDef.numId}:`, {
              id: updatedTask.id,
              completed: updatedTask.completed,
              locked: updatedTask.locked,
              isRecommended,
              isForceUnlocked,
            });

            return updatedTask;
          });

          // Ensure we don't have duplicate task IDs
          const taskIdSet = new Set(updatedTasks.map((t) => t.id));
          if (taskIdSet.size !== updatedTasks.length) {
            console.error("Duplicate task IDs detected in updated tasks!");
          }

          // Update recommended tasks, ensuring no duplicates
          const newRecommendedTasks = recommendations?.recommended || [];
          console.log(
            "replaceTasks - Setting recommended tasks:",
            newRecommendedTasks
          );

          return {
            tasks: updatedTasks,
            recommendedTasks: newRecommendedTasks,
          };
        }),

      // 4.9. Archivar el ciclo actual (todas las tareas) y guardar el feedback general
      archiveCurrentCycle: (generalFeedback) =>
        set((state) => {
          const nextCycle =
            state.currentCycle === 0 ? 1 :
            state.currentCycle === 1 ? 2 : 
            state.currentCycle === 2 ? 3 : 
            1;

          console.log("archiveCurrentCycle called:", {
            currentTasks: state.tasks.length,
            feedbackHistoryLength: state.feedbackHistory.length,
            generalFeedback,
          });

          // Use centralized taskFeedbacks list (we no longer store feedback on task objects)
          const taskFeedbacks = Array.isArray(state.taskFeedbacks) ? state.taskFeedbacks : [];

          const newState = {
            oldTaskCycles: [...state.oldTaskCycles, state.tasks],
            feedbackHistory: [
              ...state.feedbackHistory,
              {
                taskFeedbacks,
                generalFeedback: generalFeedback ?? { comment: "", rating: 0 },
              },
            ],
            currentCycle: nextCycle,
            // NO limpiar recommendedTasks aquí si vamos a necesitarlos en el siguiente ciclo
            // recommendedTasks: [],
          };

          console.log("archiveCurrentCycle result:", {
            newFeedbackHistoryLength: newState.feedbackHistory.length,
            archivedTasks: state.tasks.length,
          });

          // Clear centralized task feedbacks after archiving so the next cycle starts fresh
          return { ...newState, taskFeedbacks: [] } as any;
        }),

      addTaskFeedback: (entry) =>
        set((state) => ({ taskFeedbacks: [...(state.taskFeedbacks || []), entry] } as any)),
      // New structured feedback submitter used by the task page.
      submitTaskFeedback: (payload) =>
        set((state) => {
          const existing = Array.isArray(state.taskFeedbacks) ? state.taskFeedbacks : [];
          const { taskId, rating, answers, comment } = payload || {} as any;
          // Compose a labelled multiline comment from answers (Q1/Q2/...)
          const answersText = answers
            ? Object.entries(answers)
                .map(([k, v]) => `${k}: ${v === null || v === undefined || v === "" ? "(none)" : v}`)
                .join("\n")
            : "";
          const finalComment = [comment || "", answersText].filter(Boolean).join("\n\n");
          const entry = { taskId, comment: finalComment, rating } as any;
          return { taskFeedbacks: [...existing, entry] } as any;
        }),
      getTaskFeedbacks: () => get().taskFeedbacks || [],
      clearTaskFeedbacks: () => set({ taskFeedbacks: [] } as any),

      // stage2Completed is implemented later in the object to avoid duplication

      // 4.10. Vaciar lista de usuarios (por ejemplo, en logout)
      clearUsers: () => set({ users: [] }),
      // 4.11. Vaciar lista de tareas (por ejemplo, en un reset completo)
      clearTasks: () => set({ tasks: [] }),

      // 4.12. Guardar las recomendaciones recibidas desde el backend
      setRecommendedTasks: (tasks) => set({ recommendedTasks: tasks }),

      // 4.13. Obtener el array de numId de todas las tareas completadas,
      //       tanto del ciclo actual como de ciclos anteriores
      getTakenTaskIds: () => {
        const state = get();
        // Get completed tasks from current cycle
        const completedInCurrentCycle = state.tasks
          .filter((task) => task.completed)
          .map((task) => task.numId);

        // Get completed tasks from all old cycles
        const completedInOldCycles = state.oldTaskCycles.flatMap((cycleTasks) =>
          cycleTasks.filter((task) => task.completed).map((task) => task.numId)
        );

        // Combine all completed task IDs and use a Set to ensure uniqueness
        const allCompletedTaskIds = [
          ...completedInCurrentCycle,
          ...completedInOldCycles,
        ];
        const uniqueTaskIds = [...new Set(allCompletedTaskIds)];

        console.log("getTakenTaskIds - Unique task IDs:", uniqueTaskIds);
        return uniqueTaskIds;
      },

      // 4.14. Reset the entire application state to initial values and clear localStorage
      resetApp: () => {
        // Clear virtually all runtime state. Preserve only the static task definitions
        // (but reset their `completed`/feedback fields) to keep the app runnable.
        const tasks = get().tasks || [];

        // Clear any per-user maps entirely to avoid leaking state between users
        const emptyByUser: Record<string, boolean> = {};

        set({
          // Drop current user so UI shows initial sign-in flow
          currentUserId: null,

          // Reset tasks but keep dataset definitions (id/numId/etc.)
          tasks: tasks.map((task) => ({
            ...task,
            completed: false,
            feedback: undefined,
            uploadedFileUrl: undefined,
          })),

          // Clear archived cycles and feedback history
          oldTaskCycles: [],
          feedbackHistory: [],

          // Clear user-facing arrays and maps
          userSkills: [],
          recommendedTasks: [],
          preferredTasks: [],

          // Clear initial selections and per-stage completed lists/flags/maps
          initial3: [],

          // Stage 1
          stage1Completed: false,
          stage1CompletedByUser: emptyByUser,

          // Stage 2
          stage2Completed: [],
          stage2CompletedFlag: false,
          stage2CompletedByUser: emptyByUser,
          stage2_skills: [],

          // Stage 3
          stage3Completed: [],
          stage3CompletedFlag: false,
          stage3CompletedByUser: emptyByUser,
          stage3_skills: [],

          // Centralized task feedbacks
          taskFeedbacks: [],
        });

        // Also overwrite the persisted app-database with a sanitized empty state
        // so that localStorage reflects cleared arrays/flags. This mirrors what
        // the page handlers do and prevents stale persisted values.
        if (typeof window !== "undefined" && window.localStorage) {
          try {
            const sanitizedTasks = tasks.map((t: any) => ({
              ...t,
              completed: false,
              feedback: undefined,
              uploadedFileUrl: undefined,
            }));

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
            // ignore errors
          }
        }
      },
      // Stage 2 completed list
      stage2Completed: [],
      // Stage 2 completion flag (legacy top-level flag and per-user map)
      stage2CompletedFlag: false,
      stage2CompletedByUser: {},
      setStage2CompletedFlag: (completed: boolean) =>
        set((state) => {
          const userId = state.currentUserId;
          if (!userId) {
            return { stage2CompletedFlag: completed } as any;
          }
          const byUser = { ...(state.stage2CompletedByUser || {}) } as Record<string, boolean>;
          byUser[userId] = completed;
          return { stage2CompletedByUser: byUser, stage2CompletedFlag: completed } as any;
        }),
      getStage2CompletedFlag: () => {
        const state = get();
        const userId = state.currentUserId;
        if (!userId) return state.stage2CompletedFlag || false;
        return !!state.stage2CompletedByUser?.[userId];
      },
      addStage2Completed: (numId: number) =>
        set((state) => {
          const arr = Array.isArray(state.stage2Completed) ? state.stage2Completed : [];
          if (arr.includes(numId)) return { stage2Completed: arr } as any;
          return { stage2Completed: [...arr, numId] } as any;
        }),
      setStage2Completed: (ids: number[]) => set({ stage2Completed: ids } as any),
      getStage2Completed: () => get().stage2Completed || [],

      // Stage 2 skills: skills gained by completing tasks that grant `adds_skills`.
      stage2_skills: [],
      addStage2Skills: (skills: string[]) =>
        set((state) => {
          const current = Array.isArray(state.stage2_skills) ? state.stage2_skills : [];
          const merged = Array.from(new Set([...current, ...skills]));
          return { stage2_skills: merged } as any;
        }),
      addStage2Skill: (skill: string) =>
        set((state) => {
          const current = Array.isArray(state.stage2_skills) ? state.stage2_skills : [];
          if (current.includes(skill)) return { stage2_skills: current } as any;
          return { stage2_skills: [...current, skill] } as any;
        }),
      getStage2Skills: () => get().stage2_skills || [],

      // Stage 3 completed list (separate from stage 2)
      stage3Completed: [],
      // Stage 3 completion flag (legacy top-level flag and per-user map)
      stage3CompletedFlag: false,
      stage3CompletedByUser: {},
      setStage3CompletedFlag: (completed: boolean) =>
        set((state) => {
          const userId = state.currentUserId;
          if (!userId) {
            return { stage3CompletedFlag: completed } as any;
          }
          const byUser = { ...(state.stage3CompletedByUser || {}) } as Record<string, boolean>;
          byUser[userId] = completed;
          return { stage3CompletedByUser: byUser, stage3CompletedFlag: completed } as any;
        }),
      getStage3CompletedFlag: () => {
        const state = get();
        const userId = state.currentUserId;
        if (!userId) return state.stage3CompletedFlag || false;
        return !!state.stage3CompletedByUser?.[userId];
      },
      addStage3Completed: (numId: number) =>
        set((state) => {
          const arr = Array.isArray(state.stage3Completed) ? state.stage3Completed : [];
          if (arr.includes(numId)) return { stage3Completed: arr } as any;
          return { stage3Completed: [...arr, numId] } as any;
        }),
      setStage3Completed: (ids: number[]) => set({ stage3Completed: ids } as any),
      getStage3Completed: () => get().stage3Completed || [],

      // Stage 3 skills: skills gained by completing tasks that grant `adds_skills`.
      stage3_skills: [],
      addStage3Skills: (skills: string[]) =>
        set((state) => {
          const current = Array.isArray(state.stage3_skills) ? state.stage3_skills : [];
          const merged = Array.from(new Set([...current, ...skills]));
          return { stage3_skills: merged } as any;
        }),
      addStage3Skill: (skill: string) =>
        set((state) => {
          const current = Array.isArray(state.stage3_skills) ? state.stage3_skills : [];
          if (current.includes(skill)) return { stage3_skills: current } as any;
          return { stage3_skills: [...current, skill] } as any;
        }),
      getStage3Skills: () => get().stage3_skills || [],
    }),

    {
      name: "app-database", // Clave para localStorage
    }
  )
);
