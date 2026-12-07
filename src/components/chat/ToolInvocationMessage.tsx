"use client";

import { Loader2 } from "lucide-react";

interface ToolInvocation {
  toolName: string;
  args?: Record<string, any>;
  state: string;
  result?: any;
}

function getFileName(path?: string): string {
  if (!path) return "";
  const parts = path.split("/");
  return parts[parts.length - 1] || path;
}

export function getToolInvocationMessage(toolInvocation: {
  toolName: string;
  args?: Record<string, any>;
}): string {
  const { toolName, args } = toolInvocation;

  if (toolName === "str_replace_editor") {
    const fileName = getFileName(args?.path);
    switch (args?.command) {
      case "create":
        return `Creating ${fileName}`;
      case "str_replace":
      case "insert":
        return `Editing ${fileName}`;
      case "view":
        return `Viewing ${fileName}`;
      case "undo_edit":
        return `Reverting changes to ${fileName}`;
      default:
        return `Editing ${fileName}`;
    }
  }

  if (toolName === "file_manager") {
    const fileName = getFileName(args?.path);
    switch (args?.command) {
      case "rename": {
        const newFileName = getFileName(args?.new_path);
        return `Renaming ${fileName} to ${newFileName}`;
      }
      case "delete":
        return `Deleting ${fileName}`;
      default:
        return toolName;
    }
  }

  return toolName;
}

export function ToolInvocationMessage({
  toolInvocation,
}: {
  toolInvocation: ToolInvocation;
}) {
  const message = getToolInvocationMessage(toolInvocation);
  const isComplete = toolInvocation.state === "result" && !!toolInvocation.result;

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isComplete ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{message}</span>
    </div>
  );
}
