import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import {
  ToolInvocationMessage,
  getToolInvocationMessage,
} from "../ToolInvocationMessage";

afterEach(() => {
  cleanup();
});

test("getToolInvocationMessage describes creating a file", () => {
  const message = getToolInvocationMessage({
    toolName: "str_replace_editor",
    args: { command: "create", path: "/components/Card.jsx" },
  });

  expect(message).toBe("Creating Card.jsx");
});

test("getToolInvocationMessage describes editing a file via str_replace", () => {
  const message = getToolInvocationMessage({
    toolName: "str_replace_editor",
    args: { command: "str_replace", path: "/App.jsx" },
  });

  expect(message).toBe("Editing App.jsx");
});

test("getToolInvocationMessage describes editing a file via insert", () => {
  const message = getToolInvocationMessage({
    toolName: "str_replace_editor",
    args: { command: "insert", path: "/App.jsx" },
  });

  expect(message).toBe("Editing App.jsx");
});

test("getToolInvocationMessage describes viewing a file", () => {
  const message = getToolInvocationMessage({
    toolName: "str_replace_editor",
    args: { command: "view", path: "/App.jsx" },
  });

  expect(message).toBe("Viewing App.jsx");
});

test("getToolInvocationMessage describes renaming a file", () => {
  const message = getToolInvocationMessage({
    toolName: "file_manager",
    args: {
      command: "rename",
      path: "/components/Old.jsx",
      new_path: "/components/New.jsx",
    },
  });

  expect(message).toBe("Renaming Old.jsx to New.jsx");
});

test("getToolInvocationMessage describes deleting a file", () => {
  const message = getToolInvocationMessage({
    toolName: "file_manager",
    args: { command: "delete", path: "/components/Old.jsx" },
  });

  expect(message).toBe("Deleting Old.jsx");
});

test("getToolInvocationMessage falls back to the tool name for unknown tools", () => {
  const message = getToolInvocationMessage({
    toolName: "some_other_tool",
    args: {},
  });

  expect(message).toBe("some_other_tool");
});

test("ToolInvocationMessage shows a friendly message while in progress", () => {
  render(
    <ToolInvocationMessage
      toolInvocation={{
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "call",
      }}
    />
  );

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
});

test("ToolInvocationMessage shows a completed indicator once the result is in", () => {
  const { container } = render(
    <ToolInvocationMessage
      toolInvocation={{
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "result",
        result: "File created: /App.jsx",
      }}
    />
  );

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).not.toBeNull();
  expect(container.querySelector(".animate-spin")).toBeNull();
});

test("ToolInvocationMessage shows a loading spinner before the result arrives", () => {
  const { container } = render(
    <ToolInvocationMessage
      toolInvocation={{
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "call",
      }}
    />
  );

  expect(container.querySelector(".animate-spin")).not.toBeNull();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});
