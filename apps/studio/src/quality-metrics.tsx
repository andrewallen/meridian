import { useState } from "react";
import { MetricBand, ToggleChoice } from "@meridian/design-system/core";

export function QualityMetrics() {
  const [scenario, change] = useState("Verified");
  return (
    <div className="m-showcase-grid">
      <p>Simulated weekly lab checks · compared with last week</p>
      <ToggleChoice
        className="m-gallery-options"
        label="Review scenario"
        options={["Verified", "Partial", "Missing"]}
        value={scenario}
        onChange={change}
      />
      <MetricBand
        treatment="contained"
        items={
          scenario === "Missing"
            ? [
                {
                  label: "Turnaround",
                  value: null,
                  quality: "unavailable",
                  delta: "2 h faster",
                  sub: "No change shown without a reading.",
                },
                {
                  label: "Rechecks",
                  value: null,
                  quality: "unavailable",
                  allowDeltaWhenUnavailable: true,
                  delta: "Overdue",
                  deltaTone: "bad",
                  sub: "The submission deadline has passed.",
                },
              ]
            : scenario === "Partial"
              ? [
                  {
                    label: "Turnaround",
                    value: "8 h",
                    quality: "partial",
                    valTone: "warn",
                    change: {
                      value: "2 h longer",
                      direction: "up",
                      desirability: "adverse",
                    },
                    sparkline: [5, 6, null, 6, 8],
                  },
                  {
                    label: "Rechecks",
                    value: 4,
                    quality: "provisional",
                    valTone: "bad",
                    delta: "Above limit",
                    deltaTone: "warn",
                    sub: "Weekly limit of 3",
                  },
                ]
              : [
                  {
                    role: "primary",
                    label: "Turnaround",
                    value: "4 h",
                    quality: "verified",
                    valTone: "ok",
                    change: {
                      value: "2 h faster",
                      direction: "down",
                      desirability: "favorable",
                    },
                    sparkline: [7, 5, 6, 6, 4],
                    evidence: {
                      basis: "Calculated",
                      verification: "Verified",
                      coverage: "Complete",
                      freshness: "Current",
                      method:
                        "Median time from receipt to review across all completed checks.",
                      source: "Fictional lab log",
                      access: "Available",
                    },
                  },
                  {
                    role: "supporting",
                    label: "Rechecks",
                    value: 2,
                    quality: "verified",
                    change: {
                      value: "No change",
                      direction: "flat",
                      desirability: "neutral",
                    },
                    sub: "Weekly limit of 3",
                  },
                ]
        }
      />
    </div>
  );
}
