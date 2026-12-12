import 'server-only'

export type DetectedFile = { mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'; ext: string }

/**
 * Identify a file by its magic bytes. The browser-declared MIME type and file
 * extension are never trusted.
 */
export function detectFileType(bytes: Uint8Array): DetectedFile | null {
  const b = bytes
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
  if (
    b.length >= 8 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' }
  }
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' }
  }
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) {
    return { mime: 'application/pdf', ext: 'pdf' }
  }
  return null
}

export async function readUpload(
  value: FormDataEntryValue | null,
  opts: { maxBytes: number; allowed: DetectedFile['mime'][]; label: string },
): Promise<{ ok: true; bytes: Uint8Array; type: DetectedFile; size: number } | { ok: false; error: string }> {
  if (!value || typeof value === 'string' || value.size === 0) {
    return { ok: false, error: `Please attach the ${opts.label}.` }
  }
  if (value.size > opts.maxBytes) {
    return { ok: false, error: `The ${opts.label} is larger than ${Math.round(opts.maxBytes / 1024 / 1024)} MB.` }
  }
  const bytes = new Uint8Array(await value.arrayBuffer())
  const type = detectFileType(bytes)
  if (!type || !opts.allowed.includes(type.mime)) {
    return { ok: false, error: `The ${opts.label} must be a ${opts.allowed.map((m) => m.split('/')[1]!.toUpperCase()).join(', ')} file.` }
  }
  return { ok: true, bytes, type, size: value.size }
}
