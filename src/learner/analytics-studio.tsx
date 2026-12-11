"use client";

import { useId, useMemo, useState, type ReactNode } from "react";

import type { DashboardCourse } from "@/src/learner/progress";
import type { WeekBucket } from "@/src/learner/dashboard-data";

const BAR_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#14c4b0",
  "#6366f1",
  "#84cc16",
];

const STATUS_COLORS = {
  completed: "#10b981",
  in_progress: "#3b82f6",
  not_started: "#f59e0b",
  unavailable: "#94a3b8",
} as const;

export function AnalyticsStudio({
  courses,
  weekMinutes = [0, 0, 0, 0, 0, 0, 0],
  days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  averagePercent,
  completionOverTime,
}: {
  courses: DashboardCourse[];
  weekMinutes?: number[];
  days?: string[];
  averagePercent: number;
  completionOverTime: WeekBucket[];
}) {
  const baseId = useId();

  const weekPoints = useMemo(
    () =>
      days.map((day, index) => ({
        id: day,
        label: day,
        value: weekMinutes[index] ?? 0,
      })),
    [days, weekMinutes],
  );

  const historyPoints = useMemo(
    () =>
      completionOverTime.map((bucket) => ({
        id: bucket.week,
        label: bucket.week,
        value: bucket.count,
      })),
    [completionOverTime],
  );

  const linePoints = useMemo(() => {
    const weeklyTotal = weekPoints.reduce((sum, point) => sum + point.value, 0);
    if (weeklyTotal > 0) return { mode: "week" as const, points: weekPoints, unit: "min" };
    return { mode: "history" as const, points: historyPoints, unit: "lessons" };
  }, [historyPoints, weekPoints]);

  const statusSlices = useMemo(() => {
    const counts = {
      completed: 0,
      in_progress: 0,
      not_started: 0,
      unavailable: 0,
    };
    for (const course of courses) counts[course.state] += 1;
    return (
      [
        { id: "completed", label: "Completed", value: counts.completed, color: STATUS_COLORS.completed },
        { id: "in_progress", label: "In progress", value: counts.in_progress, color: STATUS_COLORS.in_progress },
        { id: "not_started", label: "Not started", value: counts.not_started, color: STATUS_COLORS.not_started },
        { id: "unavailable", label: "Unavailable", value: counts.unavailable, color: STATUS_COLORS.unavailable },
      ] as const
    ).filter((slice) => slice.value > 0);
  }, [courses]);

  const barItems = useMemo(
    () =>
      [...courses]
        .sort((a, b) => b.percent - a.percent)
        .slice(0, 12)
        .map((course, index) => ({
          id: course.enrollmentId,
          label: course.title,
          shortLabel: course.title.length > 16 ? `${course.title.slice(0, 14)}…` : course.title,
          value: course.percent,
          color: BAR_COLORS[index % BAR_COLORS.length],
          detail: `${course.completed}/${course.total} lessons`,
        })),
    [courses],
  );

  return (
    <div className="space-y-4">
      <div className="load-in flex flex-wrap items-end justify-between gap-2" style={{ animationDelay: "0.05s" }}>
        <div>
          <h2 className="text-lg font-extrabold text-[#16324f]">Analytics</h2>
          <p className="text-xs text-[#7b8fa0]">Graphical view of your learning progress</p>
        </div>
        <p className="rounded-full bg-[#e8fbf7] px-3 py-1 text-xs font-bold text-[#0e9b8d]">
          {averagePercent}% avg completion
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel
          title={linePoints.mode === "week" ? "Learning activity" : "Lesson completions"}
          subtitle={
            linePoints.mode === "week"
              ? "Minutes studied over the last 7 days"
              : "Lessons completed over recent weeks"
          }
          delay="0.1s"
        >
          <LinePanel points={linePoints.points} unit={linePoints.unit} gradientId={`${baseId}-line`} />
        </Panel>

        <Panel title="Course distribution" subtitle="Breakdown by course status" delay="0.18s">
          <DonutPanel slices={[...statusSlices]} emptyLabel="Enroll in a course to see distribution." />
        </Panel>
      </div>

      <Panel title="Detailed progress analysis" subtitle="Completion across your courses" delay="0.26s">
        <BarPanel items={barItems} emptyLabel="Enroll in a course to see progress bars." />
      </Panel>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  delay,
  children,
}: {
  title: string;
  subtitle: string;
  delay: string;
  children: ReactNode;
}) {
  return (
    <article
      className="load-in overflow-hidden rounded-[22px] bg-white shadow-[0_4px_20px_rgba(16,37,63,0.06)] ring-1 ring-[#eef3f4]"
      style={{ animationDelay: delay }}
    >
      <div className="border-b border-[#f0f5f7] px-5 py-4">
        <h3 className="text-sm font-extrabold text-[#16324f]">{title}</h3>
        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8aa0b0]">{subtitle}</p>
      </div>
      <div className="p-5">{children}</div>
    </article>
  );
}

