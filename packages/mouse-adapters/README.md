# @hand-cursor/mouse-adapters

`GestureEvent` → operating-system mouse calls behind one `MouseAdapter` interface.

Planned in stage 4 (Windows) and stage 6 (macOS). Will contain:
- `src/types.ts` — `MouseAdapter { move(point), press(), release(), scroll(deltaY) }`
- `src/windows.ts` — Windows implementation
- `src/macos.ts` — macOS implementation (requires Accessibility permission)

This is the only package allowed to touch the OS cursor.
