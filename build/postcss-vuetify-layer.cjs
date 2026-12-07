// Moves Vuetify's CSS into the `vuetify` cascade layer so that: base < Vuetify < Tailwind utilities.
//
// Vuetify 3.10 ships its CSS unlayered, so it beats every Tailwind utility. Its own switch for layers
// ($layers) is SASS-only and would need a SASS compiler dependency, so the precompiled CSS is wrapped here.
//
// Only normal declarations are layered. `!important` declarations (Vuetify's utility and colour classes)
// stay unlayered on purpose: inside a layer they would start beating Tailwind's `!` classes, because
// the layer order is reversed for important declarations.
//
// Remove this file when upgrading to a Vuetify version that ships layered CSS (Vuetify 4).

const ORDER = "theme, base, vuetify, components, utilities";
const VUETIFY_CSS = /[\\/]node_modules[\\/]vuetify[\\/]lib[\\/].+\.css$/;

/** Keeps only the declarations accepted by `keep` and drops containers that end up empty. */
function filterDeclarations(root, keep) {
  root.walkDecls((decl) => {
    if (!keep(decl)) decl.remove();
  });
  const prune = (node) => {
    if (!node.nodes) return;
    for (const child of [...node.nodes]) {
      prune(child);
      const isEmpty = (child.type === "rule" || child.type === "atrule") && child.nodes && child.nodes.length === 0;
      if (isEmpty || child.type === "comment") child.remove();
    }
  };
  prune(root);
}

const plugin = () => ({
  postcssPlugin: "vuetify-cascade-layer",
  Once(root, { postcss }) {
    const file = root.source?.input?.file ?? "";
    if (!VUETIFY_CSS.test(file)) return;

    const layered = root.clone();
    // @keyframes may not contain !important, so they are always part of the layered half
    filterDeclarations(layered, (d) => !d.important);
    const important = root.clone();
    important.walkAtRules(/keyframes$/, (rule) => rule.remove());
    filterDeclarations(important, (d) => d.important);

    root.removeAll();
    root.append(postcss.atRule({ name: "layer", params: ORDER }));
    if (layered.nodes.length) {
      const layer = postcss.atRule({ name: "layer", params: "vuetify" });
      layer.append(layered.nodes);
      root.append(layer);
    }
    root.append(important.nodes);
  },
});
plugin.postcss = true;

module.exports = plugin;
module.exports.LAYER_ORDER = ORDER;
