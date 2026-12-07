import { tool } from "ai";
import { z } from "zod";
import { VirtualFileSystem } from "@/lib/file-system";

const TextEditorParameters = z.object({
  command: z
    .enum(["view", "create", "str_replace", "insert", "undo_edit"])
    .describe("The text editor command to run"),
  path: z.string().describe("The path to the file"),
  file_text: z
    .string()
    .optional()
    .describe("Required for create: the full content of the file"),
  insert_line: z
    .number()
    .optional()
    .describe("Required for insert: the line number to insert after"),
  new_str: z
    .string()
    .optional()
    .describe("Required for str_replace and insert: the new string"),
  old_str: z
    .string()
    .optional()
    .describe("Required for str_replace: the string to replace"),
  view_range: z
    .array(z.number())
    .optional()
    .describe("Optional for view: the line range to view, e.g. [1, 10]"),
});

export const buildStrReplaceTool = (fileSystem: VirtualFileSystem) => {
  return tool({
    description:
      "View, create, and edit files in the virtual file system using text-editor-style commands.",
    parameters: TextEditorParameters,
    execute: ({
      command,
      path,
      file_text,
      insert_line,
      new_str,
      old_str,
      view_range,
    }: z.infer<typeof TextEditorParameters>) => {
      switch (command) {
        case "view":
          return fileSystem.viewFile(
            path,
            view_range as [number, number] | undefined
          );

        case "create":
          return fileSystem.createFileWithParents(path, file_text || "");

        case "str_replace":
          return fileSystem.replaceInFile(path, old_str || "", new_str || "");

        case "insert":
          return fileSystem.insertInFile(path, insert_line || 0, new_str || "");

        case "undo_edit":
          return `Error: undo_edit command is not supported in this version. Use str_replace to revert changes.`;
      }
    },
  });
};
