import path from 'node:path';
import { execLogged } from './storage.js';

export async function checkApk(apk: string, log: string, maxBytes = 536870912) {
  if (path.extname(apk).toLowerCase() !== '.apk') throw new Error('Expected a built .apk artifact');
  const script = `import sys,zipfile,json,pathlib
p=pathlib.Path(sys.argv[1]);limit=int(sys.argv[2])
with zipfile.ZipFile(p) as z:
 entries=z.infolist();names=[x.filename for x in entries]
 if len(entries)>100000 or sum(x.file_size for x in entries)>limit: raise ValueError('APK expansion limit exceeded')
 if len(set(names))!=len(names): raise ValueError('Duplicate ZIP entries')
 for n in names:
  if n.startswith('/') or '..' in pathlib.PurePosixPath(n).parts or '\\\\' in n: raise ValueError('Unsafe APK path')
 if 'AndroidManifest.xml' not in names or 'classes.dex' not in names: raise ValueError('Not a complete standalone APK')
 if any(n.endswith('.apk') for n in names): raise ValueError('Nested APK archive unsupported')
 bad=z.testzip()
 if bad: raise ValueError('Corrupt ZIP member: '+bad)
 print(json.dumps({'entries':len(entries),'expanded_bytes':sum(x.file_size for x in entries)}))`;
  return JSON.parse(await execLogged('python3', ['-c', script, apk, String(maxBytes)], log));
}
