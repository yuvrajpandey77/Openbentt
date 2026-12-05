import React from "react";

type Props = {
  onOpenSync?: () => void;
};

/**
 * Full upstream web-library SPA (3-pane layout) embedded from `/web-library/index.html`.
 * The SPA bootstraps credentials via `/api/auth/web-library-config` itself.
 */
export function OpenbenttWebLibrary({ onOpenSync }: Props) {
  return (
    <div className="ob-portal__wl-embed">
      <iframe
        className="ob-portal__wl-frame"
        title="Openbentt Library"
        src="/web-library/index.html"
        referrerPolicy="same-origin"
      />
      {onOpenSync ? (
        <span className="sr-only">
          Sync settings available from Account menu
          <button type="button" onClick={onOpenSync}>
            Sync setup
          </button>
        </span>
      ) : null}
    </div>
  );
}
