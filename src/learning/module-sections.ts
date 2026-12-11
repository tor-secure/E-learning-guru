/** Fixed learner section order for every module (15 total). */

export const MODULE_SECTION_DEFS = [
  { id: "prerequisites", title: "Prerequisites", kind: "richtext" as const, field: "prerequisites" as const },
  { id: "glossary", title: "Glossary", kind: "richtext" as const, field: "glossary" as const },
  { id: "introduction", title: "Introduction", kind: "richtext" as const, field: "summary" as const },
  { id: "objectives", title: "Learning Objectives", kind: "list" as const, field: "learningObjectives" as const },
  { id: "video", title: "Video", kind: "video" as const, field: null },
  { id: "keyConcept", title: "Key Concept", kind: "list" as const, field: "keyConcepts" as const },
  {
    id: "sectionsRules",
    title: "Sections / Rules Applicable",
    kind: "richtext" as const,
    field: "lessonContent" as const,
  },
  {
    id: "realLifeExamples",
    title: "Real-Life and Corporate Examples",
    kind: "richtext" as const,
    field: "practicalExample" as const,
  },
  {
    id: "cybersecurityAngle",
    title: "Cybersecurity Angle",
    kind: "richtext" as const,
    field: "cybersecurityAngle" as const,
  },
  { id: "dosAndDonts", title: "Do's and Don'ts", kind: "richtext" as const, field: "dosAndDonts" as const },
  {
    id: "practicalChecklist",
    title: "Practical Checklist",
    kind: "list" as const,
    field: "practicalChecklist" as const,
  },
  { id: "caseStudy", title: "Case Study", kind: "richtext" as const, field: "caseStudy" as const },
  {
    id: "organisationAction",
    title: "What Should the Organisation Do?",
    kind: "richtext" as const,
    field: "organisationAction" as const,
  },
  { id: "knowledgeCheck", title: "5-Question Knowledge Check", kind: "quiz" as const, field: null },
  { id: "moduleSummary", title: "Module Summary", kind: "richtext" as const, field: "moduleSummary" as const },
] as const;

export type ModuleSectionId = (typeof MODULE_SECTION_DEFS)[number]["id"];
export type ModuleSectionDef = (typeof MODULE_SECTION_DEFS)[number];

export const MODULE_SECTION_COUNT = MODULE_SECTION_DEFS.length;

export const MODULE_SECTION_TITLES = MODULE_SECTION_DEFS.map((section) => section.title);

export function moduleSectionTitle(id: ModuleSectionId) {
  return MODULE_SECTION_DEFS.find((section) => section.id === id)?.title ?? id;
}
