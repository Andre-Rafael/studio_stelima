import type { SVGProps } from 'react';

const base: SVGProps<SVGSVGElement> = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const HomeIcon = () => (
  <svg {...base}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></svg>
);
export const CalendarIcon = () => (
  <svg {...base}><rect x="3" y="4.5" width="18" height="16.5" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></svg>
);
export const UsersIcon = () => (
  <svg {...base}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5s5.9 2.1 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.8 3.1 2.6 3.5 5.2" /></svg>
);
export const BadgeIcon = () => (
  <svg {...base}><rect x="4" y="3" width="16" height="18" rx="2.5" /><circle cx="12" cy="10" r="3" /><path d="M8 17.5c.6-1.8 2.1-2.8 4-2.8s3.4 1 4 2.8" /></svg>
);
export const SparkleIcon = () => (
  <svg {...base}><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" /><path d="M19 15.5c.2 1.4 1 2.2 2.5 2.5-1.5.3-2.3 1.1-2.5 2.5-.2-1.4-1-2.2-2.5-2.5 1.5-.3 2.3-1.1 2.5-2.5Z" /></svg>
);
export const PlusIcon = () => (
  <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
);
export const EditIcon = () => (
  <svg {...base} width={17} height={17}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>
);
export const TrashIcon = () => (
  <svg {...base} width={17} height={17}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const CheckIcon = () => (
  <svg {...base} width={17} height={17}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const XIcon = () => (
  <svg {...base} width={17} height={17}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const SearchIcon = () => (
  <svg {...base} width={18} height={18}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
);
export const ClockIcon = () => (
  <svg {...base} width={16} height={16}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const ClipboardIcon = () => (
  <svg {...base}><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" /></svg>
);
export const ArrowUpIcon = () => (
  <svg {...base} width={17} height={17}><path d="M12 19V5M6 11l6-6 6 6" /></svg>
);
export const ArrowDownIcon = () => (
  <svg {...base} width={17} height={17}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
);
export const RestoreIcon = () => (
  <svg {...base} width={17} height={17}><path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5" /><path d="M4 4v4.5h4.5" /></svg>
);
export const CoinIcon = () => (
  <svg {...base} width={17} height={17}><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 1.9 0 2.7 5 1.5 5 4.2 0 1.1-1 1.9-2.5 1.9-1.1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5" /></svg>
);
export const HistoryIcon = () => (
  <svg {...base} width={17} height={17}><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5" /><path d="M3.5 3.5v5h5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const ChatIcon = () => (
  <svg {...base} width={17} height={17}><path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.5-4.6a8.4 8.4 0 1 1 15.5-4.3Z" /><path d="M8.5 10.5h7M8.5 13.5h4.5" /></svg>
);
export const CameraIcon = () => (
  <svg {...base} width={17} height={17}><path d="M3.5 8.5A2 2 0 0 1 5.5 6.5h2l1.5-2h6l1.5 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const ChartIcon = () => (
  <svg {...base}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const ChevronLeftIcon = () => (
  <svg {...base} width={18} height={18}><path d="m15 5-7 7 7 7" /></svg>
);
export const ChevronRightIcon = () => (
  <svg {...base} width={18} height={18}><path d="m9 5 7 7-7 7" /></svg>
);
export const ListIcon = () => (
  <svg {...base} width={16} height={16}><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>
);
export const GridIcon = () => (
  <svg {...base} width={16} height={16}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M9 9v12M15 9v12" /></svg>
);
export const LogoutIcon = () => (
  <svg {...base}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></svg>
);
export const UserKeyIcon = () => (
  <svg {...base}><circle cx="9" cy="8" r="4" /><path d="M2.5 20c.8-3.4 3.4-5.5 6.5-5.5 1.2 0 2.3.3 3.2.8" /><circle cx="17.5" cy="15.5" r="2.5" /><path d="M19.3 17.3 22 20M20.5 18.5l-1 1" /></svg>
);
