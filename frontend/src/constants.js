export const MAX_UPLOAD_MB = 5;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

export const ACCEPTED_EXTENSIONS = [".pdf", ".docx"];

export const MODEL_STORAGE_KEY = "resume-screener-selected-model";
export const THEME_STORAGE_KEY = "resume-screener-theme";

export const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const FILE_ACCEPT_ATTR = [
  ...ACCEPTED_MIME_TYPES,
  ...ACCEPTED_EXTENSIONS,
].join(",");

export function validateResumeFile(file) {
  if (!file) return "";

  const name = (file.name || "").toLowerCase();
  const okExt = ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
  const okMime = file.type && ACCEPTED_MIME_TYPES.includes(file.type);
  if (!okExt && !okMime) {
    return "Please choose a PDF or DOCX file.";
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return `File is too large (max ${MAX_UPLOAD_MB} MB).`;
  }

  return "";
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
