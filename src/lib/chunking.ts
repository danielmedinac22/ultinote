/**
 * Chunking library for splitting notes into semantic chunks
 * Optimized for RAG and semantic search with embeddings
 * Based on 2025 best practices: 512 tokens per chunk with 20% overlap
 */

import { encoding_for_model } from "tiktoken";

export interface Chunk {
  index: number;
  content: string;
  heading: string | null;
  metadata: {
    tokenCount: number;
    wordCount: number;
    startPosition: number;
    endPosition: number;
    type: "header_section" | "paragraph" | "continuation";
    tags?: string[];
    folder?: string;
  };
}

export interface ChunkOptions {
  maxChunkSize: number; // Maximum tokens per chunk
  minChunkSize: number; // Minimum tokens per chunk (avoid tiny chunks)
  overlapSize: number; // Tokens to overlap between chunks for context
  includeTitle: boolean; // Include note title in first chunk
  includeTags: boolean; // Include tags in all chunks
}

const DEFAULT_OPTIONS: ChunkOptions = {
  maxChunkSize: 512, // tokens (recommended for embeddings)
  minChunkSize: 128, // tokens (avoid tiny chunks)
  overlapSize: 100, // tokens (~20% overlap)
  includeTitle: true,
  includeTags: true,
};

// Initialize tiktoken encoder for token counting
const encoder = encoding_for_model("text-embedding-3-small");

/**
 * Count tokens in a string using tiktoken
 */
function countTokens(text: string): number {
  try {
    return encoder.encode(text).length;
  } catch (error) {
    console.error("Error counting tokens:", error);
    // Fallback to approximate token count (1 token ≈ 0.75 words)
    return Math.ceil(countWords(text) * 0.75);
  }
}

/**
 * Count words in a string
 */
function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Split text into tokens and get a subset
 */
function getTextByTokens(text: string, startToken: number, tokenCount: number): string {
  try {
    const tokens = encoder.encode(text);
    const slice = tokens.slice(startToken, startToken + tokenCount);
    // Convert Uint8Array to string using TextDecoder
    const decoded = new TextDecoder().decode(encoder.decode(slice));
    return decoded;
  } catch (error) {
    console.error("Error slicing by tokens:", error);
    // Fallback to word-based splitting
    const words = text.trim().split(/\s+/).filter(Boolean);
    const startWord = Math.floor(startToken / 0.75);
    const wordCount = Math.floor(tokenCount / 0.75);
    return words.slice(startWord, startWord + wordCount).join(" ");
  }
}

/**
 * Split text into words and rejoin a subset
 * @internal Reserved for future use
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function getWords(text: string, start: number, count: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.slice(start, start + count).join(" ");
}

/**
 * Parse markdown content into sections based on headers
 */
interface Section {
  heading: string | null;
  level: number; // 0 = no heading, 1 = #, 2 = ##, etc.
  content: string;
  startPosition: number;
}

