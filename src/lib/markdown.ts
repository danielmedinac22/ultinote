import MarkdownIt from "markdown-it";
import taskLists from "markdown-it-task-lists";

const md = new MarkdownIt({
  html: false, // Security: disable HTML
  linkify: true, // Auto-link URLs
  typographer: true, // Smart quotes
  breaks: true, // Convert \n to <br>
}).use(taskLists);

export function renderMarkdown(content: string): string {
  return md.render(content);
}

export function extractTitle(content: string): string {
  // Try to extract title from first heading
  const match = content.match(/^#\s+(.+)$/m);
  if (match) {
    return match[1].trim();
  }

  // Fall back to first line
  const firstLine = content.split("\n")[0]?.trim();
  if (firstLine) {
    return firstLine.slice(0, 50) + (firstLine.length > 50 ? "..." : "");
  }

  return "Untitled";
}
