"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition, type DragEvent } from "react";

import {
  archiveCourse,
  deleteCourse,
  deleteModule,
  deleteQuestion,
  reorderModules,
  reorderQuestions,
  saveCourse,
  saveModule,
  saveQuestion,
  unpublishModule,
  type StudioSaveResult,
} from "@/src/admin/actions";
import { flushStudioRichText, RichTextField } from "@/src/admin/rich-text-field";
import type {
  StudioCourse,
  StudioFlash,
  StudioModule,
  StudioQuestion,
} from "@/src/admin/studio-types";
import { MODULE_SECTION_COUNT, MODULE_SECTION_TITLES } from "@/src/learning/module-sections";

type Tab = "course" | "module" | "quiz";

function videoProviderUi(value: string): "none" | "youtube" | "vimeo" | "https" {
  if (value === "youtube" || value === "vimeo" || value === "https") return value;
  return "none";
}

function joinLines(values: string[] | null | undefined) {
  return (values ?? []).join("\n");
}

export function CourseStudio({
  course,
  modules: initialModules,
  questions: initialQuestions,
  flash,
}: {
  course: StudioCourse;
  modules: StudioModule[];
  questions: StudioQuestion[];
  flash: StudioFlash;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<Tab>(flash.initialTab ?? "course");
  const [modules, setModules] = useState(initialModules);
  const [questions, setQuestions] = useState(initialQuestions);
  const [selectedModuleId, setSelectedModuleId] = useState(
    flash.initialModuleId ?? initialModules[0]?.id ?? "",
  );

  useEffect(() => {
    setModules(initialModules);
    setQuestions(initialQuestions);
  }, [initialModules, initialQuestions]);
  const [dragModuleId, setDragModuleId] = useState<string | null>(null);
  const [dragQuestionId, setDragQuestionId] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" } | null>(
    flash.saved
      ? { text: "Saved successfully.", tone: "ok" }
      : flash.error
        ? { text: flashError(flash.error, flash.errorDetail), tone: "error" }
        : null,
  );
  const [busy, setBusy] = useState(false);

  function showToast(text: string, tone: "ok" | "error") {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.text === text ? null : current));
    }, 4500);
  }

  function applySaveResult(result: void | StudioSaveResult) {
    if (!result) {
      showToast("Saved successfully.", "ok");
      refresh();
      return;
    }
    if (result.ok) {
      showToast(result.message, "ok");
      if (result.moduleId) setSelectedModuleId(result.moduleId);
      refresh();
      return;
    }
    showToast(result.error, "error");
  }

  async function submitStudioAction(
    action: (formData: FormData) => Promise<void | StudioSaveResult>,
    form: HTMLFormElement,
  ) {
    flushStudioRichText(form);
    const formData = new FormData(form);
    formData.set("clientMode", "1");
    setBusy(true);
    try {
      const result = await action(formData);
      applySaveResult(result);
    } catch {
      showToast("Could not save. Try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  const selectedModule = useMemo(
    () => modules.find((module) => module.id === selectedModuleId) ?? null,
    [modules, selectedModuleId],
  );
  const moduleQuestions = useMemo(
    () =>
      questions
        .filter((question) => question.moduleId === selectedModuleId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [questions, selectedModuleId],
  );
  const editingQuestion = moduleQuestions.find((question) => question.id === editingQuestionId) ?? null;

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function onModuleDrop(targetId: string) {
    if (!dragModuleId || dragModuleId === targetId) return;
    const from = modules.findIndex((module) => module.id === dragModuleId);
    const to = modules.findIndex((module) => module.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...modules];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    const ordered = next.map((module, index) => ({
      ...module,
      sortOrder: index + 1,
      moduleNumber: index + 1,
    }));
    const previous = modules;
    setModules(ordered);
    setDragModuleId(null);
    setBusy(true);
    try {
      const result = await reorderModules(
        course.id,
        ordered.map((module) => module.id),
      );
      if (result.ok) {
        showToast("Module order saved.", "ok");
        refresh();
      } else {
        setModules(previous);
        showToast(result.error, "error");
      }
    } catch {
      setModules(previous);
      showToast("Could not save module order.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function onQuestionDrop(targetId: string) {
    if (!dragQuestionId || dragQuestionId === targetId || !selectedModuleId) return;
    const list = [...moduleQuestions];
    const from = list.findIndex((question) => question.id === dragQuestionId);
    const to = list.findIndex((question) => question.id === targetId);
    if (from < 0 || to < 0) return;
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    const orderedIds = list.map((question) => question.id);
    setQuestions((current) =>
      current.map((question) => {
        const index = orderedIds.indexOf(question.id);
        if (index < 0) return question;
        return { ...question, sortOrder: index + 1 };
      }),
    );
    setDragQuestionId(null);
    setBusy(true);
    const result = await reorderQuestions(course.id, selectedModuleId, orderedIds);
    setBusy(false);
    if (result.ok) {
      showToast("Question order saved.", "ok");
      refresh();
    } else {
      showToast(result.error, "error");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-[#e4eef3] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold tracking-wide text-[#16324f]">Modules</h2>
          <button
            type="button"
            onClick={() => {
              setSelectedModuleId("");
              setTab("module");
              showToast("Fill the form to add a new module.", "ok");
            }}
            className="rounded-lg bg-[#12c4a8] px-2.5 py-1 text-xs font-semibold text-white"
          >
            Add
          </button>
        </div>
        <ul className="mt-3 space-y-2">
          {modules.length === 0 ? (
            <li className="text-sm text-[#5c6f80]">No modules yet.</li>
          ) : (
            modules.map((module) => (
              <li
                key={module.id}
                draggable
                onDragStart={() => setDragModuleId(module.id)}
                onDragOver={(event: DragEvent) => event.preventDefault()}
                onDrop={() => void onModuleDrop(module.id)}
                className={`cursor-grab rounded-xl border px-3 py-2 active:cursor-grabbing ${
                  selectedModuleId === module.id
                    ? "border-[#12c4a8] bg-[#f0fffc]"
                    : "border-[#e4eef3] bg-[#fbfefe]"
                }`}
              >
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => {
                    setSelectedModuleId(module.id);
                    setTab("module");
                    setEditingQuestionId(null);
                  }}
                >
                  <p className="text-sm font-extrabold text-[#16324f]">
                    {String(module.moduleNumber).padStart(2, "0")}. {module.title}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#5c6f80]">
                    {module.status} · {questions.filter((q) => q.moduleId === module.id).length} questions
                  </p>
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="mt-3 text-[11px] text-[#7b8fa0]">Drag modules to reorder.</p>
      </aside>

      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["course", "Course"],
              ["module", "Module"],
              ["quiz", "Quiz"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                tab === id ? "bg-[#16324f] text-white" : "bg-white text-[#16324f] ring-1 ring-[#e4eef3]"
              }`}
            >
              {label}
            </button>
          ))}
          <Link href={`/courses/${course.slug}`} className="ml-auto text-sm font-semibold text-[#0e9b8d]">
            Preview
          </Link>
        </div>

        {toast ? (
          <div
            role="status"
            className={`sticky top-2 z-20 rounded-xl px-4 py-3 text-sm font-semibold shadow-md ring-1 ${
              toast.tone === "ok"
                ? "bg-[#e6f9f0] text-[#0d7a4f] ring-[#b7ebd2]"
                : "bg-[#fff5f5] text-[#b42318] ring-[#f5c2c0]"
            }`}
          >
            {toast.tone === "ok" ? "Success: " : "Error: "}
            {toast.text}
          </div>
        ) : null}
        {(busy || pending) && <p className="text-xs font-semibold text-[#5c6f80]">Working…</p>}

        {tab === "course" ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitStudioAction(saveCourse, event.currentTarget);
            }}
            className="grid gap-3 rounded-2xl border border-[#e4eef3] bg-white p-5"
          >
            <input type="hidden" name="id" value={course.id} />
            <input type="hidden" name="returnToStudio" value="1" />
            <h3 className="text-lg font-extrabold text-[#16324f]">Course details</h3>
            <Field label="Title" name="title" defaultValue={course.title} required />
            <Field label="Slug" name="slug" defaultValue={course.slug} required />
            <RichTextField label="Description" name="description" defaultValue={course.description} required minHeight={120} />
            <RichTextField label="Disclaimer" name="disclaimer" defaultValue={course.disclaimer} minHeight={80} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Instructor" name="instructor" defaultValue={course.instructor} required />
              <Field label="Difficulty" name="difficulty" defaultValue={course.difficulty} required />
              <Field label="Category" name="category" defaultValue={course.category} />
              <Field label="Thumbnail URL" name="thumbnailUrl" defaultValue={course.thumbnailUrl} />
              <Field
                label="Display order"
                name="displayOrder"
                type="number"
                defaultValue={String(course.displayOrder)}
              />
              <Field
                label="Estimated minutes"
                name="estimatedMinutes"
                type="number"
                defaultValue={String(course.estimatedMinutes)}
              />
            </div>
            <Area label="Outcomes (one per line)" name="outcomes" defaultValue={joinLines(course.outcomes)} rows={3} />
            <Area label="Prerequisites" name="prerequisites" defaultValue={course.prerequisites} rows={2} />
            <label className="text-sm font-semibold text-[#16324f]">
              Status
              <select name="status" defaultValue={course.status} className="mt-1 block h-10 w-full border border-[#d7e4ea] px-3">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <button type="submit" className="h-11 bg-[#16324f] text-sm font-semibold text-white">
              Save course
            </button>
          </form>
        ) : null}

        {tab === "course" ? (
          <div className="rounded-2xl border border-[#f5c2c0] bg-[#fff8f8] p-4">
            <p className="text-sm font-semibold text-[#b42318]">Course actions</p>
            <p className="mt-1 text-xs leading-5 text-[#8a4b48]">
              Archive hides the course from learners. Delete permanently removes the course, modules, quizzes, and
              enrollments.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={archiveCourse}>
                <input type="hidden" name="id" value={course.id} />
                <button
                  type="submit"
                  className="h-10 bg-white px-4 text-sm font-semibold text-[#b42318] ring-1 ring-[#f5c2c0]"
                >
                  Archive course
                </button>
              </form>
              <form
                action={deleteCourse}
                onSubmit={(event) => {
                  if (
                    !window.confirm(
                      `Delete “${course.title}”? This removes modules, quizzes, and enrollments. This cannot be undone.`,
                    )
                  ) {
                    event.preventDefault();
                  }
                }}
              >
                <input type="hidden" name="id" value={course.id} />
                <button type="submit" className="h-10 bg-[#b42318] px-4 text-sm font-semibold text-white">
                  Delete course
                </button>
              </form>
            </div>
          </div>
        ) : null}

        <div className={tab === "module" ? "space-y-4" : "hidden"} hidden={tab !== "module"}>
          <ModuleEditor
            key={selectedModule?.id ?? "new-module"}
            courseId={course.id}
            module={selectedModule}
            onSubmitForm={(form) => void submitStudioAction(saveModule, form)}
          />

        {selectedModule ? (
          <div className="rounded-2xl border border-[#f5c2c0] bg-[#fff8f8] p-4">
            <p className="text-sm font-semibold text-[#b42318]">Module actions</p>
            <p className="mt-1 text-xs leading-5 text-[#8a4b48]">
              Unpublish hides the module from learners. Delete permanently removes the module, its questions, and related
              learner quiz progress for this module.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={unpublishModule}>
                <input type="hidden" name="id" value={selectedModule.id} />
                <input type="hidden" name="courseId" value={course.id} />
                <button
                  type="submit"
                  className="h-10 bg-white px-4 text-sm font-semibold text-[#b42318] ring-1 ring-[#f5c2c0]"
                >
                  Unpublish module
                </button>
              </form>
              <form
                action={deleteModule}
                onSubmit={(event) => {
                  if (
                    !window.confirm(
                      `Delete “${selectedModule.title}”? This cannot be undone.`,
                    )
                  ) {
                    event.preventDefault();
                  }
                }}
              >
                <input type="hidden" name="id" value={selectedModule.id} />
                <input type="hidden" name="courseId" value={course.id} />
                <button type="submit" className="h-10 bg-[#b42318] px-4 text-sm font-semibold text-white">
                  Delete module
                </button>
              </form>
            </div>
          </div>
        ) : null}
        </div>

        {tab === "quiz" ? (
          !selectedModule ? (
            <p className="text-sm font-semibold text-[#5c6f80]">Select or create a module first.</p>
          ) : (
            <div className="space-y-4">
              <QuestionEditor
                key={editingQuestion?.id ?? "new"}
                courseId={course.id}
                moduleId={selectedModule.id}
                question={editingQuestion}
                onCancelEdit={() => setEditingQuestionId(null)}
                onSubmitForm={(form) => void submitStudioAction(saveQuestion, form)}
              />
              <div className="rounded-2xl border border-[#e4eef3] bg-white p-4">
                <h3 className="font-extrabold text-[#16324f]">Questions for {selectedModule.title}</h3>
                <p className="mt-1 text-xs text-[#5c6f80]">
                  Section 14 · 5-Question Knowledge Check. Bank up to 15 questions (1 point each). Learners get 5 random here and 2 random per module in the final exam. Drag to reorder.
                </p>
                <ul className="mt-3 space-y-2">
                  {moduleQuestions.length === 0 ? (
                    <li className="text-sm text-[#5c6f80]">No questions yet.</li>
                  ) : (
                    moduleQuestions.map((question) => (
                      <li
                        key={question.id}
                        draggable
                        onDragStart={() => setDragQuestionId(question.id)}
                        onDragOver={(event: DragEvent) => event.preventDefault()}
                        onDrop={() => void onQuestionDrop(question.id)}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#e4eef3] bg-[#fbfefe] px-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#16324f]">{question.prompt}</p>
                          <p className="mt-1 text-[11px] text-[#5c6f80]">
                            {question.questionType} · {question.points} pt · {question.options.length} choices
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            className="text-xs font-semibold text-[#0e9b8d]"
                            onClick={() => setEditingQuestionId(question.id)}
                          >
                            Edit
                          </button>
                          <form action={deleteQuestion}>
                            <input type="hidden" name="id" value={question.id} />
                            <input type="hidden" name="courseId" value={course.id} />
                            <input type="hidden" name="moduleId" value={selectedModule.id} />
                            <button type="submit" className="text-xs font-semibold text-[#b42318]">
                              Delete
                            </button>
                          </form>
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          )
        ) : null}

      </section>
    </div>
  );
}

function flashError(code: string, detail?: string) {
  if (code === "form") {
    return detail
      ? `Check the form fields and try again (${detail}).`
      : "Check the form fields and try again.";
  }
  if (code === "video") return "Video link is invalid.";
  if (code === "question") return "Mark the correct choice(s) for this question type.";
  if (code === "save") return "Could not save. Try again.";
  return "Something went wrong.";
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="text-sm font-semibold text-[#16324f]">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        className="mt-1 block h-10 w-full border border-[#d7e4ea] px-3"
      />
    </label>
  );
}

function Area({
  label,
  name,
  defaultValue,
  value,
  onChange,
  rows = 3,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  rows?: number;
  required?: boolean;
}) {
  return (
    <label className="text-sm font-semibold text-[#16324f]">
      {label}
      <textarea
        name={name}
        rows={rows}
        required={required}
        {...(onChange
          ? { value: value ?? "", onChange: (event) => onChange(event.target.value) }
          : { defaultValue })}
        className="mt-1 block w-full border border-[#d7e4ea] px-3 py-2"
      />
    </label>
  );
}

function ModuleEditor({
  courseId,
  module,
  onSubmitForm,
}: {
  courseId: string;
  module: StudioModule | null;
  onSubmitForm: (form: HTMLFormElement) => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmitForm(event.currentTarget);
      }}
      className="grid gap-3 rounded-2xl border border-[#e4eef3] bg-white p-5"
    >
      <input type="hidden" name="courseId" value={courseId} />
      {module ? <input type="hidden" name="id" value={module.id} /> : null}
      <h3 className="text-lg font-extrabold text-[#16324f]">
        {module ? `Edit module: ${module.title}` : "Add module"}
      </h3>
      <p className="text-xs text-[#5c6f80]">
        Every module has a fixed learner path of {MODULE_SECTION_COUNT} sections. Fill the content below; section 14
        (5-Question Knowledge Check) is built from the Quiz tab.
      </p>
      <ol className="rounded-xl bg-[#f4fbfa] px-4 py-3 text-[11px] font-semibold text-[#3e5870]">
        {MODULE_SECTION_TITLES.map((title, index) => (
          <li key={title} className="py-0.5">
            {String(index + 1).padStart(2, "0")}. {title}
          </li>
        ))}
      </ol>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={module?.title ?? ""} required />
        <Field label="Slug" name="slug" defaultValue={module?.slug ?? ""} required />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Estimated minutes"
          name="estimatedMinutes"
          type="number"
          defaultValue={String(module?.estimatedMinutes ?? 10)}
        />
        <label className="text-sm font-semibold text-[#16324f]">
          Status
          <select
            name="status"
            defaultValue={module?.status ?? "draft"}
            className="mt-1 block h-10 w-full border border-[#d7e4ea] px-3"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </label>
      </div>

      <SectionLabel n={1} title="Prerequisites" />
      <RichTextField label="Prerequisites" name="prerequisites" defaultValue={module?.prerequisites ?? ""} minHeight={100} />

      <SectionLabel n={2} title="Glossary" />
      <RichTextField label="Glossary" name="glossary" defaultValue={module?.glossary ?? ""} minHeight={120} />

      <SectionLabel n={3} title="Introduction" />
      <RichTextField label="Introduction" name="summary" defaultValue={module?.summary ?? ""} required minHeight={120} />

      <SectionLabel n={4} title="Learning Objectives" />
      <Area
        label="Learning objectives (one per line)"
        name="learningObjectives"
        defaultValue={joinLines(module?.learningObjectives)}
        rows={4}
      />

      <SectionLabel n={5} title="Video" />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-[#16324f]">
          Video provider
          <select
            name="videoProvider"
            defaultValue={videoProviderUi(module?.videoProvider ?? "none")}
            className="mt-1 block h-10 w-full border border-[#d7e4ea] px-3"
          >
            <option value="none">None</option>
            <option value="youtube">YouTube</option>
            <option value="vimeo">Vimeo</option>
            <option value="https">HTTPS file</option>
          </select>
        </label>
        <Field label="Video id or URL" name="videoRef" defaultValue={module?.videoUrl ?? ""} />
      </div>
      <Area label="Video transcript" name="videoScript" defaultValue={module?.videoScript ?? ""} rows={3} />

      <SectionLabel n={6} title="Key Concept" />
      <Area
        label="Key concepts (one per line)"
        name="keyConcepts"
        defaultValue={joinLines(module?.keyConcepts)}
        rows={4}
      />

      <SectionLabel n={7} title="Sections / Rules Applicable" />
      <RichTextField
        label="Sections / rules applicable"
        name="lessonContent"
        defaultValue={module?.lessonContent ?? ""}
        minHeight={200}
      />

      <SectionLabel n={8} title="Real-Life and Corporate Examples" />
      <RichTextField
        label="Real-life and corporate examples"
        name="practicalExample"
        defaultValue={module?.practicalExample ?? ""}
        minHeight={140}
      />

      <SectionLabel n={9} title="Cybersecurity Angle" />
      <RichTextField
        label="Cybersecurity angle"
        name="cybersecurityAngle"
        defaultValue={module?.cybersecurityAngle ?? ""}
        minHeight={140}
      />

      <SectionLabel n={10} title="Do's and Don'ts" />
      <RichTextField label="Do's and don'ts" name="dosAndDonts" defaultValue={module?.dosAndDonts ?? ""} minHeight={140} />

      <SectionLabel n={11} title="Practical Checklist" />
      <Area
        label="Practical checklist (one item per line)"
        name="practicalChecklist"
        defaultValue={joinLines(module?.practicalChecklist)}
        rows={4}
      />

      <SectionLabel n={12} title="Case Study" />
      <RichTextField label="Case study" name="caseStudy" defaultValue={module?.caseStudy ?? ""} minHeight={140} />

      <SectionLabel n={13} title="What Should the Organisation Do?" />
      <RichTextField
        label="What should the organisation do?"
        name="organisationAction"
        defaultValue={module?.organisationAction ?? ""}
        minHeight={140}
      />

      <SectionLabel n={14} title="5-Question Knowledge Check" />
      <p className="rounded-xl border border-dashed border-[#d7e4ea] bg-[#fbfefe] px-4 py-3 text-xs text-[#5c6f80]">
        Managed on the <strong>Quiz</strong> tab. Add up to 15 bank questions (1 pt each). Learners get 5 random
        questions and must score at least 50% to pass.
      </p>

      <SectionLabel n={15} title="Module Summary" />
      <RichTextField
        label="Module summary"
        name="moduleSummary"
        defaultValue={module?.moduleSummary || joinLines(module?.keyTakeaways)}
        minHeight={120}
      />

      <button type="submit" className="h-11 bg-[#16324f] text-sm font-semibold text-white">
        {module ? "Save module" : "Create module"}
      </button>
    </form>
  );
}

function SectionLabel({ n, title }: { n: number; title: string }) {
  return (
    <p className="mt-2 border-t border-[#e4eef3] pt-3 text-xs font-extrabold tracking-[0.08em] text-[#0e9b8d]">
      SECTION {String(n).padStart(2, "0")} · {title.toUpperCase()}
    </p>
  );
}

function QuestionEditor({
  courseId,
  moduleId,
  question,
  onCancelEdit,
  onSubmitForm,
}: {
  courseId: string;
  moduleId: string;
  question: StudioQuestion | null;
  onCancelEdit: () => void;
  onSubmitForm: (form: HTMLFormElement) => void;
}) {
  const choices = question?.options?.length
    ? question.options
    : [
        { id: "a", label: "", isCorrect: true, sortOrder: 1 },
        { id: "b", label: "", isCorrect: false, sortOrder: 2 },
        { id: "c", label: "", isCorrect: false, sortOrder: 3 },
        { id: "d", label: "", isCorrect: false, sortOrder: 4 },
      ];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmitForm(event.currentTarget);
      }}
      className="grid gap-3 rounded-2xl border border-[#e4eef3] bg-white p-5"
    >
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="moduleId" value={moduleId} />
      {question ? <input type="hidden" name="id" value={question.id} /> : null}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-extrabold text-[#16324f]">
          {question ? "Edit question" : "Add quiz question"}
        </h3>
        {question ? (
          <button type="button" onClick={onCancelEdit} className="text-xs font-semibold text-[#5c6f80]">
            Cancel edit
          </button>
        ) : null}
      </div>
      <label className="text-sm font-semibold text-[#16324f]">
        Type
        <select
          name="questionType"
          defaultValue={question?.questionType ?? "single"}
          className="mt-1 block h-10 w-full border border-[#d7e4ea] px-3"
        >
          <option value="single">Single choice</option>
          <option value="true_false">True or false</option>
          <option value="multi">Multiple select</option>
        </select>
      </label>
      <Area label="Prompt" name="prompt" defaultValue={question?.prompt ?? ""} rows={2} required />
      <Area label="Explanation" name="explanation" defaultValue={question?.explanation ?? ""} rows={2} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="points" value="1" />
        <Field label="Difficulty" name="difficulty" defaultValue={question?.difficulty ?? "core"} />
      </div>
      <p className="text-xs font-semibold text-[#5c6f80]">Each question is worth 1 point.</p>
      {choices.map((choice, index) => (
        <div key={choice.id} className="flex items-center gap-2">
          <input
            name="choice"
            defaultValue={choice.label}
            placeholder={`Choice ${index + 1}`}
            className="h-10 flex-1 border border-[#d7e4ea] px-3"
          />
          <label className="text-xs font-semibold text-[#16324f]">
            <input type="checkbox" name="correct" value={String(index)} defaultChecked={choice.isCorrect} /> Correct
          </label>
        </div>
      ))}
      <button type="submit" className="h-11 bg-[#12c4a8] text-sm font-semibold text-white">
        {question ? "Update question" : "Add question"}
      </button>
    </form>
  );
}
