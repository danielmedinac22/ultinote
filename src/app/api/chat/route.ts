import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateEmbedding, openai } from "@/lib/openai";
import { buildSystemPrompt, FOLDER_DESCRIPTIONS } from "@/lib/prompts/system-prompt";
import type { ChatContext, ChatAction, SearchNotesParams, CreateNoteParams } from "@/types/chat";
import type { ChatCompletionTool, ChatCompletionMessageParam } from "openai/resources/chat/completions";

// Configuration for content limits
const CONFIG = {
  // Maximum characters per note in RAG context (increased for comprehensive context)
  MAX_NOTE_CONTENT_LENGTH: 8000,
  // Maximum characters per chunk in search results
  MAX_SEARCH_RESULT_LENGTH: 4000,
  // Number of top chunks to include per note
  CHUNKS_PER_NOTE: 3,
  // Number of notes to include in automatic RAG context
  RAG_CONTEXT_LIMIT: 8,
  // Similarity threshold for including notes
  SIMILARITY_THRESHOLD: 0.25,
};

// Folder enum for tools
const FOLDER_ENUM = ["inbox", "notes", "meetings", "decisions", "thinking", "sources", "outputs", "prompts", "projects"] as const;

// OpenAI Tools Definition - Enhanced with detailed descriptions
const tools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_notes",
      description: `Search through the user's knowledge base using semantic search. Use PROACTIVELY when:
- User asks about their notes, past work, or previous decisions
- You need context to answer a question thoroughly
- User mentions a topic they might have documented
- Creating a document that should reference existing knowledge
- User asks "what do I have about...", "find my notes on...", "do I have..."

The search uses AI embeddings for semantic matching, so use natural language queries.
You can search multiple times with different queries to gather comprehensive context.`,
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Natural language search query. Be specific and descriptive for better results.",
          },
          folder: {
            type: "string",
            enum: FOLDER_ENUM,
            description: `Optional folder filter. Folders: ${Object.entries(FOLDER_DESCRIPTIONS).map(([k, v]) => `${k} (${v})`).join(', ')}`,
          },
          limit: {
            type: "number",
            description: "Maximum results to return (default: 5, max: 10). Use higher limits for comprehensive research.",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_note",
      description: `Create a new note in the user's knowledge base. Use when:
- User explicitly asks to create, save, document, or write something
- You've synthesized valuable information worth preserving
- A conversation produces an artifact (PRD, analysis, report, etc.)

IMPORTANT: Generate COMPLETE, professional content. Never truncate or summarize to save space.
The note should be as long as it needs to be - PRDs can be 1000+ words, reports even longer.
Use proper Markdown formatting, tables, checklists, and structure.`,
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Descriptive, professional title for the note",
          },
          content: {
            type: "string",
            description: "Complete Markdown content. Be thorough - include all sections, details, tables, and action items appropriate for the document type. Never artificially shorten content.",
          },
          folder: {
            type: "string",
            enum: FOLDER_ENUM,
            description: `Choose the most appropriate folder:
- inbox: temporary/unprocessed
- notes: permanent knowledge
- meetings: meeting notes with attendees, decisions, action items
- decisions: ADRs, important choices with rationale
- thinking: brainstorming, problem exploration
- sources: references, external content
- outputs: final deliverables (PRDs, reports, etc.)
- prompts: reusable AI prompts
- projects: project-specific notes`,
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Relevant tags for discoverability (e.g., ['product', 'q1-2025', 'feature-x'])",
          },
        },
        required: ["title", "content", "folder"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_note",
      description: `Update an existing note by appending new content or replacing it entirely. Use when:
- User wants to add information to an existing note
- A note should be updated with new findings or decisions
- User says "add this to...", "update the note about...", "append to..."`,
      parameters: {
        type: "object",
        properties: {
          noteId: {
            type: "string",
            description: "The UUID of the note to update (from search results or current note context)",
          },
          content: {
            type: "string",
            description: "The content to add or use as replacement. For append mode, this is added to the end. For replace mode, this becomes the entire content.",
          },
          mode: {
            type: "string",
            enum: ["append", "replace"],
            description: "append: add content to end of note. replace: overwrite entire note content.",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Optional: additional tags to add to the note",
          },
        },
        required: ["noteId", "content", "mode"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "move_note",
      description: `Move a note to a different folder for better organization. Use when:
- User wants to reorganize their notes
- A note has been processed and should move from inbox to a permanent folder
- User says "move this to...", "file this under...", "reorganize..."`,
      parameters: {
        type: "object",
        properties: {
          noteId: {
            type: "string",
            description: "The UUID of the note to move",
          },
          targetFolder: {
            type: "string",
            enum: FOLDER_ENUM,
            description: "The destination folder",
          },
        },
        required: ["noteId", "targetFolder"],
      },
    },
  },
];

