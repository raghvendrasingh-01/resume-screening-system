import { useRef, useState } from "react";
import { FILE_ACCEPT_ATTR, formatFileSize, validateResumeFile } from "../constants";

function PaperclipIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M8.5 12.5l6.2-6.2a3 3 0 1 1 4.3 4.3l-8.1 8.1a5 5 0 0 1-7.1-7.1l8.1-8.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="square"
      />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M6 2.5h8l4 4v15H6zM14 2.5v4h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="miter"
      />
      <path d="M9 12h6M9 15.5h6M9 8.5h3" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default function FileDropzone({
  file,
  onFileSelected,
  onError = () => {},
  error = "",
  disabled = false,
  labelledBy,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndSelect = (candidate) => {
    if (!candidate) return;
    const validationError = validateResumeFile(candidate);
    if (validationError) {
      onError(validationError);
      onFileSelected(null);
      return;
    }
    onError("");
    onFileSelected(candidate);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    validateAndSelect(e.dataTransfer.files?.[0]);
  };

  const handleChange = (e) => {
    validateAndSelect(e.target.files?.[0]);
  };

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  };

  const clearFile = (e) => {
    e.stopPropagation();
    onError("");
    onFileSelected(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const extLabel = file?.name?.toLowerCase().endsWith(".docx") ? "DOCX" : "PDF";

  return (
    <div className="dropzone-wrap">
      <div
        className={
          "dropzone" +
          (isDragging ? " dropzone--active" : "") +
          (disabled ? " dropzone--disabled" : "") +
          (file ? " dropzone--has-file" : "")
        }
        role="button"
        tabIndex={0}
        aria-label={labelledBy ? undefined : "Upload a résumé PDF or DOCX"}
        aria-labelledby={labelledBy}
        aria-disabled={disabled || undefined}
        onClick={openPicker}
        onKeyDown={onKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setIsDragging(false);
        }}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={FILE_ACCEPT_ATTR}
          className="dropzone__input"
          onChange={handleChange}
          disabled={disabled}
          hidden
        />

        {file ? (
          <div className="dropzone__file">
            <span className="dropzone__format-tag mono">
              <FileIcon />
              {extLabel}
            </span>
            <div className="dropzone__file-meta">
              <div className="dropzone__filename" title={file.name}>
                {file.name}
              </div>
              <div className="dropzone__hint mono tnum">
                {formatFileSize(file.size)} · Ready to read
              </div>
            </div>
            <div className="dropzone__file-actions">
              <button
                type="button"
                className="dropzone__action-btn mono"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  openPicker();
                }}
              >
                Replace
              </button>
              <button
                type="button"
                className="dropzone__remove"
                aria-label={`Remove ${file.name}`}
                disabled={disabled}
                onClick={clearFile}
              >
                ×
              </button>
            </div>
          </div>
        ) : (
          <div className="dropzone__empty">
            <div className="dropzone__icon-box" aria-hidden="true">
              <PaperclipIcon />
            </div>
            <div>
              <p className="dropzone__title">Drop your résumé</p>
              <p className="dropzone__hint mono">
                PDF / DOCX · Max 5 MB · Click to browse
              </p>
            </div>
            <span className="dropzone__corner mono" aria-hidden="true">
              +
            </span>
          </div>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
