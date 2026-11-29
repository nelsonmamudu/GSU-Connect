// Saving a file to the phone, on both surfaces.
//
// In a browser a temporary link with a `download` attribute is enough. Inside
// the Android app that link is ignored by the WebView, so the file is written
// to the app cache and handed to Android's share sheet instead: the student
// picks "Save to Files", Drive, WhatsApp or wherever they want it. No storage
// permission is needed, and the existing FileProvider already covers the cache
// folder.

import { isNativeShell } from './platform';

export type SaveOutcome = 'shared' | 'downloaded';

interface SaveFileInput {
  fileName: string;
  blob?: Blob;
  /** A data: URL, e.g. an attachment read out of storage. */
  dataUrl?: string;
}

function safeFileName(fileName: string): string {
  const cleaned = (fileName || 'gsu-connect-file').replace(/[\\/:*?"<>|]+/g, '-').trim();
  return cleaned || 'gsu-connect-file';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma === -1 ? '' : result.slice(comma + 1));
    };
    reader.readAsDataURL(blob);
  });
}

async function resolveBlob(input: SaveFileInput): Promise<Blob> {
  if (input.blob) return input.blob;
  if (!input.dataUrl) throw new Error('There was no file to save.');
  const response = await fetch(input.dataUrl);
  if (!response.ok) throw new Error('The file could not be read.');
  return await response.blob();
}

function downloadInBrowser(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function saveFileToDevice(input: SaveFileInput): Promise<SaveOutcome> {
  const fileName = safeFileName(input.fileName);
  const blob = await resolveBlob(input);

  if (!isNativeShell()) {
    downloadInBrowser(blob, fileName);
    return 'downloaded';
  }

  // Loaded lazily so the website build does not carry the native plugins.
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);

  const written = await Filesystem.writeFile({
    path: fileName,
    data: await blobToBase64(blob),
    directory: Directory.Cache,
    recursive: true,
  });

  await Share.share({
    title: fileName,
    dialogTitle: `Save or share ${fileName}`,
    files: [written.uri],
  });

  return 'shared';
}
