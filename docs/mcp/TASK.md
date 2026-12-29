# Task: Arene MCP — Landing Page Redesign & Multi-Agent Integration Guide

## 1. Landing Page Design

Redesign and improve the existing Arene landing page.

### Objectives
- Create a modern, polished landing page that communicates Arene's purpose and value proposition clearly.
- Improve visual hierarchy, spacing, typography, colors, and component consistency.
- Make the design responsive across desktop, tablet, and mobile.
- Add appropriate micro-interactions and subtle animations.
- Maintain consistency with the application's existing design system.

### Design Reference

Use **[Linear](https://linear.app/)** as the primary design reference.

Study its:
- Minimalist layout and typography.
- Dark visual aesthetic.
- Hero section composition.
- Subtle gradients and visual effects.
- Navigation and CTA placement.
- Feature presentation and section transitions.

Use the reference for design inspiration, not as something to copy. Adapt it to Arene's identity and existing Neo Violet color palette.

Before implementation:
1. Inspect the existing landing page and project structure.
2. Identify reusable components and existing design tokens.
3. Propose the new page structure.
4. Implement the redesign without breaking existing functionality.

## 2. Arene MCP Integration Guide

Create comprehensive documentation explaining how developers can integrate and use Arene MCP with different AI coding agents.

The guide must be provider-agnostic and support, at minimum:

- Claude Code
- OpenAI Codex
- OpenCode
- Pi Coding Agent
- other popular coding agents like Cursor, Windsurf, etc.

Also consider compatibility with other MCP-compatible coding agents.

### 2.1 Setup Instructions

Document two integration methods:

**Method A — Manual configuration**

Provide step-by-step instructions for:
- Installing or obtaining the Arene MCP server.
- Configuring the MCP server.
- Adding the server to the coding agent's MCP configuration.
- Setting environment variables and required permissions.
- Starting and verifying the connection.
- Troubleshooting common configuration issues.

Include configuration examples for each supported agent. Do not assume they all use the same configuration format or command.

**Method B — Prompt-based setup**

Provide a ready-to-use prompt that developers can give to their coding agent.

The prompt should instruct the agent to:
1. Inspect the current development environment.
2. Identify the coding agent and its MCP configuration mechanism.
3. Check the prerequisites.
4. Install or configure Arene MCP.
5. Register the MCP server using the appropriate configuration format.
6. Validate the connection and available tools.
7. Report the installation status and any required manual actions.

The prompt must be reusable across supported coding agents without relying on provider-specific assumptions.

### 2.2 Agent-Specific Instructions

Create dedicated subsections for:
- Claude Code
- Codex
- OpenCode
- Pi

For each, explain:
- Where MCP configuration is defined.
- How to register the server.
- How to configure environment variables.
- How to verify that the server is available.
- Any agent-specific limitations or differences.

Clearly distinguish verified instructions from features that depend on the agent's current MCP support.

### 2.3 Usage Guide

Explain how developers interact with Arene MCP after installation.

Include:
- Available tools and their purposes.
- Example workflows.
- Example prompts.
- Expected agent behavior.
- Common errors and troubleshooting.

## 3. Documentation Quality

The guide must:
- Be beginner-friendly but technically accurate.
- Include copy-paste-ready commands and configuration examples.
- Use separate instructions for each coding agent.
- Avoid assuming that users already understand MCP.
- Explain prerequisites and dependencies.
- Include a quick-start section.
- Include a troubleshooting section.
- Link to official documentation where appropriate.

Suggested documentation structure:

```text
docs/
└── mcp/
    ├── README.md
    ├── quick-start.md
    ├── manual-setup.md
    ├── prompt-setup.md
    ├── agents/
    │   ├── claude-code.md
    │   ├── codex.md
    │   ├── opencode.md
    │   └── pi.md
    └── troubleshooting.md
```

Adapt the structure to the existing repository conventions rather than introducing unnecessary documentation duplication.

## 4. Acceptance Criteria

- [ ] Landing page redesigned and responsive.
- [ ] Design follows a coherent visual system inspired by Linear.
- [ ] Existing landing page functionality is preserved.
- [ ] MCP setup guide includes manual installation.
- [ ] MCP setup guide includes a reusable agent setup prompt.
- [ ] Claude Code instructions are included.
- [ ] Codex instructions are included.
- [ ] OpenCode instructions are included.
- [ ] Pi instructions are included.
- [ ] Configuration examples are technically validated.
- [ ] Usage examples and troubleshooting are documented.
- [ ] Documentation is consistent with the actual MCP implementation.

## 5. Implementation Rules

- Inspect the repository before making changes.
- Reuse existing components and dependencies where possible.
- Do not invent MCP capabilities or configuration options.
- Verify commands and configuration formats against official documentation.
- Avoid unnecessary architectural changes.
- Keep the landing page implementation consistent with the existing frontend stack.
- Report completed work, validation results, and remaining limitations.

## Dependencies / Notes
- Depends on MS8 MCP server design/implementation (tools, transport, auth, URL). Do not invent MCP capabilities; keep docs aligned with actual implementation.
- Landing page work is independent and can start now.
