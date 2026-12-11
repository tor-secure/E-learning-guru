import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function SvgBase({ size = 18, className, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function DashboardIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
    </SvgBase>
  );
}

export function CapIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M3 9 12 4l9 5-9 5-9-5Z" />
      <path d="M7 11.5V16l5 3 5-3v-4.5" />
    </SvgBase>
  );
}

export function CatalogIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </SvgBase>
  );
}

export function CertificateIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="9" r="5" />
      <path d="M9 13.5 8 21l4-2 4 2-1-7.5" />
    </SvgBase>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </SvgBase>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </SvgBase>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </SvgBase>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </SvgBase>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M6 9a6 6 0 1 1 12 0c0 7 2.5 7 2.5 9H3.5C3.5 16 6 16 6 9Z" />
      <path d="M10 18a2 2 0 0 0 4 0" />
    </SvgBase>
  );
}

export function SignOutIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <path d="m10 17 5-5-5-5" />
      <path d="M15 12H3" />
    </SvgBase>
  );
}

export function PlayIcon({ size = 14, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 5.5v13l11-6.5-11-6.5Z" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </SvgBase>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </SvgBase>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </SvgBase>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </SvgBase>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="m6 9 6 6 6-6" />
    </SvgBase>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M12 3c1.8 3.2 5 5.4 5 9.5a5 5 0 1 1-10 0c0-2.1 1-4.1 2.4-5.7.2 1.5 1 2.4 2.1 2.9C11 7.2 11.4 5 12 3Z" />
    </SvgBase>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    </SvgBase>
  );
}

export function BookOpenIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H11v16H5.5A2.5 2.5 0 0 1 3 17.5v-11Z" />
      <path d="M21 6.5A2.5 2.5 0 0 0 18.5 4H13v16h5.5a2.5 2.5 0 0 0 2.5-2.5v-11Z" />
    </SvgBase>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M12 3 4.5 6v5.8c0 4.9 3.2 8.9 7.5 10.2 4.3-1.3 7.5-5.3 7.5-10.2V6L12 3Z" />
      <path d="m9.5 12.2 1.8 1.8 3.7-3.8" />
    </SvgBase>
  );
}

export function PictorialChartIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="6.5" cy="7" r="2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7" r="2" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="7" r="2" />
      <circle cx="6.5" cy="12.5" r="2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12.5" r="2" />
      <circle cx="17.5" cy="12.5" r="2" />
      <circle cx="6.5" cy="18" r="2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="2" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="18" r="2" fill="currentColor" stroke="none" />
    </SvgBase>
  );
}

export function BarChartIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M4 20h16" />
      <rect x="6" y="11" width="3" height="6" rx="1" />
      <rect x="10.5" y="6" width="3" height="11" rx="1" />
      <rect x="15" y="9" width="3" height="8" rx="1" />
    </SvgBase>
  );
}

export function LineChartIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M4 4v16h16" />
      <path d="m7 15 4-4 3 2.5L19 7" />
    </SvgBase>
  );
}

export function PieChartIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M20.5 13A8.5 8.5 0 1 1 11 3.5V12h9.5Z" />
      <path d="M14 3.8A8.5 8.5 0 0 1 20.2 10H14V3.8Z" />
    </SvgBase>
  );
}

export function TableChartIcon(props: IconProps) {
  return (
    <SvgBase {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M9 10v9" />
    </SvgBase>
  );
}

export function FilledUnitCapIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 3 2 8.2 12 13.4l8.2-4.26V15h1.8V8.2L12 3Z" />
      <path d="M6 12.1V16c0 2 2.7 3.8 6 3.8s6-1.8 6-3.8v-3.9l-6 3.1-6-3.1Z" />
    </svg>
  );
}

export function FilledUnitBookIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5a2.5 2.5 0 0 0 2.5-2.5v-12Z" />
    </svg>
  );
}

export function FilledUnitClockIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm.85 5a.85.85 0 0 0-1.7 0v4.85c0 .28.14.54.38.7l3 2a.85.85 0 1 0 .94-1.42l-2.62-1.75V7.5Z"
      />
    </svg>
  );
}
