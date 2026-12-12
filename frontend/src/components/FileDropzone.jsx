import { useRef, useState } from "react";
import { FILE_ACCEPT_ATTR, formatFileSize, validateResumeFile } from "../constants";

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
        aria-label={labelledBy ? undefined : "Upload resume PDF or DOCX"}
        aria-labelledby={labelledBy}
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
            <span className="dropzone__format-tag">{extLabel}</span>
            <div className="dropzone__file-meta">
              <div className="dropzone__filename" title={file.name}>
                {file.name}
              </div>
              <div className="dropzone__hint tnum">
                {formatFileSize(file.size)} · Ready for ATS parsing
              </div>
            </div>
            <div className="dropzone__file-actions">
              <button
                type="button"
                className="dropzone__action-btn"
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
              ↑
            </div>
            <p className="dropzone__title">
              Drop resume PDF or DOCX
            </p>
            <p className="dropzone__hint">
              Click to browse · Max 5 MB
            </p>
          </div>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
