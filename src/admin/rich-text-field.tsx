"use client";

import { useEffect, useRef } from "react";

type Command = "bold" | "italic" | "underline" | "justifyLeft" | "justifyCenter" | "justifyRight" | "insertUnorderedList";

function run(command: Command) {
  document.execCommand(command, false);
}

function ToolbarButton({
  label,
  title,
  onClick,
}: {
  label: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(event) => {
        event.preventDefault();
        onClick();
      }}
      className="min-w-8 rounded bg-white px-2 py-1 text-xs font-bold text-[#16324f] hover:bg-[#eef8f6]"
    >
      {label}
    </button>
  );
}

/** Lightweight rich-text field (bold / italic / underline / align / list) stored as HTML. */
export function RichTextField({
  label,
  name,
  defaultValue = "",
  required,
  minHeight = 140,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  minHeight?: number;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);

  function sync() {
    if (!editorRef.current || !hiddenRef.current) return;
    const html = editorRef.current.innerHTML;
    const text = editorRef.current.innerText.replace(/\u00a0/g, " ").trim();
    hiddenRef.current.value = text ? html : "";
  }

  useEffect(() => {
    if (!editorRef.current) return;
    const initial = defaultValue?.trim() ? defaultValue : "";
    editorRef.current.innerHTML = initial;
    if (hiddenRef.current) hiddenRef.current.value = initial;
  }, [defaultValue, name]);

  // Always flush editor HTML into the hidden input before FormData is built.
  useEffect(() => {
    const form = hiddenRef.current?.form;
    if (!form) return;
    const onSubmit = () => sync();
    form.addEventListener("submit", onSubmit, true);
    return () => form.removeEventListener("submit", onSubmit, true);
  }, []);

  return (
    <div className="text-sm font-semibold text-[#16324f]">
      <span>
        {label}
        {required ? <span className="text-[#b42318]"> *</span> : null}
      </span>
      <div className="mt-1 overflow-hidden rounded-xl border border-[#d7e4ea] bg-white">
        <div className="flex flex-wrap gap-1 border-b border-[#e4eef3] bg-[#f7fbfb] px-2 py-1.5">
          <ToolbarButton label="B" title="Bold" onClick={() => run("bold")} />
          <ToolbarButton label="I" title="Italic" onClick={() => run("italic")} />
          <ToolbarButton label="U" title="Underline" onClick={() => run("underline")} />
          <span className="mx-1 w-px self-stretch bg-[#d7e4ea]" />
          <ToolbarButton label="Left" title="Align left" onClick={() => run("justifyLeft")} />
          <ToolbarButton label="Center" title="Align center" onClick={() => run("justifyCenter")} />
          <ToolbarButton label="Right" title="Align right" onClick={() => run("justifyRight")} />
          <span className="mx-1 w-px self-stretch bg-[#d7e4ea]" />
          <ToolbarButton label="List" title="Bullet list" onClick={() => run("insertUnorderedList")} />
        </div>
        <div
          ref={editorRef}
          data-studio-rich-editor={name}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          onInput={sync}
          onBlur={sync}
          className="studio-rich-text max-w-none px-3 py-2 text-sm font-normal leading-6 text-[#16324f] outline-none"
          style={{ minHeight }}
        />
      </div>
      {/* Keep required off the hidden input — browsers skip/fail oddly on hidden required fields. */}
      <input ref={hiddenRef} type="hidden" name={name} defaultValue={defaultValue} data-studio-rich-hidden={name} />
    </div>
  );
}

/** Flush every contentEditable rich field into its hidden input before building FormData. */
export function flushStudioRichText(form: HTMLFormElement) {
  form.querySelectorAll<HTMLElement>("[data-studio-rich-editor]").forEach((editor) => {
    const name = editor.getAttribute("data-studio-rich-editor");
    if (!name) return;
    const hidden = form.querySelector<HTMLInputElement>(`input[data-studio-rich-hidden="${CSS.escape(name)}"]`);
    if (!hidden) return;
    const text = editor.innerText.replace(/\u00a0/g, " ").trim();
    hidden.value = text ? editor.innerHTML : "";
  });
}
