import { Platform, Plugin, PluginSettingTab, setIcon, setTooltip } from "obsidian";
import type { SettingDefinitionItem, WorkspaceLeaf } from "obsidian";
import { locate, Zoom } from "./layout";
import type { Scope } from "./layout";

class ZoomSettings extends PluginSettingTab {
  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: "Hide sidebars while zoomed",
        desc: "Temporarily hide both sidebars without changing their open or closed state.",
        visible: Platform.isDesktop,
        control: { type: "toggle", key: "hideSidebars", defaultValue: false },
      },
      {
        name: "Restore layout on new split",
        desc: "Show all groups when you create a split. Opening a tab in an existing group keeps zoom on.",
        control: { type: "toggle", key: "restoreOnSplit", defaultValue: true },
      },
    ];
  }
}

export default class PaneZoom extends Plugin {
  settings = { hideSidebars: false, restoreOnSplit: true };
  private zoom?: Zoom;

  async onload() {
    const saved = await this.loadData() as Partial<typeof this.settings> | null;
    this.settings = { ...this.settings, ...saved };
    this.addSettingTab(new ZoomSettings(this.app, this));
    const { workspace } = this.app;
    const actions = [
      ["group", "Toggle tab group zoom"],
      ["tab", "Toggle single tab zoom"],
    ] as const;

    for (const [scope, name] of actions) {
      this.addCommand({
        id: "toggle-" + scope,
        name,
        checkCallback: checking => {
          if (activeDocument !== workspace.rootSplit.doc || !this.current()) return false;
          if (!checking) this.toggle(scope);
          return true;
        },
      });
    }
    this.addCommand({
      id: "restore",
      name: "Restore layout",
      checkCallback: checking => {
        if (!this.zoom) return false;
        if (!checking) this.restore();
        return true;
      },
    });
    this.addRibbonIcon("maximize", "Toggle tab group zoom", () => {
      if (this.zoom) this.restore();
      else this.toggle("group");
    });
    this.registerEvent(workspace.on("file-menu", (menu, _file, source, leaf) => {
      if (!leaf || leaf.getRoot() !== workspace.rootSplit ||
          !["tab-header", "more-options"].includes(source)) return;
      if (this.zoom) {
        menu.addItem(item => item.setTitle("Restore layout").setIcon("minimize")
          .onClick(() => this.restore()));
        return;
      }
      for (const [scope, name] of actions) {
        menu.addItem(item => item.setTitle(name).setIcon("maximize").onClick(() => {
          workspace.setActiveLeaf(leaf, { focus: true });
          this.toggle(scope);
        }));
      }
    }));
    this.registerEvent(workspace.on("active-leaf-change", leaf => this.refresh(leaf)));
    this.registerEvent(workspace.on("layout-change", () => this.refresh()));
    this.register(() => this.restore());
  }

  private current(leaf?: WorkspaceLeaf | null) {
    const { workspace } = this.app;
    const recent = leaf ?? workspace.getMostRecentLeaf(workspace.rootSplit);
    return recent && recent.getRoot() === workspace.rootSplit
      ? locate(recent.view.containerEl) : null;
  }

  private refresh(leaf?: WorkspaceLeaf | null) {
    if (!this.zoom) return;
    if (this.settings.restoreOnSplit && this.zoom.hasNewGroup()) {
      this.restore();
      return;
    }
    const target = this.current(leaf);
    if (target) this.zoom.show(target, this.zoom.scope);
    else if (!leaf) this.restore();
  }

  private toggle(scope: Scope) {
    if (this.zoom?.scope === scope) {
      this.restore();
      return;
    }
    const target = this.current();
    if (!target) return;
    if (this.zoom) {
      this.zoom.show(target, scope);
      return;
    }

    const button = target.root.ownerDocument.createElement("button");
    button.className = "clickable-icon pane-zoom-restore";
    button.type = "button";
    setIcon(button, "minimize");
    setTooltip(button, "Restore layout");
    button.addEventListener("click", () => this.restore());
    this.zoom = new Zoom(target, scope, button, Platform.isDesktop && this.settings.hideSidebars);
  }

  private restore() {
    this.zoom?.restore();
    this.zoom = undefined;
  }
}
