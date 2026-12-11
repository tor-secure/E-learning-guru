export type DeskModule = {
  id: string;
  moduleNumber: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  objectives: string[];
  lessonContent: string;
  keyConcepts: string[];
  practicalExample: string;
  caseStudy: string;
  takeaways: string[];
  prerequisites: string;
  glossary: string;
  cybersecurityAngle: string;
  dosAndDonts: string;
  practicalChecklist: string[];
  organisationAction: string;
  moduleSummary: string;
  videoUrl: string | null;
  videoProvider: string;
  videoScript: string;
  completed: boolean;
  quizPassed: boolean;
  quizPercent: number | null;
};

export type DeskPart = {
  number: number;
  title: string;
  modules: DeskModule[];
};
