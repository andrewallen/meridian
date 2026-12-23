import { ArrowRight } from "lucide-react";
import { Button, ExternalLink, Modal, Panel } from "@meridian/design-system";
import { version } from "../package.json";

const repository = "https://github.com/andrewallen/meridian";
const tag = "meridian-v" + version;

export function GettingStarted({ close, example, foundations }: {
  close: () => void;
  example: () => void;
  foundations: () => void;
}) {
  return (
    <Modal title="Build an app with Meridian" wide close={close}>
      <Panel title="Try the working application">
        <p>Northbank Film Festival has 184 ticket holders and only 160 seats. Find a new room, check the hire agreement, trace the payment and review the proposed move. The demonstration resets when you reload.</p>
        <Button emphasis="primary" onClick={example}>Open Northbank Festival <ArrowRight aria-hidden="true" /></Button>
      </Panel>
      <Panel title={"Start with Meridian " + version} treatment="ruled">
        <p>Download <strong>Meridian-Source-{version}.tar.gz</strong> and <strong>SHA256SUMS</strong> from the matching release. Verify the archive, unpack it into an empty project’s <code>meridian/</code> directory and follow the portable guide.</p>
        <div className="m-showcase-row">
          <ExternalLink href={repository + "/releases/tag/" + tag} concealed={false}>Get the release</ExternalLink>
          <ExternalLink href={repository + "/blob/" + tag + "/PORTABLE.md"} concealed={false}>Installation and examples</ExternalLink>
        </div>
      </Panel>
      <Panel title="Make the starter yours" treatment="ruled">
        <p>Notebook opens with figures hidden. Choose Show figures. Replace the fictional records in <code>src/data.ts</code>, compose pages in <code>src/page.tsx</code> and set your app name and destinations in <code>src/main.tsx</code>. Keep the shared stylesheet.</p>
        <p>In the catalogue, open <strong>Defaults and usage</strong>. Compare Default with Recommended and copy the full working example into a spare starter.</p>
        <Button emphasis="secondary" onClick={foundations}>Explore foundations</Button>
      </Panel>
    </Modal>
  );
}