function LinePanel({
  points,
  unit,
  gradientId,
}: {
  points: { id: string; label: string; value: number }[];
  unit: string;
  gradientId: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const peak = Math.max(...points.map((p) => p.value), 0);
  const maxValue = peak <= 0 ? 4 : peak <= 10 ? Math.ceil(peak) : Math.ceil(peak / 5) * 5;
  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(maxValue * ratio));

  const width = 760;
  const height = 260;
  const pad = { top: 28, right: 20, bottom: 28, left: 12 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const axisY = height - pad.bottom;

  const plotted = points.map((point, index) => {
    const x =
      points.length === 1 ? pad.left + plotW / 2 : pad.left + (index / (points.length - 1)) * plotW;
    const y = pad.top + plotH - (point.value / Math.max(maxValue, 1)) * plotH;
    return { ...point, x, y, index };
  });

  let linePath = "";
  if (plotted.length === 1) linePath = `M ${plotted[0].x} ${plotted[0].y}`;
  else if (plotted.length > 1) {
    linePath = `M ${plotted[0].x} ${plotted[0].y}`;
    for (let i = 1; i < plotted.length; i++) {
      const prev = plotted[i - 1];
      const curr = plotted[i];
      const midX = (prev.x + curr.x) / 2;
      linePath += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
    }
  }
  const areaPath =
    linePath && plotted.length
      ? `${linePath} L ${plotted[plotted.length - 1].x} ${axisY} L ${plotted[0].x} ${axisY} Z`
      : "";

  const active = hovered !== null ? plotted[hovered] : null;
  const hasData = points.some((p) => p.value > 0);

  if (!points.length) {
    return <EmptyChart message="No activity data yet." />;
  }

  return (
    <div>
      <div className="mb-3 flex min-h-[42px] items-center justify-between rounded-xl bg-[#f4fbfa] px-4 py-2 text-xs ring-1 ring-[#e4eeea]">
        {active ? (
          <>
            <span className="font-extrabold uppercase tracking-wide text-[#0e9b8d]">
              {active.value} {unit === "min" ? "min studied" : "lessons"}
            </span>
            <span className="font-bold text-[#5c6f80]">{active.label}</span>
          </>
        ) : (
          <span className="text-[#7b8fa0]">
            {hasData ? "Hover a point to inspect" : "Complete a lesson to populate this chart"}
          </span>
        )}
      </div>

      <div className="flex gap-2">
        <div className="flex h-64 flex-col justify-between pt-2 pb-7 text-right text-[11px] font-semibold tabular-nums text-[#8aa0b0]">
          {yTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-64 w-full">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label="Learning activity line chart">
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = pad.top + plotH * ratio;
                return (
                  <line
                    key={ratio}
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke={ratio === 1 ? "#b7c9d4" : "#e8f0f4"}
                    strokeWidth="1"
                    strokeDasharray={ratio === 1 ? undefined : "4 5"}
                  />
                );
              })}

              <line x1={pad.left} y1={pad.top} x2={pad.left} y2={axisY} stroke="#8aa0b0" strokeWidth="1.5" />
              <line x1={pad.left} y1={axisY} x2={width - pad.right} y2={axisY} stroke="#8aa0b0" strokeWidth="1.5" />

              {active ? (
                <line
                  x1={active.x}
                  y1={pad.top}
                  x2={active.x}
                  y2={axisY}
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
              ) : null}

              {areaPath ? <path className="chart-area-in" d={areaPath} fill={`url(#${gradientId})`} /> : null}
              {linePath ? (
                <path
                  className="chart-line-draw"
                  d={linePath}
                  pathLength={1}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {plotted.map((point) => (
                <g key={point.id}>
                  <text
                    x={point.x}
                    y={point.y - 14}
                    textAnchor="middle"
                    className="chart-point-in fill-[#64748b] text-[11px] font-bold"
                    style={{ animationDelay: `${0.5 + point.index * 0.07}s` }}
                  >
                    {point.value}
                  </text>
                  <circle
                    className="chart-point-in"
                    cx={point.x}
                    cy={point.y}
                    r={hovered === point.index ? 6.5 : 4.5}
                    fill="#06b6d4"
                    stroke="#fff"
                    strokeWidth="2.5"
                    style={{ animationDelay: `${0.5 + point.index * 0.07}s` }}
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={18}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(point.index)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <title>{`${point.label}: ${point.value} ${unit}`}</title>
                  </circle>
                </g>
              ))}
            </svg>
          </div>
          <div
            className="mt-1 grid text-center text-[11px] font-semibold text-[#6b7f91]"
            style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}
          >
            {points.map((point, index) => (
              <button
                key={point.id}
                type="button"
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
                className={hovered === index ? "text-[#0e9b8d]" : ""}
              >
                {point.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DonutPanel({
  slices,
  emptyLabel,
}: {
  slices: { id: string; label: string; value: number; color: string }[];
  emptyLabel: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  if (!slices.length || total === 0) return <EmptyChart message={emptyLabel} />;

  const cx = 100;
  const cy = 100;
  const outer = 78;
  const inner = 48;
  let angle = -Math.PI / 2;

  const arcs = slices.map((slice, index) => {
    const sweep = (slice.value / total) * Math.PI * 2;
    const start = angle;
    const end = angle + sweep;
    angle = end;
    const large = sweep > Math.PI ? 1 : 0;
    const x1 = cx + Math.cos(start) * outer;
    const y1 = cy + Math.sin(start) * outer;
    const x2 = cx + Math.cos(end) * outer;
    const y2 = cy + Math.sin(end) * outer;
    const ix1 = cx + Math.cos(end) * inner;
    const iy1 = cy + Math.sin(end) * inner;
    const ix2 = cx + Math.cos(start) * inner;
    const iy2 = cy + Math.sin(start) * inner;
    const path =
      slices.length === 1
        ? ""
        : `M ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${inner} ${inner} 0 ${large} 0 ${ix2} ${iy2} Z`;
    return { ...slice, path, index, pct: Math.round((slice.value / total) * 100) };
  });

  const active = hovered !== null ? arcs[hovered] : null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-52 w-52">
        <svg viewBox="0 0 200 200" className="h-full w-full chart-area-in" role="img" aria-label="Course distribution donut">
          {slices.length === 1 ? (
            <>
              <circle cx={cx} cy={cy} r={outer} fill={slices[0].color} />
              <circle cx={cx} cy={cy} r={inner} fill="#fff" />
            </>
          ) : (
            arcs.map((arc) => (
              <path
                key={arc.id}
                d={arc.path}
                fill={arc.color}
                opacity={hovered === null || hovered === arc.index ? 1 : 0.45}
                className="cursor-pointer transition-opacity"
                onMouseEnter={() => setHovered(arc.index)}
                onMouseLeave={() => setHovered(null)}
              >
                <title>{`${arc.label}: ${arc.value} (${arc.pct}%)`}</title>
              </path>
            ))
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-extrabold tabular-nums text-[#16324f]">{active ? active.value : total}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7b8fa0]">
              {active ? active.label : "Courses"}
            </p>
          </div>
        </div>
      </div>

      <ul className="flex w-full flex-wrap justify-center gap-2">
        {arcs.map((arc) => (
          <li key={arc.id}>
            <button
              type="button"
              onMouseEnter={() => setHovered(arc.index)}
              onMouseLeave={() => setHovered(null)}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                hovered === arc.index
                  ? "bg-[#f4fbfa] text-[#16324f] ring-[#12c4a8]/40"
                  : "bg-[#f8fcfc] text-[#5c6f80] ring-[#e4eef3]"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: arc.color }} />
              {arc.label}
              <span className="tabular-nums text-[#16324f]">{arc.value}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BarPanel({
  items,
  emptyLabel,
}: {
  items: { id: string; label: string; shortLabel: string; value: number; color: string; detail: string }[];
  emptyLabel: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  if (!items.length) return <EmptyChart message={emptyLabel} />;

  const ticks = [100, 75, 50, 25, 0];
  const active = hovered !== null ? items[hovered] : null;

  return (
    <div>
      <div className="mb-3 flex min-h-[42px] items-center justify-between rounded-xl bg-[#f4fbfa] px-4 py-2 text-xs ring-1 ring-[#e4eeea]">
        {active ? (
          <>
            <span className="font-extrabold text-[#16324f]">{active.label}</span>
            <span className="font-extrabold" style={{ color: active.color }}>
              {active.value}% avg. progress · {active.detail}
            </span>
          </>
        ) : (
          <span className="text-[#7b8fa0]">Hover a bar to inspect course progress</span>
        )}
      </div>

      <div className="flex gap-3">
        <div className="flex h-64 flex-col justify-between pb-8 text-right text-[11px] font-semibold tabular-nums text-[#8aa0b0]">
          {ticks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div
            className="relative grid h-56 items-end gap-2 border-b border-l border-[#dce8ee] px-2 pt-6"
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-6 bottom-0 flex flex-col justify-between">
              {[0, 1, 2, 3].map((line) => (
                <span key={line} className="block w-full border-t border-dashed border-[#eef4f6]" />
              ))}
            </div>

            {items.map((item, index) => {
              const height = Math.max(item.value, item.value > 0 ? 4 : 0);
              const isActive = hovered === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="relative z-10 flex h-full flex-col items-center justify-end focus:outline-none"
                  onMouseEnter={() => setHovered(index)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                  aria-label={`${item.label}: ${item.value}%`}
                >
                  <span
                    className={`mb-1 text-[11px] font-extrabold tabular-nums ${isActive ? "text-[#16324f]" : "text-[#7b8fa0]"}`}
                  >
                    {item.value}%
                  </span>
                  <span className="flex h-[calc(100%-20px)] w-full items-end justify-center">
                    <span
                      className="bar-grow-in w-[70%] max-w-10 rounded-t-md"
                      style={{
                        height: `${height}%`,
                        background: `linear-gradient(180deg, ${item.color} 0%, ${item.color}cc 100%)`,
                        opacity: hovered === null || isActive ? 1 : 0.45,
                        animationDelay: `${0.12 + index * 0.05}s`,
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className="mt-2 grid gap-1 text-center"
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
          >
            {items.map((item, index) => (
              <span
                key={item.id}
                title={item.label}
                className={`line-clamp-2 text-[10px] font-semibold leading-tight ${
                  hovered === index ? "text-[#0e9b8d]" : "text-[#6b7f91]"
                }`}
              >
                {item.shortLabel}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="grid h-56 place-items-center rounded-2xl bg-[#f8fcfc] text-sm font-medium text-[#7b8fa0]">
      {message}
    </div>
  );
}
