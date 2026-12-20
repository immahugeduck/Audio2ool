import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';

interface DropZoneProps {
  onFileDrop: (file: File) => void;
  children: React.ReactNode;
}

export const DropZone: React.FC<DropZoneProps> = ({ onFileDrop, children }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('audio/')) {
        onFileDrop(file);
      }
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative min-h-screen"
    >
      {isDragging && (
        <div className="fixed inset-0 z-50 glass-panel border-2 border-dashed border-accent flex flex-col items-center justify-center text-text gap-3 pointer-events-none">
          <div className="p-4 rounded-2xl bg-accent-soft text-accent">
            <UploadCloud className="w-10 h-10 stroke-[1.5]" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight">Drop Audio File to Analyze</h2>
          <p className="text-sm text-text-muted">Supports MP3, WAV, OGG, FLAC, M4A, and AAC</p>
        </div>
      )}
      {children}
    </div>
  );
};
