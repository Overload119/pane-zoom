import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { build } from "esbuild";
import { chromium } from "playwright";

let browser;
let script;
before(async () => {
  const result = await build({
    entryPoints: ["src/layout.ts"], bundle: true, write: false, globalName: "layout",
  });
  script = result.outputFiles[0].text;
  browser = await chromium.launch({ args: ["--use-mock-keychain"] });
});
after(async () => browser?.close());

function pane(id) {
  return `<div class="workspace-tabs">
    <div class="workspace-tab-header-container"></div>
    <div class="workspace-tab-container">
      <div class="workspace-leaf"><article id="${id}"></article></div>
    </div>
  </div>`;
}

async function workspace(t) {
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.setContent(`
    <style>
      .workspace {display:flex; width:1000px; height:600px}
      .mod-sidedock {width:200px}
      .workspace-split, .workspace-tabs {display:flex; min-width:0; min-height:0}
      .mod-root {width:100%}
      .mod-root > .workspace-split {flex: 0 0 50%; flex-direction:column}
      .workspace-tabs {flex: 0 0 50%; flex-direction:column}
      .workspace-tab-container {display:flex; overflow:auto; flex:1}
      .workspace-leaf {flex:1}
      .mod-stacked .workspace-leaf {flex:0 0 350px; position:sticky}
      .workspace-tab-header {flex:0 0 40px}
    </style>
    <div class="workspace">
      <aside class="workspace-split mod-sidedock" style="flex-shrink:0">${pane("files")}</aside>
      <main class="workspace-split mod-root">
        <div class="workspace-split">${pane("a")}${pane("b")}</div>
        <div class="workspace-split">
          ${pane("c")}
          <div class="workspace-tabs mod-stacked">
            <div class="workspace-tab-header-container"></div>
            <div class="workspace-tab-container">
              ${["d","e","f"].map(id => `<div class="workspace-tab-header"></div>
                <div class="workspace-leaf" style="max-width:350px;left:40px">
                  <article id="${id}"></article>
                </div>`).join("")}
            </div>
          </div>
        </div>
      </main>
    </div>`);
  await page.addStyleTag({ path: "styles.css" });
  await page.addScriptTag({ content: script });
  await page.evaluate(() => {
    window.target = id => layout.locate(document.getElementById(id));
    window.zoom = (id, scope, hide = false) => {
      window.session = new layout.Zoom(target(id), scope, document.createElement("button"), hide);
    };
  });
  return page;
}

test("expand both axes, leave sidebar alone and restore even after a focus change", async t => {
  const page = await workspace(t);
  const result = await page.evaluate(() => {
    const bounds = () => ["a","b","c","d"].map(id => {
      const { group } = target(id);
      return [group.offsetWidth, group.offsetHeight];
    });
    const initial = bounds();
    zoom("b", "group");
    document.querySelector("aside").classList.add("mod-active");
    const expanded = bounds();
    session.show(target("c"), "group");
    const switched = bounds();
    session.restore();
    return { initial, expanded, switched, restored: bounds(), sidebar: target("files") };
  });
  assert.deepEqual(result.initial, Array(4).fill([400, 300]));
  assert.deepEqual(result.expanded, [[0,0], [800,600], [0,0], [0,0]]);
  assert.deepEqual(result.switched, [[0,0], [0,0], [800,600], [0,0]]);
  assert.deepEqual(result.restored, result.initial);
  assert.equal(result.sidebar, null);
});

test("switch scopes in a stack and restore its offset and sidebar", async t => {
  const page = await workspace(t);
  await page.evaluate(() => {
    target("f").strip.scrollLeft = 630;
    zoom("f", "tab", true);
  });
  assert.deepEqual(await page.evaluate(() => ["d","e","f"].map(id => target(id).leaf.offsetWidth)), [0,0,1000]);
  await page.evaluate(() => session.show(target("f"), "group"));
  await page.waitForFunction(() => target("f").strip.scrollLeft > 0);
  assert.deepEqual(await page.evaluate(() => ["d","e","f"].map(id => target(id).leaf.offsetWidth)), [350,350,350]);
  const restored = await page.evaluate(() => {
    session.restore();
    return [target("f").strip.scrollLeft, target("f").group.offsetWidth,
      document.querySelectorAll('[class*="pane-zoom"], button').length];
  });
  assert.deepEqual(restored, [630,400,0]);
});

test("distinguish new tabs from new splits", async t => {
  const page = await workspace(t);
  assert.deepEqual(await page.evaluate(() => {
    zoom("a", "group");
    const { group, strip, leaf } = target("a");
    strip.append(leaf.cloneNode());
    const tab = session.hasNewGroup();
    group.after(group.cloneNode());
    return [tab, session.hasNewGroup()];
  }), [false,true]);
});

test("restore the newly selected tab before stack widths settle", async t => {
  const page = await workspace(t);
  const offset = await page.evaluate(() => {
    zoom("f", "tab");
    session.show(target("e"), "tab");
    target("d").leaf.style.maxWidth = "600px";
    target("d").leaf.style.flexBasis = "600px";
    session.restore();
    return target("e").strip.scrollLeft;
  });
  assert.equal(offset, 350);
});
