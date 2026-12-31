export function padTwo(num: number): string {
  return num.toString().padStart(2, '0');
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${padTwo(mins)}:${padTwo(secs)}`;
  }
  return `${padTwo(mins)}:${padTwo(secs)}`;
}

export function formatDurationHuman(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${padTwo(secs)}s`;
}

export function formatClockTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getAnswerStyle(answer: string | null): { label: string; className: string } {
  switch (answer) {
    case 'YES':
      return { label: 'YES', className: 'text-emerald-300 bg-emerald-500/12 border-emerald-400/25' };
    case 'NO':
      return { label: 'NO', className: 'text-rose-300 bg-rose-500/12 border-rose-400/25' };
    case 'MAYBE':
      return { label: 'MAYBE', className: 'text-amber-300 bg-amber-500/12 border-amber-400/25' };
    case 'SOMETIMES':
      return { label: 'SOMETIMES', className: 'text-sky-300 bg-sky-500/12 border-sky-400/25' };
    case 'NOT APPLICABLE':
      return { label: 'NOT APPLICABLE', className: 'text-slate-300 bg-slate-500/14 border-slate-400/25' };
    default:
      return { label: 'PENDING', className: 'text-amber-200/80 bg-amber-500/10 border-amber-400/20' };
  }
}
