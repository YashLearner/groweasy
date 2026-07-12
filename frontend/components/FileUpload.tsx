"use client";

import { useCallback, useRef, useState } from "react";

interface FileUploadProps {
  onFileSelected: (file: File) => void;
  errorMessage?: string | null;
}

export function FileUpload({ onFileSelected, errorMessage }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".csv")) {
        onFileSelected(file); // let parent surface a consistent error message
        return;
      }
      onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload CSV file"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          isDragging
            ? "border-accent bg-accent-soft dark:bg-accent-dark/20"
            : "border-line bg-surface hover:border-accent/60 dark:border-lineDark dark:bg-surfaceDark"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <svg
          className={`mb-4 h-10 w-10 transition-transform ${
            isDragging ? "scale-110 text-accent" : "text-muted"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 8.25L12 3.75m0 0L7.5 8.25M12 3.75v13.5"
          />
        </svg>
        <p className="font-display text-lg font-medium text-ink dark:text-inkDark">
          Drop your CSV here
        </p>
        <p className="mt-1 text-sm text-muted">
          or click to browse — any column layout works
        </p>
      </div>
      {errorMessage && (
        <p className="mt-3 rounded-lg bg-danger-soft px-4 py-2 text-sm text-danger">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
