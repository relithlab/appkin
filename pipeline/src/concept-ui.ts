import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { z } from 'zod';

export const ConceptUi = z.object({ id: z.string().uuid(), path: z.string().min(1), sha256: z.string().regex(/^[a-f0-9]{64}$/), role: z.literal('approved_generated_concept') }).strict();
export async function conceptUiImages(value: unknown): Promise<string[]> {
  if (!value) return [];
  const concept = ConceptUi.parse(value);
  const stat = await fs.lstat(concept.path);
  if (!path.isAbsolute(concept.path) || !stat.isFile() || stat.isSymbolicLink() || stat.size > 12 * 1024 * 1024) throw new Error('Invalid approved concept image');
  const bytes = await fs.readFile(concept.path);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) || bytes.toString('ascii', 12, 16) !== 'IHDR' || bytes.readUInt32BE(16) < 1 || bytes.readUInt32BE(20) < 1 || bytes.readUInt32BE(16) > 8192 || bytes.readUInt32BE(20) > 8192 || createHash('sha256').update(bytes).digest('hex') !== concept.sha256) throw new Error('Approved concept image integrity check failed');
  return [concept.path];
}
export const conceptUiInstructions = '\nWhen approvedConcept exists, its attached image is the user-approved visual target, not optional inspiration. Preserve its composition, artwork, spacing, typography hierarchy, colors and visible controls. Use the pinned conceptFidelity contract and packaged illustration assets when supplied. Do not replace detailed approved artwork with circles, generic vector placeholders or a different illustration style. Implement text and controls as real accessible native UI; never render the whole screenshot as an app or overlay invisible controls on screenshot text. The concept is not evidence of an existing app or verified runtime behavior. Preserve the base core task and approved functionality; the user-approved concept governs the final visual treatment. Document necessary platform adaptations and verify them with actual APK screenshots.';
