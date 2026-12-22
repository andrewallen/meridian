import type { ReactNode } from "react";
import { choices, type useAppearance } from "./appearance";
import { Modal } from "./components";
import { Button } from "./controls";
import { SelectMenu, ToggleChoice } from "./surfaces";

const appearanceRows = [
  ["theme", "Appearance", "Follow your device or choose a light or dark theme."],
  ["density", "Density", "Adjust the spacing around controls and content."],
  [
    "palette",
    "Accent colour",
    "Used for primary actions, links, focus and selected controls. Chart colours stay the same.",
  ],
  ["motion", "Motion", "Follow your device or reduce transitions."],
] as const;

type IdleControl =
  | { idle: string; onIdleChange: (value: string) => void; defaultIdle?: string }
  | { idle?: never; onIdleChange?: never; defaultIdle?: never };

/**
 * Mount while Settings is open. Supply both idle props to offer session-only
 * re-masking through the consumer's usePrivacy hook. Restore defaults resets
 * appearance and the idle choice to defaultIdle, leaving children untouched.
 */
export function WorkspaceSettings({
  settings,
  idle,
  defaultIdle = "Off",
  onIdleChange,
  close,
  children,
}: {
  settings: ReturnType<typeof useAppearance>;
  close: () => void;
  children?: ReactNode;
} & IdleControl) {
  return (
    <Modal title="Settings" wide allowBackground close={close}>
      <div className="m-preferences">
        <div>
          <p>Changes apply immediately in this browser.</p>
          {appearanceRows.map(([key, title, summary]) => (
            <div className="m-preference-row" key={key}>
              <div>
                <h2>{title}</h2>
                <p>{summary}</p>
              </div>
              {key === "palette" || key === "density" ? (
                <SelectMenu
                  className="m-accent-choice"
                  label={title}
                  options={choices[key]}
                  value={settings.values[key]}
                  onValueChange={(v) => settings.change(key, v)}
                />
              ) : (
                <ToggleChoice
                  label={title}
                  options={choices[key]}
                  value={settings.values[key]}
                  onChange={(v) => settings.change(key, v)}
                />
              )}
            </div>
          ))}
          {onIdleChange && (
            <div className="m-preference-row">
              <div>
                <h2>Hide figures when idle</h2>
                <p>Hide figures again after a period without pointer, keyboard or touch activity. This setting lasts for the current visit.</p>
              </div>
              <ToggleChoice
                label="Hide figures when idle"
                options={["Off", "5 minutes", "15 minutes"]}
                value={idle}
                onChange={onIdleChange}
              />
            </div>
          )}
          <Button
            emphasis="text"
            className="m-preference-reset"
            disabled={settings.isDefault && (idle === undefined || idle === defaultIdle)}
            onClick={() => {
              settings.reset();
              onIdleChange?.(defaultIdle);
            }}
          >
            Restore defaults
          </Button>
          {children}
        </div>
      </div>
    </Modal>
  );
}
