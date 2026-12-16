export type Scope = "group" | "tab";

// Only walk from a view to its own root. Never touch sidebars or floating views.
export function locate(view: HTMLElement) {
  const leaf = view.closest<HTMLElement>(".workspace-leaf");
  const strip = leaf?.parentElement;
  const group = strip?.parentElement;
  if (!leaf || !strip?.matches(".workspace-tab-container") ||
      !group?.matches(".workspace-tabs")) return null;

  const path = [group];
  let split = group.parentElement;
  while (split?.matches(".workspace-split")) {
    if (split.matches(".mod-root")) return { leaf, strip, group, path, root: split };
    path.push(split);
    split = split.parentElement;
  }
  return null;
}

export type Target = NonNullable<ReturnType<typeof locate>>;

function groups(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(".workspace-tabs"))
    .filter(group => group.closest(".mod-root") === root);
}

export class Zoom {
  private readonly initialGroups: Set<HTMLElement>;
  private readonly offsets = new Map<HTMLElement, number>();
  private readonly originalWidths = new WeakMap<Element, number>();
  private readonly button: HTMLButtonElement;
  private target: Target;
  private readonly firstLeaf: HTMLElement;
  private readonly observer = new ResizeObserver(() => this.reveal());

  constructor(target: Target, public scope: Scope, button: HTMLButtonElement, hideSidebars: boolean) {
    this.initialGroups = new Set(groups(target.root));
    this.button = button;
    this.firstLeaf = target.leaf;
    this.target = target;
    for (const group of this.initialGroups) {
      const strip = group.querySelector<HTMLElement>(":scope > .workspace-tab-container");
      if (!strip || !group.matches(".mod-stacked")) continue;
      this.offsets.set(strip, strip.scrollLeft);
      // On restore, Obsidian updates inline widths after the layout changes.
      for (const leaf of strip.querySelectorAll(":scope > .workspace-leaf")) {
        this.originalWidths.set(leaf, leaf.getBoundingClientRect().width);
      }
    }
    if (hideSidebars) target.root.classList.add("pane-zoom-no-sidebars");
    this.show(target, scope);
  }

  hasNewGroup() {
    return groups(this.target.root).some(group => !this.initialGroups.has(group));
  }

  show(target: Target, scope: Scope) {
    const changed = this.target.leaf !== target.leaf || this.scope !== scope;
    for (const node of this.target.path) {
      if (!target.path.includes(node)) node.classList.remove("pane-zoom-fill");
    }
    if (changed) this.target.leaf.classList.remove("pane-zoom-solo");
    this.target = target;
    this.scope = scope;
    for (const node of target.path) node.classList.add("pane-zoom-fill");
    target.leaf.classList.toggle("pane-zoom-solo", scope === "tab");

    if (changed || !this.button.isConnected) {
      this.observer.disconnect();
      if (scope === "group") this.observer.observe(target.leaf);
    }
    const header = target.group.querySelector(":scope > .workspace-tab-header-container");
    if (header && this.button.parentElement !== header) {
      header.insertBefore(this.button, header.querySelector(":scope > .workspace-tab-header-new-tab"));
    }
  }

  // Stacked leaves resize after their parent. Their sticky headers each
  // occupy a slot on the left, so scroll past preceding leaf bodies only.
  private reveal(widths?: WeakMap<Element, number>) {
    const { group, strip, leaf } = this.target;
    if (!group.matches(".mod-stacked")) return;
    let left = 0;
    for (const sibling of strip.children) {
      if (sibling === leaf) break;
      if (sibling.matches(".workspace-leaf")) {
        left += widths?.get(sibling) ?? sibling.getBoundingClientRect().width;
      }
    }
    strip.scrollLeft = left;
  }

  restore() {
    this.observer.disconnect();
    this.target.root.classList.remove("pane-zoom-no-sidebars");
    this.button.remove();
    this.target.leaf.classList.remove("pane-zoom-solo");
    for (const node of this.target.path) node.classList.remove("pane-zoom-fill");
    for (const [strip, left] of this.offsets) {
      if (strip.isConnected) strip.scrollLeft = left;
    }
    if (this.target.leaf !== this.firstLeaf) this.reveal(this.originalWidths);
  }
}
