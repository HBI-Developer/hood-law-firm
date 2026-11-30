import type { ChangeEvent, ReactNode, RefObject } from "react";
import { useId } from "react";

interface UploadDropzoneProps {
  label: string;
  hint: string;
  fileName?: string;
  error?: string;
  icon: ReactNode;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  labelClassName: string;
  zoneClassName: string;
}

/** Keyboard-accessible dropzone: one label wrapping a focusable file input. */
export function UploadDropzone({
  label,
  hint,
  fileName,
  error,
  icon,
  inputRef,
  onChange,
  labelClassName,
  zoneClassName,
}: UploadDropzoneProps) {
  const inputId = useId();
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className={`${zoneClassName} cursor-pointer group`}>
        <span className={labelClassName}>{label}</span>
        {icon}
        <p className="text-sm text-secondary/75 font-secondary">{fileName ?? hint}</p>
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept=".pdf"
          aria-describedby={errorId}
          className="sr-only"
          onChange={onChange}
        />
      </label>
      {error && (
        <p id={errorId} role="alert" className="text-red-500 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
