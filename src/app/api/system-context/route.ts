import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Default template for new users
const DEFAULT_CONTEXT_TEMPLATE = `# Mi Segundo Cerebro

## 🧠 Quién Soy
- **Rol**: [Tu rol profesional - ej: Desarrollador, Diseñador, Emprendedor]
- **Área**: [Tu industria o campo - ej: Tecnología, Marketing, Educación]
- **Prioridades actuales**: [En qué estás enfocado ahora]

## 📁 Estructura de Mi Vault
- **Inbox**: Captura rápida, ideas sin procesar
- **Notes**: Notas permanentes y procesadas
- **Projects**: Notas vinculadas a proyectos activos
- **Meetings**: Resúmenes y action items de reuniones
- **Decisions**: Decisiones importantes documentadas
- **Prompts**: Prompts útiles para reutilizar

## 🔄 Flujo de Procesamiento
[¿Cómo mueves información entre carpetas? ej: Inbox → revisar → mover a Notes/Projects]

## 📏 Convenciones
- **Nomenclatura**: [Cómo nombras tus notas]
- **Tags**: [Tags frecuentes que usas]
- **Formato**: [Plantillas o estructuras preferidas]

## 💡 Principios
[Reglas personales - ej: "Una nota = una idea", "Revisar inbox diariamente"]

## 🤝 Cómo Quiero que Me Ayudes
- **Estilo**: [Conciso/Detallado, Formal/Casual]
- **Idioma**: [Español/Inglés/Ambos]
- **Acciones automáticas**: [Qué quieres que haga sin preguntar]
`;

// GET: Fetch the system context
export async function GET() {
  try {
    const supabase = await createClient();

    // We store system context in a settings-like table
    // First, check if we have a dedicated table or use notes with special folder
    const { data: contextNote, error } = await supabase
      .from("notes")
      .select("id, content, updated_at")
      .eq("folder", "_system")
      .eq("title", "Mi Contexto")
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 = no rows found, which is fine
      console.error("Error fetching system context:", error);
      return NextResponse.json(
        { error: "Failed to fetch context" },
        { status: 500 }
      );
    }

    if (!contextNote) {
      // Return empty with template
      return NextResponse.json({
        content: "",
        template: DEFAULT_CONTEXT_TEMPLATE,
        exists: false,
      });
    }

    return NextResponse.json({
      id: contextNote.id,
      content: contextNote.content,
      updatedAt: contextNote.updated_at,
      exists: true,
    });
  } catch (error) {
    console.error("Error in GET /api/system-context:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT: Update or create the system context
export async function PUT(request: NextRequest) {
  try {
    const { content } = await request.json();

    if (typeof content !== "string") {
      return NextResponse.json(
        { error: "Content is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Check if context note exists
    const { data: existing } = await supabase
      .from("notes")
      .select("id")
      .eq("folder", "_system")
      .eq("title", "Mi Contexto")
      .single();

    if (existing) {
      // Update existing
      const { data, error } = await supabase
        .from("notes")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("id, content, updated_at")
        .single();

      if (error) {
        console.error("Error updating system context:", error);
        return NextResponse.json(
          { error: "Failed to update context" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        id: data.id,
        content: data.content,
        updatedAt: data.updated_at,
        updated: true,
      });
    } else {
      // Create new
      const { data, error } = await supabase
        .from("notes")
        .insert({
          title: "Mi Contexto",
          content,
          folder: "_system",
          tags: ["system", "context"],
        })
        .select("id, content, updated_at")
        .single();

      if (error) {
        console.error("Error creating system context:", error);
        return NextResponse.json(
          { error: "Failed to create context" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        id: data.id,
        content: data.content,
        updatedAt: data.updated_at,
        created: true,
      });
    }
  } catch (error) {
    console.error("Error in PUT /api/system-context:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
