"use client";
// Accessible in-page replacements for window.confirm()/alert() (native <dialog>: focus-trapped, Esc to cancel).
// Text is always set with textContent — never HTML.
function open(message: string, buttons: { label: string; value: boolean; primary?: boolean }[]): Promise<boolean> {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "m-auto max-w-sm rounded-2xl border border-white/15 bg-[#0b1d33] p-6 text-white shadow-2xl backdrop:bg-black/60";
    d.setAttribute("aria-label", "Confirmation");
    const p = document.createElement("p"); p.className = "text-sm leading-relaxed"; p.textContent = message;
    const row = document.createElement("div"); row.className = "mt-5 flex justify-end gap-3";
    for (const b of buttons) {
      const el = document.createElement("button"); el.type = "button"; el.textContent = b.label;
      el.className = b.primary ? "btn btn-primary !py-2 !text-xs" : "btn btn-ghost !py-2 !text-xs";
      el.addEventListener("click", () => d.close(b.value ? "yes" : "no"));
      row.append(el);
    }
    d.append(p, row);
    d.addEventListener("close", () => { const ok = d.returnValue === "yes"; d.remove(); resolve(ok); });
    document.body.append(d); d.showModal();
    (row.lastElementChild as HTMLButtonElement | null)?.focus();
  });
}
export const askConfirm = (message: string, okLabel = "Delete") => open(message, [{ label: "Cancel", value: false }, { label: okLabel, value: true, primary: true }]);
export const notify = (message: string) => open(message, [{ label: "OK", value: true, primary: true }]).then(() => undefined);
