/** "Don't disturb" flags: while any is on, cloud updates wait so nothing changes under the user's finger. */
import { isTyping } from "@/core/lib/dom";
import { isSheetOpen } from "@/core/ui/sheet";

let dragging = false;
export const setDragging = (on: boolean) => (dragging = on);
export const isDragging = () => dragging;
export const isBusy = () => dragging || isSheetOpen() || isTyping();
