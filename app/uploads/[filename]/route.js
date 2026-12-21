import { promises as fs } from 'fs';
import path from 'path';

// Serves product images uploaded at runtime. New uploads live outside
// public/ (files added there after `next start` are not served until
// restart); legacy files in public/uploads are served as a fallback.
const CONTENT_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

const UPLOAD_DIRS = [
  path.join(process.cwd(), 'uploads'),
  path.join(process.cwd(), 'public', 'uploads'),
];

export async function GET(_request, { params }) {
  const { filename } = await params;

  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename) || filename.includes('..')) {
    return new Response('Not found', { status: 404 });
  }

  const contentType = CONTENT_TYPES[path.extname(filename).toLowerCase()];
  if (!contentType) {
    return new Response('Not found', { status: 404 });
  }

  for (const dir of UPLOAD_DIRS) {
    try {
      const data = await fs.readFile(path.join(/*turbopackIgnore: true*/ dir, filename));
      return new Response(data, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  return new Response('Not found', { status: 404 });
}
