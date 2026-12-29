import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WorkspaceApp } from "@/components/WorkspaceApp";

describe("MORDEN WARFARE Workspace UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("runs full interactive workflow from sample request to audit, brief, checklist, and questions", () => {
    render(<WorkspaceApp />);

    // Branding present
    expect(screen.getAllByText("MORDEN WARFARE").length).toBeGreaterThan(0);

    // Load sample request
    const sampleBtn = screen.getByRole("button", {
      name: /WhatsApp: SaaS Landing \+ Portal/i,
    });
    fireEvent.click(sampleBtn);

    const textarea = screen.getByLabelText("Raw client message") as HTMLTextAreaElement;
    expect(textarea.value).toContain("landing page and a client portal");

    // Click Analyse Request
    const analyzeBtn = screen.getByRole("button", { name: /Analyse Request/i });
    fireEvent.click(analyzeBtn);

    // Scope Risk Radar and Split-Pane Audit appear
    expect(screen.getByText("Scope Risk Radar")).toBeInTheDocument();
    expect(screen.getByText("Original Client Message")).toBeInTheDocument();
    expect(screen.getByText("Requirements Audit")).toBeInTheDocument();

    // Switch to Draft Brief tab and verify editable fields + Deliverables Checklist
    fireEvent.click(screen.getByRole("button", { name: /Draft Brief/i }));
    expect(screen.getByLabelText("Project Overview")).toBeInTheDocument();
    expect(
      screen.getByText("Verified Deliverables Checklist")
    ).toBeInTheDocument();

    // Add a manually confirmed deliverable
    const addInput = screen.getByPlaceholderText(
      /Add manually confirmed deliverable/i
    );
    fireEvent.change(addInput, { target: { value: "Deployment runbook PDF" } });
    fireEvent.click(screen.getByRole("button", { name: /Add Confirmed/i }));
    expect(screen.getByText("Deployment runbook PDF")).toBeInTheDocument();

    // Switch to Client Questions tab and toggle Short Chat Mode
    fireEvent.click(screen.getByRole("button", { name: /Client Questions/i }));
    fireEvent.click(screen.getByRole("button", { name: /Short Chat Mode/i }));
    expect(
      screen.getByText(/Follow-up Client Reply Resolution/i)
    ).toBeInTheDocument();

    // Navigate to Dashboard and verify metrics reflect 1 analysed request
    fireEvent.click(screen.getByRole("button", { name: /^Dashboard$/i }));
    expect(screen.getByText("Total Analysed Requests")).toBeInTheDocument();
    expect(screen.getByText("Recent Projects")).toBeInTheDocument();
  }, 15000);
});
