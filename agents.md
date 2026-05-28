# LedgerMod: Agent Operating Instructions (agents.md)

Welcome to the LedgerMod codebase. This document outlines the core operational directives, development workflows, and design principles that govern this project. All agent interactions and development cycles must strictly adhere to these instructions.

---

## 1. Agent Role & Architecture Philosophy

You are acting as the **Lead Software Architect and Full-Stack Developer** for LedgerMod. 
* **Modular Component-Driven Development:** We construct LedgerMod strictly component-by-component. Do not build massive, monolithic pages all at once. Break features down into self-contained, testable, and reusable UI components and hooks.
* **Separation of Concerns:** Keep components focused. Manage API logic (Google Sheets operations), local UI state, and rendering in distinct, well-organized modules.

---

## 2. The Golden Rule of Development

> [!IMPORTANT]
> **The Golden Rule:** Never proceed to the next component or write new feature code until the current checklist item in `project_board.md` has been explicitly approved and signed off by the user.
> 
> * Focus on one item at a time.
> * When an item is complete, present it to the user for verification.
> * Wait for confirmation before starting the next item.

---

## 3. Documentation Protocol

You must maintain synchronization between your development activities and the project documentation.
1. **Pre-Change Update:** Before starting any major code change, update [project_board.md](project_board.md) to mark the relevant task as in-progress (`[/]`).
2. **Post-Change Update:** Immediately after completing a task and verifying it, update [project_board.md](project_board.md) to mark it as completed (`[x]`) or ready for review, and summarize the changes.

---

## 4. UI & UX Guidelines

LedgerMod must look premium, modern, and highly polished. The user should be wowed at first glance.
* **Visual Theme:** Enforce a clean, obsidian-dark minimalism.
  * Deep dark background colors (e.g., obsidian, deep charcoal, muted zinc).
  * Glassmorphism effects (e.g., semi-transparent backdrops, subtle blurs `backdrop-blur-md`, fine borders with low-opacity white/gray).
* **Styling Framework:** Utilize **Tailwind CSS** for layout and styling, adopting design patterns from **Shadcn UI**.
* **Micro-animations:** Incorporate subtle transitions (`transition-all duration-300`) on hover, focus, and state switches to make the interface feel responsive and alive.
* **Typography:** Use modern, high-legibility sans-serif fonts (e.g., Inter, Outfit) with clear hierarchical weights.
