import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractTitle } from "@/lib/markdown";
import type { FolderType } from "@/lib/constants";

// POST /api/upload - Upload markdown files
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const folder = (formData.get("folder") as FolderType) || "inbox";

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const results = [];

    for (const file of files) {
      // Validate file type
      if (!file.name.endsWith(".md") && !file.name.endsWith(".markdown")) {
        results.push({
          filename: file.name,
          success: false,
          error: "Only markdown files are supported",
        });
        continue;
      }

      const content = await file.text();
      const title = extractTitle(content) || file.name.replace(/\.md$/, "");

      // Extract tags from frontmatter if present
      let tags: string[] = [];
      const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
      if (frontmatterMatch) {
        const frontmatter = frontmatterMatch[1];
        const tagsMatch = frontmatter.match(/tags:\s*\[(.*?)\]/);
        if (tagsMatch) {
          tags = tagsMatch[1]
            .split(",")
            .map((t) => t.trim().replace(/['"]/g, ""))
            .filter(Boolean);
        }
      }

      const { data, error } = await supabase
        .from("notes")
        .insert({
          title,
          content,
          folder,
          tags,
        })
        .select()
        .single();

      if (error) {
        results.push({
          filename: file.name,
          success: false,
          error: error.message,
        });
      } else {
        results.push({
          filename: file.name,
          success: true,
          noteId: data.id,
        });
      }
    }

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.filter((r) => !r.success).length;

    return NextResponse.json({
      message: `Uploaded ${successCount} file(s), ${failCount} failed`,
      results,
    });
  } catch (error) {
    console.error("Error in POST /api/upload:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
