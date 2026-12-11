import { z } from "zod";

const slug = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const moduleSlug = z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const courseInput = z.object({
  title: z.string().trim().min(2).max(240),
  slug,
  description: z.string().trim().min(1).max(50000),
  disclaimer: z.string().trim().max(20000).default(""),
  instructor: z.string().trim().min(1).max(160),
  difficulty: z.string().trim().min(1).max(40),
  category: z.string().trim().max(80).default(""),
  thumbnailUrl: z.string().trim().max(500).default(""),
  outcomes: z.array(z.string().trim().min(1).max(240)).max(12).default([]),
  prerequisites: z.string().trim().max(2000).default(""),
  status: z.enum(["draft", "published", "archived"]),
  displayOrder: z.number().int().min(0).max(9999),
  estimatedMinutes: z.number().int().min(1).max(20000),
});

export const moduleInput = z.object({
  courseId: z.string().uuid(),
  title: z.string().trim().min(2).max(240),
  slug: moduleSlug,
  summary: z.string().trim().min(1).max(20000),
  lessonContent: z.string().trim().max(200000).default(""),
  learningObjectives: z.array(z.string().trim().min(1).max(500)).max(24).default([]),
  keyConcepts: z.array(z.string().trim().min(1).max(500)).max(40).default([]),
  practicalExample: z.string().trim().max(100000).default(""),
  caseStudy: z.string().trim().max(100000).default(""),
  keyTakeaways: z.array(z.string().trim().min(1).max(500)).max(40).default([]),
  prerequisites: z.string().trim().max(100000).default(""),
  glossary: z.string().trim().max(100000).default(""),
  cybersecurityAngle: z.string().trim().max(100000).default(""),
  dosAndDonts: z.string().trim().max(100000).default(""),
  practicalChecklist: z.array(z.string().trim().min(1).max(500)).max(40).default([]),
  organisationAction: z.string().trim().max(100000).default(""),
  moduleSummary: z.string().trim().max(100000).default(""),
  estimatedMinutes: z.number().int().min(1).max(600),
  status: z.enum(["draft", "published"]),
  videoProvider: z.enum(["none", "youtube", "vimeo", "https"]),
  videoRef: z.string().trim().max(500).default(""),
  videoScript: z.string().trim().max(100000).default(""),
});

export const questionInput = z.object({
  courseId: z.string().uuid(),
  moduleId: z.string().uuid(),
  questionType: z.enum(["single", "multi", "true_false"]),
  prompt: z.string().trim().min(2).max(2000),
  explanation: z.string().trim().max(4000).default(""),
  points: z.number().int().min(1).max(1).default(1),
  difficulty: z.string().trim().min(1).max(24),
  choices: z.array(z.object({ label: z.string().trim().min(1).max(500), correct: z.boolean() })).min(2).max(8),
});

const youtube = /^[A-Za-z0-9_-]{6,20}$/;
const vimeo = /^\d{6,12}$/;

export function normalizeVideo(provider: "none" | "youtube" | "vimeo" | "https", ref: string) {
  const value = ref.trim();
  if (provider === "none") return { videoUrl: null as string | null, videoProvider: "placeholder" };
  if (/<\s*iframe/i.test(value) || /javascript:/i.test(value)) {
    return { error: "Paste a video id or HTTPS link, not embed HTML." };
  }
  if (provider === "youtube") {
    const id = value.match(/(?:v=|youtu\.be\/|embed\/)?([A-Za-z0-9_-]{6,20})/)?.[1] ?? value;
    if (!youtube.test(id)) return { error: "That is not a YouTube video id." };
    return { videoUrl: `https://www.youtube.com/watch?v=${id}`, videoProvider: "youtube" };
  }
  if (provider === "vimeo") {
    const id = value.match(/(\d{6,12})/)?.[1] ?? value;
    if (!vimeo.test(id)) return { error: "That is not a Vimeo video id." };
    return { videoUrl: `https://vimeo.com/${id}`, videoProvider: "vimeo" };
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { error: "Enter a valid HTTPS video URL." };
  }
  if (url.protocol !== "https:") return { error: "Video links must use HTTPS." };
  return { videoUrl: url.toString(), videoProvider: "https" };
}

export function questionIsValid(input: z.infer<typeof questionInput>) {
  const correct = input.choices.filter((choice) => choice.correct).length;
  if (input.questionType === "single" || input.questionType === "true_false") return correct === 1;
  return correct >= 1;
}

export function deleteOrArchive(enrollmentCount: number): "archive" | "delete" {
  return enrollmentCount > 0 ? "archive" : "delete";
}

export function sameCourse(recordCourseId: string, requestedCourseId: string) {
  return recordCourseId === requestedCourseId;
}

