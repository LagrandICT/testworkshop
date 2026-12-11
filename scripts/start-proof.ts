import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { BugId } from './flags';

export const uiBugs: string[] = ['S1', 'S2', 'M4', 'B5', 'B6', 'B7', 'P3'];

export const BUILDS_DIR = '.builds';
export const unitProof = (id: string): string => join('test', 'bugs', `${id}.test.ts`);
export const e2eProof = (id: string): string => join('e2e', 'bugs', `${id}.spec.ts`);

export const FIXED_IN_BUILD2: BugId[] = ['S1', 'M4', 'D3', 'M1', 'P1'];

export function profileProofProblems(ids: BugId[]): { id: string; message: string }[] {
  return ids.flatMap((id) => {
    if (uiBugs.includes(id)) return existsSync(e2eProof(id)) ? [] : [{ id, message: `UI bug ${id} has no ${e2eProof(id)}` }];
    const ok = existsSync(unitProof(id)) || existsSync(e2eProof(id));
    return ok ? [] : [{ id, message: `Bug ${id} has neither ${unitProof(id)} nor ${e2eProof(id)}` }];
  });
}
