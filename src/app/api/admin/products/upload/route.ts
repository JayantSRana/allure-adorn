import { NextResponse } from 'next/server';
import { adminGuard } from '@/lib/admin-auth';
import { saveMedia, listStudioMedia } from '@/lib/media-store';
import crypto from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_SIZE = 15 * 1024 * 1024; // 15MB raw upload limit

function resolveExtension(mime: string, originalName?: string): { ext: string; mime: string } {
  const m = (mime || '').toLowerCase();
  if (m.includes('webp')) return { ext: '.webp', mime: 'image/webp' };
  if (m.includes('png')) return { ext: '.png', mime: 'image/png' };
  if (m.includes('gif')) return { ext: '.gif', mime: 'image/gif' };
  if (m.includes('avif')) return { ext: '.avif', mime: 'image/avif' };
  if (m.includes('jpeg') || m.includes('jpg')) return { ext: '.jpg', mime: 'image/jpeg' };

  const lower = (originalName || '').toLowerCase();
  if (lower.endsWith('.webp')) return { ext: '.webp', mime: 'image/webp' };
  if (lower.endsWith('.png')) return { ext: '.png', mime: 'image/png' };
  if (lower.endsWith('.gif')) return { ext: '.gif', mime: 'image/gif' };
  if (lower.endsWith('.avif')) return { ext: '.avif', mime: 'image/avif' };
  return { ext: '.jpg', mime: 'image/jpeg' };
}

export async function GET() {
  const guard = adminGuard();
  if (guard) return guard;
  return NextResponse.json(listStudioMedia());
}

export async function POST(req: Request) {
  const guard = adminGuard();
  if (guard) return guard;

  try {
    const contentType = req.headers.get('content-type') || '';

    // Mode 1: JSON base64 upload (from client-side smart compressor)
    if (contentType.includes('application/json')) {
      const body = (await req.json()) as {
        dataUrl?: string;
        base64?: string;
        mimeType?: string;
        filename?: string;
      };

      let rawBase64 = body.base64 || '';
      let detectedMime = body.mimeType || 'image/webp';

      if (body.dataUrl && body.dataUrl.startsWith('data:')) {
        const commaIdx = body.dataUrl.indexOf(',');
        if (commaIdx > 0) {
          const header = body.dataUrl.slice(5, commaIdx);
          detectedMime = header.split(';')[0] || detectedMime;
          rawBase64 = body.dataUrl.slice(commaIdx + 1);
        }
      }

      if (!rawBase64) {
        return NextResponse.json({ error: 'No image data received.' }, { status: 400 });
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0) {
        return NextResponse.json({ error: 'Empty image buffer.' }, { status: 400 });
      }
      if (buffer.length > MAX_SIZE) {
        return NextResponse.json({ error: 'Image exceeds 15MB limit.' }, { status: 400 });
      }

      const { ext, mime } = resolveExtension(detectedMime, body.filename);
      const filename = `img-${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}${ext}`;
      const savedPath = await saveMedia(filename, buffer, mime);

      return NextResponse.json({
        success: true,
        path: savedPath,
        filename,
      });
    }

    // Mode 2: Standard multipart/form-data upload
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file selected.' }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'Photo is too large (max 15MB). Please choose a smaller photo.' },
        { status: 400 },
      );
    }

    const { ext, mime } = resolveExtension(file.type, file.name);
    const filename = `img-${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}${ext}`;
    const bytes = await file.arrayBuffer();
    const savedPath = await saveMedia(filename, Buffer.from(bytes), mime);

    return NextResponse.json({
      success: true,
      path: savedPath,
      filename,
    });
  } catch (e) {
    console.error('Upload error:', e);
    return NextResponse.json(
      { error: 'Could not upload photo. Please try again.' },
      { status: 500 },
    );
  }
}
