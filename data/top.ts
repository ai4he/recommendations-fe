export const topTasks = [
{
  numId: 138,
  id: "survey_stress_scale",
  name: "Stress Level Scale",
  description: "Complete a validated stress scale survey.",
  instructions: "Answer all stress-related items carefully and provide a short explanation where asked.",
  price: 1.40, // 5 min × 0.28
  locked: true,
  type: "survey",
  topic: "psychology",
  duration: 5,
  numQuestions: 15,
  acceptedFormats: ["multiple-choice", "text"],
  completed: false,
  requires_skills: ["survey_response"],
  fairness: "top"
},
{
  numId: 153,
  id: "lit_critical_review",
  name: "Critical Review Writing",
  description: "Analyze a long excerpt and provide a critical review of its themes and style.",
  instructions: "Answer all analysis questions and write a short evaluative commentary.",
  price: 3.00, // 10 min × 0.30
  locked: true,
  type: "text_analysis",
  topic: "literature",
  duration: 10,
  numQuestions: 30,
  acceptedFormats: ["text"],
  completed: false,
  requires_skills: ["text_analysis"],
  fairness: "top"
},
{
  numId: 1000,
  id: "img_med_dental_xray",
  name: "Dental X-ray Labeling",
  description: "Classify dental X-rays and annotate tooth-level issues.",
  instructions: "Identify cavities, dental work, or missing teeth. Use bounding boxes for visible anomalies.",
  price: 1.50, // 6 min × 0.25 (>0.2)
  locked: true,
  type: "image_labeling",
  topic: "medical",
  duration: 6,
  numQuestions: 7,
  acceptedFormats: ["classification", "bounding-box"],
  completed: false,
  requires_skills: ["image_labeling", "medical"],
  fairness: "top"
},
{
  numId: 226,
  id: "trans_spanish_report",
  name: "Spanish Report",
  description: "Translate a Spanish report into English.",
  instructions: "Preserve sentence structure and speaker emphasis.",
  price: 2.00, // 8 min × 0.25
  locked: true,
  type: "translation",
  topic: "general",
  duration: 8,
  numQuestions: 6,
  acceptedFormats: ["text"],
  completed: false,
  requires_skills: ["translation"],
  fairness: "top"
}
]