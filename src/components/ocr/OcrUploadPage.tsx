import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, Image, Loader2, AlertTriangle, FileText } from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { useAppStore } from '../../hooks/useAppStore';
import { runOcr } from '../../lib/ocr/ocrEngine';
import { parseOcrText } from '../../lib/ocr/parsers';
import { addEvidenceFile } from '../../db/repositories';
import { generateId } from '../../lib/utils';
import type { OcrResult } from '../../types';

export function OcrUploadPage() {
  const navigate = useNavigate();
  const addToast = useAppStore((s) => s.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      addToast('error', 'Please select an image file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      addToast('error', 'Image must be under 10MB');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, [addToast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const processOcr = async () => {
    if (!imagePreview || !imageFile) return;

    setProcessing(true);
    setProgress(0);
    setStatus('Starting OCR...');

    try {
      const { text, confidence } = await runOcr(imagePreview, (p, s) => {
        setProgress(p);
        setStatus(s);
      });

      if (!text.trim()) {
        addToast('warning', 'No text detected in image. Try a clearer image.');
        setProcessing(false);
        return;
      }

      // Parse OCR text
      const parsed = parseOcrText(text);

      // Save evidence file
      const evidenceId = generateId();
      await addEvidenceFile({
        id: evidenceId,
        fileName: imageFile.name,
        fileType: imageFile.type,
        fileSize: imageFile.size,
        imageDataUrl: imagePreview,
        ocrText: text,
        createdAt: new Date().toISOString(),
      });

      // Navigate to review with data
      const ocrResult: OcrResult = {
        rawText: text,
        confidence,
        detectedPlatform: parsed.detectedPlatform,
        extractedFields: parsed,
      };

      // Store in sessionStorage temporarily for the review page
      sessionStorage.setItem('ocrResult', JSON.stringify(ocrResult));
      sessionStorage.setItem('evidenceId', evidenceId);

      navigate('/ocr-review');
    } catch (err) {
      console.error('OCR error:', err);
      addToast('error', 'OCR processing failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="OCR Import" subtitle="Upload a slip or receipt" showBack />

      {/* Upload Area */}
      {!imagePreview ? (
        <div className="mt-4 space-y-3">
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="glass-card flex flex-col items-center justify-center py-16 px-6 cursor-pointer border-2 border-dashed border-border hover:border-accent transition-colors"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-muted mb-4">
              <Upload className="h-8 w-8 text-accent" />
            </div>
            <p className="text-sm font-semibold text-text-primary">Upload Image</p>
            <p className="text-xs text-text-muted mt-1">Tap to browse or drag & drop</p>
            <p className="text-xs text-text-muted">Supports JPG, PNG, WebP (max 10MB)</p>
          </div>

          <button
            onClick={() => cameraInputRef.current?.click()}
            className="w-full glass-card flex items-center justify-center gap-3 py-4 hover:bg-bg-card-hover transition-colors"
          >
            <Camera className="h-5 w-5 text-accent" />
            <span className="text-sm font-medium text-text-primary">Take Photo</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Image Preview */}
          <div className="glass-card overflow-hidden">
            <img
              src={imagePreview}
              alt="Uploaded slip"
              className="w-full max-h-72 object-contain bg-black/20"
            />
          </div>

          {/* Progress Bar */}
          {processing && (
            <div className="glass-card p-4">
              <div className="flex items-center gap-3 mb-3">
                <Loader2 className="h-5 w-5 text-accent animate-spin" />
                <span className="text-sm text-text-secondary">{status}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-bg-card overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-text-muted mt-2 text-center">{progress}%</p>
            </div>
          )}

          {/* Actions */}
          {!processing && (
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setImagePreview(null);
                  setImageFile(null);
                }}
                className="flex-1 rounded-xl border border-border bg-bg-card py-3 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-card-hover"
              >
                Change Image
              </button>
              <button
                onClick={processOcr}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-semibold text-white transition-all hover:bg-accent-hover active:scale-[0.98] shadow-lg"
              >
                <FileText className="h-4 w-4" />
                Extract Text
              </button>
            </div>
          )}
        </div>
      )}

      {/* Info Card */}
      <div className="mt-4 glass-card p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-text-primary">How OCR works</p>
            <ul className="mt-1.5 space-y-1 text-xs text-text-muted">
              <li>• OCR runs entirely in your browser — no data is uploaded</li>
              <li>• Results are suggestions only — you'll review before saving</li>
              <li>• Works best with clear, well-lit images</li>
              <li>• Supports English and Thai text</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
