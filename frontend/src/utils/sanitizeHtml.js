import DOMPurify from "dompurify";

// Links mit target="_blank" bekommen immer rel="noopener noreferrer".
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A" && node.getAttribute("target") === "_blank") {
    node.setAttribute("rel", "noopener noreferrer");
  }
});

/**
 * Bereinigt HTML aus der API, bevor es per v-html gerendert wird.
 * Das Backend bereinigt beim Speichern ebenfalls, das hier ist die zweite Verteidigungslinie.
 */
export function sanitizeHtml(html) {
  if (!html) return "";
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ["target", "colwidth"],
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select"],
  });
}
