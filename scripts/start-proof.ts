import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const unitProof = (id: string): string => join('test', 'bugs', `${id}.test.ts`);
export const e2eProof = (id: string): string => join('e2e', 'bugs', `${id}.spec.ts`);

export function startIdsWithoutProof(starts: string[]): string[] {
  return starts.filter((id) => !existsSync(unitProof(id)) && !existsSync(e2eProof(id)));
}
