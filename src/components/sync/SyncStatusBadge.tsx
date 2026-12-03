import { AlertCircle, CheckCircle2, CloudOff, Loader2 } from "lucide-react";

export type SyncInfo = {
  on?: boolean;
  lastSyncAt?: string | null;
  version?: number;
};

function when(value?: string | null) {
  if (!value) return "No sync yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No sync yet";
  return `Last sync ${date.toLocaleString()}`;
}

export function SyncStatusBadge({
  sync,
  loading = false,
  error = "",
}: {
  sync?: SyncInfo | null;
  loading?: boolean;
  error?: string;
}) {
  if (loading) {
    return (
      <p className="ob-sync-badge is-busy" role="status">
        <Loader2 aria-hidden="true" />
        <span>Checking sync…</span>
      </p>
    );
  }
  if (error) {
    return (
      <p className="ob-sync-badge is-err" role="status">
        <AlertCircle aria-hidden="true" />
        <span>{error}</span>
      </p>
    );
  }
  if (sync?.on) {
    return (
      <p className="ob-sync-badge is-on" role="status">
        <CheckCircle2 aria-hidden="true" />
        <span>Sync on</span>
        <span className="ob-sync-badge__when">{when(sync.lastSyncAt)}</span>
      </p>
    );
  }
  return (
    <p className="ob-sync-badge is-off" role="status">
      <CloudOff aria-hidden="true" />
      <span>Sync off</span>
    </p>
  );
}
