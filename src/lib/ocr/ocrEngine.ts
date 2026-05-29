import { createWorker, type Worker } from 'tesseract.js';

let worker: Worker | null = null;

/**
 * Initialize the Tesseract.js worker.
 */
async function getWorker(): Promise<Worker> {
  if (!worker) {
    worker = await createWorker('eng+tha', undefined, {
      logger: () => {},
    });
  }
  return worker;
}

/**
 * Run OCR on an image and return the recognized text and confidence.
 */
export async function runOcr(
  imageSource: string | File | Blob,
  onProgress?: (progress: number, status: string) => void
): Promise<{ text: string; confidence: number }> {
  onProgress?.(10, 'Initializing OCR engine...');

  const w = await getWorker();
  onProgress?.(30, 'Processing image...');

  const result = await w.recognize(imageSource);
  onProgress?.(90, 'Extracting text...');

  const text = result.data.text;
  const confidence = result.data.confidence;

  onProgress?.(100, 'Done');

  return { text, confidence };
}

/**
 * Terminate the worker to free memory.
 */
export async function terminateOcr(): Promise<void> {
  if (worker) {
    await worker.terminate();
    worker = null;
  }
}
