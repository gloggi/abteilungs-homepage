export const ALLOWED_UPLOAD_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "gif",
  "svg",
  "pdf",
  "ico",
  "docx",
  "xlsx",
  "pptx",
  "mp3",
  "mp4",
  "zip",
];
let limitsPromise = null;

export const loadUploadLimits = (callApi) => {
  if (!limitsPromise) {
    limitsPromise = callApi("get", "/files/limits")
      .then((response) => ({
        maxSize: response.data.maxSize || null,
      }))
      .catch(() => {
        limitsPromise = null;
        return { maxSize: null };
      });
  }
  return limitsPromise;
};

export const getFileExtension = (name = "") => {
  const index = name.lastIndexOf(".");
  return index > 0 ? name.slice(index + 1).toLowerCase() : "";
};

export const formatFileSize = (bytes) => {
  if (!bytes) return "0 B";
  const units = ["B", "kB", "MB", "GB"];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${Number((bytes / Math.pow(1024, i)).toFixed(1))} ${units[i]}`;
};

export const validateUploadFile = (
  file,
  $t,
  allowedExtensions = ALLOWED_UPLOAD_EXTENSIONS,
  maxBytes = null,
) => {
  const extension = getFileExtension(file.name);
  if (!allowedExtensions.includes(extension)) {
    return $t("dashboard.upload.typeNotAllowed", {
      types: allowedExtensions.join(", "),
    });
  }
  if (file.size === 0) {
    return $t("dashboard.upload.emptyFile");
  }
  if (maxBytes && file.size > maxBytes) {
    return $t("dashboard.upload.tooLarge", {
      size: formatFileSize(file.size),
      max: formatFileSize(maxBytes),
    });
  }
  return null;
};

export const getUploadErrorMessage = (error, $t, maxBytes = null) => {
  if (error?.code === "ERR_CANCELED") {
    return $t("dashboard.upload.canceled");
  }
  const response = error?.response;
  if (!response) {
    return error?.code === "ECONNABORTED"
      ? $t("dashboard.upload.timeout")
      : $t("dashboard.upload.networkError");
  }
  const data = response.data || {};
  switch (response.status) {
    case 413:
      return maxBytes
        ? $t("dashboard.upload.tooLargeForServer", {
            max: formatFileSize(maxBytes),
          })
        : $t("dashboard.upload.tooLargeForServerUnknown");
    case 422:
      if (!data.errors && data.message) return data.message;
      return $t("dashboard.fileNotSupportedOrTooLarge");
    case 401:
    case 403:
      return data.message || $t("dashboard.noPermission");
    default:
      return data.message && response.status < 500
        ? data.message
        : $t("dashboard.upload.serverError");
  }
};
