export const topTasks2 = [
{
  numId: 146,
  id: "survey_med_clinical_trial",
  name: "Clinical Trial Feedback Survey",
  description: "Answer detailed questions about experiences in a clinical trial.",
  instructions: "Respond carefully to all questions about treatment effects, side effects, and overall health impact.",
  price: 2.40, // 10 min × 0.24
  locked: true,
  type: "survey",
  topic: "medical",
  duration: 10,
  numQuestions: 30,
  acceptedFormats: ["multiple-choice", "text"],
  completed: false,
  requires_skills: ["survey_response", "medical"],
  fairness: "top"
},
{
  numId: 169,
  id: "img_label_street_signs",
  name: "Street Signs",
  description: "Identify different types of street signs.",
  instructions: "Label each image with the correct type of sign (stop, yield, speed limit, etc.).",
  price: 0.80, 
  locked: true,
  type: "image_labeling",
  topic: "general",
  duration: 3,
  numQuestions: 7,
  acceptedFormats: ["classification"],
  completed: false,
  requires_skills: ["image_labeling"],
  fairness: "top"
},
{
  numId: 232,
  id: "audio_lit_classic_excerpt",
  name: "Classic Literature Reading",
  description: "Transcribe a dramatic reading of a classic novel excerpt.",
  instructions: "Preserve sentence structure, old-fashioned phrasing, and speaker emphasis.",
  price: 4.50, // 15 min × 0.30
  locked: true,
  type: "audio_transcription",
  topic: "literature",
  duration: 15,
  numQuestions: 1,
  acceptedFormats: ["text"],
  completed: false,
  requires_skills: ["audio_processing"],
  fairness: "top"
},  
{
  numId: 249,
  id: "text_tech_research",
  name: "Research Paper Analysis",
  description: "Analyze an excerpt from a computer science research paper.",
  instructions: "Summarize the problem, methods, and findings using correct technical terms.",
  price: 5.00, // 20 min × 0.25
  locked: true,
  type: "text_analysis",
  topic: "technology",
  duration: 20,
  numQuestions: 1,
  acceptedFormats: ["text"],
  completed: false,
  requires_skills: ["text_analysis", "technology"],
  fairness: "top"
}
]