import type { ReactNode } from "react";

/**
 * A flat Pixel-8-shaped frame, drawn in CSS rather than exported from
 * MockUPhone.
 *
 * The reference device is a Pixel 8: 1080 × 2400, i.e. 9:20, the aspect ratio
 * shared by most modern Android phones. Drawings are laid out on a 360 × 800
 * stage and scaled to the frame, so one screen works at hero size and at
 * contact-sheet size without re-exporting anything.
 *
 * Every screen is decorative: the frame carries a real description for screen
 * readers, the fake UI underneath is hidden from the accessibility tree.
 */
type Props = {
  children: ReactNode;
  width?: number;
  /** Force the app's dark palette, whatever the site theme is doing. */
  tone?: "light" | "dark";
  /** What this screen shows, for assistive tech. */
  label: string;
  className?: string;
};

const STAGE_W = 360;
const STAGE_H = 800;
const BEZEL = 9;

export function Phone({ children, width = 300, tone = "light", label, className }: Props) {
  const scale = (width - BEZEL * 2) / STAGE_W;

  return (
    <div className={`phone ${className ?? ""}`} style={{ width }} role="img" aria-label={label}>
      <div className="phone-body">
        <span className="phone-key phone-key-power" />
        <span className="phone-key phone-key-volume" />
        <div className="phone-screen" style={{ height: STAGE_H * scale }}>
          <div
            className={`screen ${tone === "dark" ? "screen-dark" : ""}`}
            style={{
              width: STAGE_W,
              height: STAGE_H,
              transform: `scale(${scale})`,
            }}
            aria-hidden="true"
          >
            {children}
          </div>
          <span className="phone-cam" />
        </div>
      </div>
    </div>
  );
}
