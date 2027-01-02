import type { LocaleMessages } from "../../localeMessagesType";

export const sortable = {
  handleLabel: "Reorder {name}",
  instructions:
    "Press and drag the reorder handle to change the order. Press Escape while dragging to cancel.",
  announcements: {
    onDragStart: "Started reordering.",
    onDragOver: "Release at the target position to confirm the order.",
    onDragEnd: "Dragging ended.",
    onDragCancel: "Dragging canceled. The order is unchanged.",
  },
} as const satisfies LocaleMessages["sortable"];
