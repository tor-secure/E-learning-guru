import { describe, expect, it } from "vitest";

import { deleteOrArchive, normalizeVideo, questionInput, questionIsValid, sameCourse } from "../src/admin/validation";

describe("super admin rules", () => {
  it("archives a course when learners are enrolled", () => {
    expect(deleteOrArchive(2)).toBe("archive");
    expect(deleteOrArchive(0)).toBe("delete");
  });

  it("rejects a forged course id", () => {
    expect(sameCourse("course-a", "course-b")).toBe(false);
    expect(sameCourse("course-a", "course-a")).toBe(true);
  });

  it("rejects iframe html and non-https video links", () => {
    expect(normalizeVideo("https", "<iframe src='https://evil.test'></iframe>")).toEqual({
      error: "Paste a video id or HTTPS link, not embed HTML.",
    });
    expect(normalizeVideo("https", "http://videos.example/a.mp4")).toEqual({
      error: "Video links must use HTTPS.",
    });
    expect(normalizeVideo("youtube", "https://youtu.be/dQw4w9WgXcQ").videoUrl).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
  });

  it("requires one correct answer for single choice and hides nothing in the schema check", () => {
    const single = questionInput.parse({
      courseId: "11111111-1111-4111-8111-111111111111",
      moduleId: "22222222-2222-4222-8222-222222222222",
      questionType: "single",
      prompt: "Who is the data fiduciary?",
      explanation: "The organisation.",
      points: 1,
      difficulty: "core",
      choices: [
        { label: "The organisation", correct: true },
        { label: "The learner", correct: false },
      ],
    });
    expect(questionIsValid(single)).toBe(true);
    const both = { ...single, choices: single.choices.map((choice) => ({ ...choice, correct: true })) };
    expect(questionIsValid(both)).toBe(false);
  });
});
