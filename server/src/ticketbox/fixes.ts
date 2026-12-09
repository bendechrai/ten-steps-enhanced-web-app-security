/** Which of the ten fixes are switched on. The scenes set these; the app reads them on every request. */
import { NO_FIXES, STEPS, type FixId, type Fixes } from '@ticketbox/shared';

export class FixSwitches {
  private state: Fixes = { ...NO_FIXES };

  get current(): Fixes {
    return { ...this.state };
  }

  on(fix: FixId): boolean {
    return this.state[fix];
  }

  set(changes: Partial<Fixes>): Fixes {
    for (const step of STEPS) {
      const value = changes[step.fix];
      if (typeof value === 'boolean') this.state[step.fix] = value;
    }
    return this.current;
  }
}