// Generate a descriptive message for pending actions (fallback when AI doesn't generate text)
function generateActionMessage(actions: ChatAction[]): string {
  const actionDescriptions = actions.map(action => {
    switch (action.type) {
      case "create_note":
        return `crear la nota "${(action.params as CreateNoteParams).title}"`;
      case "update_note":
        return "actualizar la nota";
      case "move_note":
        return "mover la nota";
      default:
        return "realizar la acción";
    }
  });

  if (actionDescriptions.length === 1) {
    return `He preparado la acción para ${actionDescriptions[0]}. Por favor confirma para continuar.`;
  }
  return `He preparado ${actionDescriptions.length} acciones. Por favor confirma para continuar.`;
}

// Execute search_notes tool using chunks for more precise results
async function executeSearchNotes(params: SearchNotesParams): Promise<ChatContext[]> {
  const supabase = await createClient();
  const queryEmbedding = await generateEmbedding(params.query);
  const limit = Math.min(params.limit || 5, 10);

  // First try chunk-based search
  const { data: chunkResults, error: chunkError } = await supabase.rpc("match_note_chunks", {
    query_embedding: queryEmbedding,
    match_threshold: CONFIG.SIMILARITY_THRESHOLD,
    match_count: limit * CONFIG.CHUNKS_PER_NOTE, // Get more chunks to group by note
  });

  if (chunkError) {
    console.error("Error searching chunks, falling back to notes:", chunkError);
    // Fallback to old method if chunks table doesn't exist
    const { data: results, error } = await supabase.rpc("match_notes", {
      query_embedding: queryEmbedding,
      match_threshold: 0.3,
      match_count: params.limit || 5,
    });

    if (error) {
      console.error("Error searching notes:", error);
      return [];
    }

    let filteredResults = results || [];
    if (params.folder) {
      filteredResults = filteredResults.filter(
        (note: { folder: string }) => note.folder === params.folder
      );
    }

    return filteredResults.map((note: {
      id: string;
      title: string;
      content: string;
      folder: string;
      similarity: number;
    }) => ({
      noteId: note.id,
      title: note.title,
      content: note.content,
      folder: note.folder,
      similarity: note.similarity,
    }));
  }

  // Group chunks by note and take best matching chunks
  const noteMap = new Map<string, {
    noteId: string;
    title: string;
    folder: string;
    chunks: Array<{ content: string; similarity: number; heading: string | null }>;
    bestSimilarity: number;
  }>();

  for (const chunk of (chunkResults || [])) {
    // Filter by folder if specified
    if (params.folder && chunk.folder !== params.folder) {
      continue;
    }

    const existing = noteMap.get(chunk.note_id);
    if (existing) {
      existing.chunks.push({
        content: chunk.chunk_content,
        similarity: chunk.similarity,
        heading: chunk.chunk_heading,
      });
      existing.bestSimilarity = Math.max(existing.bestSimilarity, chunk.similarity);
    } else {
      noteMap.set(chunk.note_id, {
        noteId: chunk.note_id,
        title: chunk.note_title,
        folder: chunk.folder,
        chunks: [{
          content: chunk.chunk_content,
          similarity: chunk.similarity,
          heading: chunk.chunk_heading,
        }],
        bestSimilarity: chunk.similarity,
      });
    }
  }

  // Sort by best similarity and take top results
  const sortedNotes = Array.from(noteMap.values())
    .sort((a, b) => b.bestSimilarity - a.bestSimilarity)
    .slice(0, limit);

  // Return with combined chunk content (more chunks for comprehensive context)
  return sortedNotes.map((note) => ({
    noteId: note.noteId,
    title: note.title,
    // Combine best chunks for context (increased limit)
    content: note.chunks
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, CONFIG.CHUNKS_PER_NOTE)
      .map((c) => c.content)
      .join("\n\n---\n\n")
      .slice(0, CONFIG.MAX_SEARCH_RESULT_LENGTH),
    folder: note.folder,
    similarity: note.bestSimilarity,
  }));
}

