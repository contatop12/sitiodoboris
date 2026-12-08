import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const paths = {
  root,
  src: join(root, 'src'),
  pages: join(root, 'src/pages'),
  partials: join(root, 'src/partials'),
  css: join(root, 'src/css'),
  ts: join(root, 'src/ts'),
  static: join(root, 'src/static'),
  data: join(root, 'src/data'),
  img: join(root, 'src/assets/img'),
  dist: join(root, 'dist'),
  distImg: join(root, 'dist/img'),
  imgCache: join(root, '.cache/img'),
};
