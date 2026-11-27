import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const uiBugs = ['S1', 'S2', 'M4', 'B5', 'B6', 'B7'];
export const unitProof = (id: string): string => join('test', 'bugs', `${id}.test.ts`);
export const e2eProof = (id: string): string => join('e2e', 'bugs', `${id}.spec.ts`);

export function startProofProblems(starts: string[]): { id: string; message: string }[] {
  return starts.flatMap((id) => {
    if (uiBugs.includes(id)) return existsSync(e2eProof(id)) ? [] : [{ id, message: `Start UI bug ${id} has no ${e2eProof(id)}` }];
    const ok = existsSync(unitProof(id)) || existsSync(e2eProof(id));
    return ok ? [] : [{ id, message: `Start bug ${id} has neither ${unitProof(id)} nor ${e2eProof(id)}` }];
  });
}
