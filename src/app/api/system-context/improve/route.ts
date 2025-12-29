import { NextRequest, NextResponse } from "next/server";
import { openai } from "@/lib/openai";

const IMPROVEMENT_PROMPT = `Eres un experto en diseño de sistemas de Second Brain y prompt engineering.

Tu tarea es TRANSFORMAR el contexto del usuario en un system prompt completo y efectivo para un asistente de notas personales.

## Reglas:
1. Mantén TODA la información que el usuario proporcionó
2. Expande secciones incompletas con placeholders útiles [entre corchetes]
3. Reorganiza en la estructura de 6 secciones
4. Usa primera persona, tono directo y claro
5. Mantén el idioma original del usuario
6. NO agregues explicaciones, SOLO devuelve el contexto mejorado

## Estructura Objetivo:

### 🧠 Quién Soy
Rol profesional, área de trabajo, nivel de experiencia, prioridades actuales.

### 📁 Estructura del Vault
Propósito de cada carpeta: inbox (captura rápida), notes (permanentes), projects (activos), meetings (reuniones), decisions (decisiones documentadas), prompts (reutilizables).

### 🔄 Flujo de Procesamiento
Cómo la información fluye: captura → procesamiento → destino final.

### 📏 Convenciones
Nomenclatura de notas, sistema de tags, plantillas o formatos preferidos.

### 💡 Principios del Sistema
Reglas personales de organización y filosofía del sistema.

### 🤝 Cómo Ayudarme
Estilo de respuesta, idioma, nivel de detalle, acciones automáticas deseadas, lo que NO debe hacer.`;

export async function POST(request: NextRequest) {
  try {
    const { currentContext } = await request.json();

    if (typeof currentContext !== "string") {
      return NextResponse.json(
        { error: "Current context is required" },
        { status: 400 }
      );
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: IMPROVEMENT_PROMPT,
        },
        {
          role: "user",
          content: currentContext.trim()
            ? `Mejora este contexto personal:\n\n${currentContext}`
            : `Crea un contexto personal de ejemplo para un usuario profesional que usa una app de notas. Usa placeholders como [tu rol], [tus intereses], etc. donde corresponda.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const improvedContext = response.choices[0]?.message?.content;

    if (!improvedContext) {
      return NextResponse.json(
        { error: "Failed to generate improved context" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      improvedContext,
      model: "gpt-4o",
    });
  } catch (error) {
    console.error("Error generating improvements:", error);
    return NextResponse.json(
      { error: "Failed to generate improvements" },
      { status: 500 }
    );
  }
}
