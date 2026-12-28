'use client';

import { useLive } from '../home/live';
import { DependabotPanel, RigPanel, rigFlags } from './Dashboard';
import { loadRig } from './parts';
import ui from '../ui.module.css';
import t from './today.module.css';

// The PC's page (/work/pc/): what the rig last reported, with the site card
// and Rebuild, then the Dependabot round for the weekly pass.

export default function PcPage() {
  const [rig] = useLive(loadRig);
  const flags = rigFlags(rig);
  return (
    <div className={t.today}>
      <section className={ui.panel} aria-label="The rig">
        <h2 className={ui.head}>
          <span>The rig</span>
          {flags > 0 && <span>{flags === 1 ? '1 needs a look' : `${flags} need a look`}</span>}
        </h2>
        <RigPanel rig={rig} />
      </section>
      <section className={ui.panel} aria-label="Dependabot">
        <h2 className={ui.head}>
          <span>Dependabot</span>
        </h2>
        <DependabotPanel rig={rig} />
      </section>
    </div>
  );
}
