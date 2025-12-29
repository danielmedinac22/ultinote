"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, useDeferredValue } from "react";
import type { SearchResult, NotesFilter } from "@/types";

async function searchNotes(filter: NotesFilter): Promise<SearchResult[]> {
  const response = await fetch("/api/notes/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(filter),
  });

  if (!response.ok) throw new Error("Search failed");
  return response.json();
}

export function useSearch() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Omit<NotesFilter, "query">>({});

  // Defer the query to avoid too many requests while typing
  const deferredQuery = useDeferredValue(query);

  const { data, isLoading, error } = useQuery({
    queryKey: ["search", deferredQuery, filter],
    queryFn: () => searchNotes({ query: deferredQuery, ...filter }),
    enabled: deferredQuery.length > 0 || Object.keys(filter).length > 0,
    staleTime: 30 * 1000, // 30 seconds
  });

  return {
    query,
    setQuery,
    filter,
    setFilter,
    results: data ?? [],
    isLoading,
    error,
  };
}
