export type StudioCourse = {
  id: string;
  title: string;
  slug: string;
  description: string;
  disclaimer: string;
  instructor: string;
  difficulty: string;
  category: string;
  thumbnailUrl: string;
  outcomes: string[];
  prerequisites: string;
  status: string;
  displayOrder: number;
  estimatedMinutes: number;
};

export type StudioModule = {
  id: string;
  moduleNumber: number;
  slug: string;
  title: string;
  summary: string;
  lessonContent: string;
  learningObjectives: string[];
  keyConcepts: string[];
  practicalExample: string;
  caseStudy: string;
  keyTakeaways: string[];
  prerequisites: string;
  glossary: string;
  cybersecurityAngle: string;
  dosAndDonts: string;
  practicalChecklist: string[];
  organisationAction: string;
  moduleSummary: string;
  estimatedMinutes: number;
  status: string;
  sortOrder: number;
  videoProvider: string;
  videoUrl: string | null;
  videoScript: string;
};

export type StudioQuestionOption = {
  id: string;
  label: string;
  isCorrect: boolean;
  sortOrder: number;
};

export type StudioQuestion = {
  id: string;
  moduleId: string;
  questionType: string;
  prompt: string;
  explanation: string;
  points: number;
  difficulty: string;
  sortOrder: number;
  options: StudioQuestionOption[];
};

export type StudioFlash = {
  saved?: boolean;
  error?: string;
  errorDetail?: string;
  initialModuleId?: string | null;
  initialTab?: "course" | "module" | "quiz";
};