function parseMarkdownSections(content: string): Section[] {
  const lines = content.split("\n");
  const sections: Section[] = [];
  let currentSection: Section | null = null;
  let position = 0;

  for (const line of lines) {
    const headerMatch = line.match(/^(#{1,6})\s+(.+)$/);

    if (headerMatch) {
      // Save previous section if exists
      if (currentSection) {
        sections.push(currentSection);
      }

      // Start new section
      currentSection = {
        heading: headerMatch[2].trim(),
        level: headerMatch[1].length,
        content: "",
        startPosition: position,
      };
    } else {
      if (!currentSection) {
        // Content before first header
        currentSection = {
          heading: null,
          level: 0,
          content: "",
          startPosition: 0,
        };
      }
      currentSection.content += line + "\n";
    }

    position += line.length + 1; // +1 for newline
  }

  // Don't forget last section
  if (currentSection) {
    sections.push(currentSection);
  }

  return sections;
}

/**
 * Split a long text into paragraphs
 */
function splitIntoParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/) // Split on blank lines
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/**
 * Split a very long paragraph into sentences
 */
function splitIntoSentences(text: string): string[] {
  // Split on sentence-ending punctuation followed by space
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Create chunks from text with overlap (token-based)
 */
function createChunksFromText(
  text: string,
  heading: string | null,
  startPosition: number,
  options: ChunkOptions,
  startIndex: number,
  tags?: string[],
  folder?: string
): Chunk[] {
  const chunks: Chunk[] = [];
  const trimmedText = text.trim();
  const totalTokens = countTokens(trimmedText);

  if (totalTokens === 0) {
    return [];
  }

  // Prepare tags text if needed
  const tagsText = options.includeTags && tags && tags.length > 0
    ? `\n\nTags: ${tags.join(", ")}`
    : "";

  // If text is small enough, return as single chunk
  if (totalTokens <= options.maxChunkSize) {
    const contentWithHeading = heading ? `## ${heading}\n\n${trimmedText}` : trimmedText;
    const finalContent = contentWithHeading + tagsText;

    chunks.push({
      index: startIndex,
      content: finalContent,
      heading,
      metadata: {
        tokenCount: countTokens(finalContent),
        wordCount: countWords(trimmedText),
        startPosition,
        endPosition: startPosition + trimmedText.length,
        type: heading ? "header_section" : "paragraph",
        tags,
        folder,
      },
    });
    return chunks;
  }

  // Split into multiple chunks with overlap (token-based)
  let tokenIndex = 0;
  let chunkIndex = startIndex;

  while (tokenIndex < totalTokens) {
    const remainingTokens = totalTokens - tokenIndex;
    const chunkTokenCount = Math.min(options.maxChunkSize - countTokens(tagsText), remainingTokens);

    const chunkContent = getTextByTokens(trimmedText, tokenIndex, chunkTokenCount);

    // Add heading context to first chunk of section
    const isFirstChunk = tokenIndex === 0;
    const contentWithContext = isFirstChunk && heading
      ? `## ${heading}\n\n${chunkContent}`
      : chunkContent;

    const finalContent = contentWithContext + tagsText;

    chunks.push({
      index: chunkIndex,
      content: finalContent,
      heading,
      metadata: {
        tokenCount: countTokens(finalContent),
        wordCount: countWords(chunkContent),
        startPosition: startPosition + tokenIndex,
        endPosition: startPosition + tokenIndex + chunkTokenCount,
        type: isFirstChunk ? "header_section" : "continuation",
        tags,
        folder,
      },
    });

    // Move forward, but overlap with previous chunk
    tokenIndex += chunkTokenCount - options.overlapSize;
    chunkIndex++;

    // Ensure we make progress (avoid infinite loop)
    if (tokenIndex <= chunkTokenCount - options.overlapSize) {
      tokenIndex = chunkTokenCount;
    }
  }

  return chunks;
}

/**
 * Main function to chunk a note's content
 */
export function chunkNote(
  title: string,
  content: string,
  tags: string[] = [],
  folder?: string,
  options: Partial<ChunkOptions> = {}
): Chunk[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const chunks: Chunk[] = [];
  let chunkIndex = 0;

  // Prepare tags text for embedding
  const tagsText = opts.includeTags && tags.length > 0
    ? `\n\nTags: ${tags.join(", ")}`
    : "";

  // Parse content into sections
  const sections = parseMarkdownSections(content);

  for (const section of sections) {
    const sectionText = section.content.trim();
    const sectionTokens = countTokens(sectionText);

    if (sectionTokens === 0) {
      continue;
    }

    // If section is small enough, keep it as one chunk
    if (sectionTokens <= opts.maxChunkSize - countTokens(tagsText)) {
      // For first chunk, include title context
      let chunkContent = sectionText;
      if (chunkIndex === 0 && opts.includeTitle && title) {
        chunkContent = `# ${title}\n\n${section.heading ? `## ${section.heading}\n\n` : ""}${sectionText}`;
      } else if (section.heading) {
        chunkContent = `## ${section.heading}\n\n${sectionText}`;
      }

      const finalContent = chunkContent + tagsText;

      chunks.push({
        index: chunkIndex,
        content: finalContent,
        heading: section.heading,
        metadata: {
          tokenCount: countTokens(finalContent),
          wordCount: countWords(sectionText),
          startPosition: section.startPosition,
          endPosition: section.startPosition + sectionText.length,
          type: section.heading ? "header_section" : "paragraph",
          tags,
          folder,
        },
      });
      chunkIndex++;
      continue;
    }

    // Section is too large, split by paragraphs first
    const paragraphs = splitIntoParagraphs(sectionText);
    let paragraphBuffer = "";
    let bufferStartPos = section.startPosition;

    for (let i = 0; i < paragraphs.length; i++) {
      const paragraph = paragraphs[i];
      const paragraphTokens = countTokens(paragraph);
      const bufferTokens = countTokens(paragraphBuffer);
      const maxChunkTokens = opts.maxChunkSize - countTokens(tagsText);

      // If single paragraph is too large, split it
      if (paragraphTokens > maxChunkTokens) {
        // First, flush the buffer if not empty
        if (bufferTokens > 0) {
          const bufferChunks = createChunksFromText(
            paragraphBuffer,
            section.heading,
            bufferStartPos,
            opts,
            chunkIndex,
            tags,
            folder
          );
          chunks.push(...bufferChunks);
          chunkIndex += bufferChunks.length;
          paragraphBuffer = "";
        }

        // Split the large paragraph by sentences
        const sentences = splitIntoSentences(paragraph);
        let sentenceBuffer = "";

        for (const sentence of sentences) {
          const sentenceTokens = countTokens(sentence);
          const currentBufferTokens = countTokens(sentenceBuffer);

          if (currentBufferTokens + sentenceTokens > maxChunkTokens) {
            // Flush sentence buffer
            if (currentBufferTokens > 0) {
              const sentenceChunks = createChunksFromText(
                sentenceBuffer,
                section.heading,
                bufferStartPos,
                opts,
                chunkIndex,
                tags,
                folder
              );
              chunks.push(...sentenceChunks);
              chunkIndex += sentenceChunks.length;
            }
            sentenceBuffer = sentence;
          } else {
            sentenceBuffer += (sentenceBuffer ? " " : "") + sentence;
          }
        }

        // Flush remaining sentences
        if (countTokens(sentenceBuffer) > 0) {
          const sentenceChunks = createChunksFromText(
            sentenceBuffer,
            section.heading,
            bufferStartPos,
            opts,
            chunkIndex,
            tags,
            folder
          );
          chunks.push(...sentenceChunks);
          chunkIndex += sentenceChunks.length;
        }
      } else if (bufferTokens + paragraphTokens > maxChunkTokens) {
        // Buffer would overflow, flush it first
        if (bufferTokens >= opts.minChunkSize) {
          const bufferChunks = createChunksFromText(
            paragraphBuffer,
            section.heading,
            bufferStartPos,
            opts,
            chunkIndex,
            tags,
            folder
          );
          chunks.push(...bufferChunks);
          chunkIndex += bufferChunks.length;
          paragraphBuffer = paragraph;
          bufferStartPos = section.startPosition + content.indexOf(paragraph);
        } else {
          // Buffer too small, merge anyway
          paragraphBuffer += "\n\n" + paragraph;
        }
      } else {
        // Add to buffer
        paragraphBuffer += (paragraphBuffer ? "\n\n" : "") + paragraph;
      }
    }

    // Flush remaining buffer
    if (countTokens(paragraphBuffer) > 0) {
      const bufferChunks = createChunksFromText(
        paragraphBuffer,
        section.heading,
        bufferStartPos,
        opts,
        chunkIndex,
        tags,
        folder
      );
      chunks.push(...bufferChunks);
      chunkIndex += bufferChunks.length;
    }
  }

  // Handle edge case: no chunks created (empty note)
  if (chunks.length === 0 && (title || content.trim())) {
    const fallbackContent = title ? `# ${title}` : content.trim();
    const finalContent = fallbackContent + tagsText;

    chunks.push({
      index: 0,
      content: finalContent,
      heading: null,
      metadata: {
        tokenCount: countTokens(finalContent),
        wordCount: countWords(fallbackContent),
        startPosition: 0,
        endPosition: fallbackContent.length,
        type: "paragraph",
        tags,
        folder,
      },
    });
  }

  return chunks;
}

/**
 * Prepare text for embedding by cleaning markdown
 */
export function prepareForEmbedding(text: string): string {
  return text
    // Remove markdown headers (keep text)
    .replace(/^#{1,6}\s+/gm, "")
    // Remove bold/italic markers
    .replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1")
    .replace(/_{1,2}([^_]+)_{1,2}/g, "$1")
    // Remove inline code
    .replace(/`([^`]+)`/g, "$1")
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, "")
    // Remove links but keep text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Remove images
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    // Remove horizontal rules
    .replace(/^[-*_]{3,}$/gm, "")
    // Remove blockquotes marker
    .replace(/^>\s*/gm, "")
    // Normalize whitespace
    .replace(/\s+/g, " ")
    .trim();
}
