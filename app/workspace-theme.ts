export function switchWorkspaceTheme(
  next: string,
  event: React.MouseEvent,
  setTheme: (value: string) => void,
  setMessage: (value: string) => void,
) {
  if (next === document.documentElement.dataset.theme) return;
  const root = document.documentElement;
  const update = () => {
    root.setAttribute("data-theme", next);
    setTheme(next);
    try {
      localStorage.setItem("unichord.theme", next);
    } catch {
      setMessage("Theme changed for this visit.");
    }
  };
  if (
    document.startViewTransition &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const rect = event.currentTarget.getBoundingClientRect();
    root.style.setProperty(
      "--origin",
      rect.left + rect.width / 2 + "px " + (rect.top + rect.height / 2) + "px",
    );
    document.startViewTransition(update);
  } else update();
}
