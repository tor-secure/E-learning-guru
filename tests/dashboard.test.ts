import { describe, expect, it } from "vitest";

import { courseProgress, sessionScope } from "../src/learner/progress";

describe("learner progress", () => {
  it("treats zero completions as not started", () => {
    expect(courseProgress({ completedPublished: 0, totalPublished: 4, courseCompletedAt: null }).state).toBe("not_started");
  });

  it("treats a partial course as in progress", () => {
    const result = courseProgress({ completedPublished: 1, totalPublished: 4, courseCompletedAt: null });
    expect(result.state).toBe("in_progress");
    expect(result.percent).toBe(25);
    expect(result.remaining).toBe(3);
  });

  it("treats a finished course as completed", () => {
    const result = courseProgress({ completedPublished: 4, totalPublished: 4, courseCompletedAt: null });
    expect(result).toMatchObject({ state: "completed", percent: 100, remaining: 0 });
  });

  it("does not invent progress when a course has no published lessons", () => {
    expect(courseProgress({ completedPublished: 3, totalPublished: 0, courseCompletedAt: null }).state).toBe("unavailable");
  });

  it("ignores a forged learner id and keeps the session email", () => {
    const scope = sessionScope("ada@example.com", "someone-elses-id");
    expect(scope.email).toBe("ada@example.com");
    expect(scope.ignoredForeignId).toBe(true);
  });
});
