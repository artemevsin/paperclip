// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { ConversationTaskHandoff, DecisionHistoryItem } from "@paperclipai/shared";
import { CoordinatorChatDecisionReceipt } from "./CoordinatorChatDecisionReceipts";
import { CoordinatorChatTaskHandoff } from "./CoordinatorChatTaskHandoffs";

const renderLink = vi.hoisted(() => vi.fn());
vi.mock("@/lib/router", () => ({
  Link: ({ children }: { children: ReactNode }) => {
    renderLink();
    if (renderLink.mock.calls.length > 200) throw new Error("Repeated history render");
    return <a>{children}</a>;
  },
}));

it("only renders changed task links when live updates reach a full page of chat history", () => {
  const timestamp = "2026-10-12T12:00:00Z";
  const handoffs = Array.from({ length: 100 }, (_, i): ConversationTaskHandoff => ({
    id: String(i), issueId: String(i), identifier: `TEST-${i}`, title: "Created", status: "todo",
    createdAt: timestamp, sourceRunId: null, suggestionInteractionId: null,
  }));
  const receipts = handoffs.map((task): DecisionHistoryItem => ({
    id: task.id, sourceKind: "decision", sourceId: task.id, issueId: task.issueId,
    issueIdentifier: task.identifier, issueTitle: task.title, title: "Review", label: "Approved",
    outcome: "approved", resolvedAt: timestamp, resolvedByUserId: "user", resolvedByAgentId: null,
    agentId: null, agentName: null, projectId: null, projectName: null, target: null, href: `/issues/${task.identifier}`,
  }));
  const container = document.createElement("div");
  const root = createRoot(container);
  const render = () => act(() => root.render(<>
    {receipts.map(receipt => <CoordinatorChatDecisionReceipt key={receipt.id} receipt={receipt} />)}
    {handoffs.map(handoff => <CoordinatorChatTaskHandoff key={handoff.id} handoff={handoff} />)}
  </>));
  try {
    render();
    expect(renderLink).toHaveBeenCalledTimes(200);
    renderLink.mockClear();
    handoffs[0] = { ...handoffs[0]!, title: "Updated task" };
    render();
    expect(container.textContent).toContain("Updated task");
    expect(renderLink).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
  }
});