// POST: Send message and stream response
export async function POST(request: NextRequest) {
  try {
    const { message, history = [], currentNoteId } = await request.json();

    if (!message) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabase = await createClient();

    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(message);

    // Search for relevant note chunks (automatic RAG context)
    let context: ChatContext[] = [];

    // First try chunk-based search with improved limits
    const { data: chunkResults, error: chunkError } = await supabase.rpc(
      "match_note_chunks",
      {
        query_embedding: queryEmbedding,
        match_threshold: CONFIG.SIMILARITY_THRESHOLD,
        match_count: CONFIG.RAG_CONTEXT_LIMIT * CONFIG.CHUNKS_PER_NOTE,
      }
    );

    if (chunkError) {
      console.error("Chunk search failed, falling back to notes:", chunkError);
      // Fallback to old method
      const { data: relevantNotes, error: searchError } = await supabase.rpc(
        "match_notes",
        {
          query_embedding: queryEmbedding,
          match_threshold: CONFIG.SIMILARITY_THRESHOLD,
          match_count: CONFIG.RAG_CONTEXT_LIMIT,
        }
      );

      if (searchError) {
        console.error("Error searching notes:", searchError);
      }

      context = (relevantNotes || []).map((note: {
        id: string;
        title: string;
        content: string;
        folder: string;
        similarity: number;
      }) => ({
        noteId: note.id,
        title: note.title,
        content: note.content.slice(0, CONFIG.MAX_NOTE_CONTENT_LENGTH),
        folder: note.folder,
        similarity: note.similarity,
      }));
    } else {
      // Group chunks by note for better context
      const noteMap = new Map<string, {
        noteId: string;
        title: string;
        folder: string;
        chunks: string[];
        bestSimilarity: number;
      }>();

      for (const chunk of (chunkResults || [])) {
        const existing = noteMap.get(chunk.note_id);
        if (existing) {
          existing.chunks.push(chunk.chunk_content);
          existing.bestSimilarity = Math.max(existing.bestSimilarity, chunk.similarity);
        } else {
          noteMap.set(chunk.note_id, {
            noteId: chunk.note_id,
            title: chunk.note_title,
            folder: chunk.folder,
            chunks: [chunk.chunk_content],
            bestSimilarity: chunk.similarity,
          });
        }
      }

      // Convert to context array with improved limits
      context = Array.from(noteMap.values())
        .sort((a, b) => b.bestSimilarity - a.bestSimilarity)
        .slice(0, CONFIG.RAG_CONTEXT_LIMIT)
        .map((note) => ({
          noteId: note.noteId,
          title: note.title,
          // Combine more chunks for comprehensive context
          content: note.chunks
            .slice(0, CONFIG.CHUNKS_PER_NOTE)
            .join("\n\n---\n\n")
            .slice(0, CONFIG.MAX_NOTE_CONTENT_LENGTH),
          folder: note.folder,
          similarity: note.bestSimilarity,
        }));
    }

    // Fetch user's system context (Mi Contexto)
    let userContext: string | null = null;
    const { data: contextNote } = await supabase
      .from("notes")
      .select("content")
      .eq("folder", "_system")
      .eq("title", "Mi Contexto")
      .single();

    if (contextNote?.content) {
      userContext = contextNote.content;
    }

    // Build system prompt using the professional prompt builder
    const systemPrompt = buildSystemPrompt({
      userContext,
      currentNoteId,
      ragContext: context,
    });

    // Build messages array with history
    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history.map((msg: { role: string; content: string }) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
      { role: "user", content: message },
    ];

    // Save user message to database
    const { data: userMessage } = await supabase
      .from("chat_messages")
      .insert({
        role: "user",
        content: message,
        context_note_ids: context.map((c) => c.noteId),
      })
      .select()
      .single();

    // First, make a non-streaming call to check for tool calls
    const initialResponse = await openai.chat.completions.create({
      model: "gpt-5",
      messages,
      tools,
      tool_choice: "auto",
    });

    const responseMessage = initialResponse.choices[0]?.message;
    const toolCalls = responseMessage?.tool_calls;
    const pendingActions: ChatAction[] = [];
    let searchResults: ChatContext[] = [];

    // Process tool calls
    if (toolCalls && toolCalls.length > 0) {
      for (const toolCall of toolCalls) {
        // Type guard for function tool calls
        if (!('function' in toolCall)) continue;

        const functionName = toolCall.function.name;
        const args = JSON.parse(toolCall.function.arguments);

        if (functionName === "search_notes") {
          // Execute search immediately
          searchResults = await executeSearchNotes(args as SearchNotesParams);

          // Add search results to messages for follow-up
          messages.push({
            role: "assistant",
            content: null,
            tool_calls: [toolCall],
          } as ChatCompletionMessageParam);

          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify({
              success: true,
              notes: searchResults.map(n => ({
                id: n.noteId,
                title: n.title,
                folder: n.folder,
                content: n.content.slice(0, CONFIG.MAX_SEARCH_RESULT_LENGTH),
                similarity: n.similarity,
              })),
            }),
          } as ChatCompletionMessageParam);
        } else {
          // For create/update/move, create pending action
          const action: ChatAction = {
            id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            type: functionName as ChatAction["type"],
            status: "pending",
            params: args,
          };
          pendingActions.push(action);
        }
      }
    }

    // If we had search results, make another call to get the response
    let currentMessages = [...messages];
    if (searchResults.length > 0) {
      // Get follow-up response with search results - include tools for potential actions
      let followUpResponse = await openai.chat.completions.create({
        model: "gpt-5",
        messages: currentMessages,
        tools,
        tool_choice: "auto",
      });

      // Check if the follow-up response has tool calls
      let followUpMessage = followUpResponse.choices[0]?.message;
      let followUpToolCalls = followUpMessage?.tool_calls;

      // Process any tool calls from the follow-up (might need multiple rounds)
      while (followUpToolCalls && followUpToolCalls.length > 0) {
        // Add assistant message with tool calls
        currentMessages.push({
          role: "assistant",
          content: followUpMessage?.content || null,
          tool_calls: followUpToolCalls,
        } as ChatCompletionMessageParam);

        for (const toolCall of followUpToolCalls) {
          if (!('function' in toolCall)) continue;

          const functionName = toolCall.function.name;
          const args = JSON.parse(toolCall.function.arguments);

          if (functionName === "search_notes") {
            // Execute additional search
            const additionalResults = await executeSearchNotes(args as SearchNotesParams);
            searchResults.push(...additionalResults);

            currentMessages.push({
              role: "tool",
              tool_call_id: toolCall.id,
              content: JSON.stringify({
                success: true,
                notes: additionalResults.map(n => ({
                  id: n.noteId,
                  title: n.title,
                  folder: n.folder,
                  content: n.content.slice(0, CONFIG.MAX_SEARCH_RESULT_LENGTH),
                  similarity: n.similarity,
                })),
              }),
            } as ChatCompletionMessageParam);
          } else {
            // Create pending action for create/update/move
            const action: ChatAction = {
              id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
              type: functionName as ChatAction["type"],
              status: "pending",
              params: args,
            };
            pendingActions.push(action);

            // Add tool response indicating pending
            currentMessages.push({
              role: "tool",
              tool_call_id: toolCall.id,
              content: JSON.stringify({
                success: true,
                message: `Action ${functionName} queued for user confirmation`,
                actionId: action.id,
              }),
            } as ChatCompletionMessageParam);
          }
        }

        // If we have pending actions (create/update/move), break and get final response
        if (pendingActions.length > 0) {
          break;
        }

        // Make another call to continue the conversation
        followUpResponse = await openai.chat.completions.create({
          model: "gpt-5",
          messages: currentMessages,
          tools,
          tool_choice: "auto",
        });

        followUpMessage = followUpResponse.choices[0]?.message;
        followUpToolCalls = followUpMessage?.tool_calls;
      }

      // Get final text response - if there's no content yet, handle appropriately
      let textContent = followUpMessage?.content || "";

      if (!textContent) {
        if (pendingActions.length > 0) {
          // Has pending actions but no text - generate descriptive message
          textContent = generateActionMessage(pendingActions);
        } else {
          // No content and no pending actions - force a text response
          const finalResponse = await openai.chat.completions.create({
            model: "gpt-5",
            messages: currentMessages,
          });
          textContent = finalResponse.choices[0]?.message?.content || "";
        }
      }

      const encoder = new TextEncoder();

      const readableStream = new ReadableStream({
        async start(controller) {
          // Send context info with actions
          const contextInfo = JSON.stringify({
            type: "context",
            data: [...context, ...searchResults],
            userMessageId: userMessage?.id,
            actions: pendingActions,
          });
          controller.enqueue(encoder.encode(`data: ${contextInfo}\n\n`));

          // Send the text content
          if (textContent) {
            const data = JSON.stringify({ type: "content", data: textContent });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }

          // Save assistant message
          const { data: assistantMessage } = await supabase
            .from("chat_messages")
            .insert({
              role: "assistant",
              content: textContent,
              context_note_ids: [...context, ...searchResults].map((c) => c.noteId),
            })
            .select()
            .single();

          // Send completion with pending actions
          const doneData = JSON.stringify({
            type: "done",
            assistantMessageId: assistantMessage?.id,
            actions: pendingActions,
          });
          controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));
          controller.close();
        },
      });

      return new Response(readableStream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // If there are pending actions but no search, stream the initial content with actions
    if (pendingActions.length > 0) {
      const encoder = new TextEncoder();
      const textContent = responseMessage?.content || generateActionMessage(pendingActions);

      const readableStream = new ReadableStream({
        async start(controller) {
          // Send context and actions
          const contextInfo = JSON.stringify({
            type: "context",
            data: context,
            userMessageId: userMessage?.id,
            actions: pendingActions,
          });
          controller.enqueue(encoder.encode(`data: ${contextInfo}\n\n`));

          // Send the text content
          const data = JSON.stringify({ type: "content", data: textContent });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));

          // Save assistant message
          const { data: assistantMessage } = await supabase
            .from("chat_messages")
            .insert({
              role: "assistant",
              content: textContent,
              context_note_ids: context.map((c) => c.noteId),
            })
            .select()
            .single();

          // Send completion with actions
          const doneData = JSON.stringify({
            type: "done",
            assistantMessageId: assistantMessage?.id,
            actions: pendingActions,
          });
          controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));
          controller.close();
        },
      });

      return new Response(readableStream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // No tool calls, just stream the regular response
    const stream = await openai.chat.completions.create({
      model: "gpt-5",
      messages,
      stream: true,
    });

    const encoder = new TextEncoder();
    let fullResponse = "";

    const readableStream = new ReadableStream({
      async start(controller) {
        // Send context info
        const contextInfo = JSON.stringify({
          type: "context",
          data: context,
          userMessageId: userMessage?.id,
        });
        controller.enqueue(encoder.encode(`data: ${contextInfo}\n\n`));

        // Stream the response
        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content;
          if (content) {
            fullResponse += content;
            const data = JSON.stringify({ type: "content", data: content });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
        }

        // Save assistant message
        const { data: assistantMessage } = await supabase
          .from("chat_messages")
          .insert({
            role: "assistant",
            content: fullResponse,
            context_note_ids: context.map((c) => c.noteId),
          })
          .select()
          .single();

        // Send completion
        const doneData = JSON.stringify({
          type: "done",
          assistantMessageId: assistantMessage?.id,
        });
        controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));
        controller.close();
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Error in chat:", error);
    return new Response(JSON.stringify({ error: "Failed to process chat" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// GET: Fetch chat history
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: messages, error } = await supabase
      .from("chat_messages")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(100);

    if (error) {
      console.error("Error fetching messages:", error);
      return new Response(JSON.stringify({ error: "Failed to fetch messages" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(messages), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching chat history:", error);
    return new Response(JSON.stringify({ error: "Failed to fetch chat" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// DELETE: Clear chat history
export async function DELETE() {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000"); // Delete all

    if (error) {
      console.error("Error clearing chat:", error);
      return new Response(JSON.stringify({ error: "Failed to clear chat" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error clearing chat:", error);
    return new Response(JSON.stringify({ error: "Failed to clear chat" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
