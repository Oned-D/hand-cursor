# @hand-cursor/particles

`HandFrame` + `GestureEvent` → particle rendering at display rate.

Planned in stage 3. Design rule from `docs/architecture.md` §5: the particle **head** is drawn at the latest smoothed cursor with one-frame prediction (zero visual lag); the **trail** is drawn from the last 8–12 cursor positions and never feeds back into the cursor.

Never imports `mouse-adapters`. Never moves the cursor.
