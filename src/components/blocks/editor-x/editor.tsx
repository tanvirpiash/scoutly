"use client";

import { editorTheme } from "@/components/editor/themes/editor-theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import { InitialConfigType, LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { $getRoot } from "lexical";
import { useEffect, useRef } from "react";
import { nodes } from "./nodes";
import { Plugins } from "./plugins";

const editorConfig: InitialConfigType = {
  namespace: "Editor",
  theme: editorTheme,
  nodes,
  onError: (error: Error) => {
    console.error(error);
  },
};

export function Editor({ defaultHtml, onChange }: { defaultHtml?: string; onChange?: (html: string) => void }) {
  return (
    <div dir="ltr" className="bg-background overflow-hidden rounded-lg border shadow">
      <LexicalComposer initialConfig={editorConfig}>
        <TooltipProvider>
          <Plugins />

          {/* 🔄 Convert editor content to HTML on every change */}
          <OnChangePlugin
            ignoreSelectionChange={true}
            onChange={(editorState, editor) => {
              editorState.read(() => {
                const html = $generateHtmlFromNodes(editor, null);
                onChange?.(html);
              });
            }}
          />

          {/* 🧩 Load initial HTML content into editor */}
          {defaultHtml && <LoadDefaultHtmlPlugin defaultHtml={defaultHtml} />}
        </TooltipProvider>
      </LexicalComposer>
    </div>
  );
}

/**
 * Plugin that loads a default HTML string into the Lexical editor when it mounts.
 * Only runs once to prevent re-rendering issues with form fields.
 */
function LoadDefaultHtmlPlugin({ defaultHtml }: { defaultHtml: string }) {
  const [editor] = useLexicalComposerContext();
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    // Only load once, even if defaultHtml changes
    if (!defaultHtml || hasLoadedRef.current) return;

    hasLoadedRef.current = true;

    editor.update(() => {
      const parser = new DOMParser();
      const dom = parser.parseFromString(defaultHtml, "text/html");
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();

      // ✅ Clear existing content (replaces deprecated $clearEditor)
      root.clear();

      // ✅ Insert nodes generated from the HTML
      root.append(...nodes);
    });
  }, [defaultHtml, editor]);

  return null;
}
