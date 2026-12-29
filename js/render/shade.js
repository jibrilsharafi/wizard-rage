// Mages in a bush are drawn darker. Materials are shared by all mages, so each one gets a dark twin.
const twins = new WeakMap();

function darkOf(material) {
  if (!twins.has(material)) {
    const dark = material.clone();
    dark.color.multiplyScalar(0.36);
    dark.emissive?.multiplyScalar(0.36);
    dark.userData.light = material;
    twins.set(material, dark);
  }
  return twins.get(material);
}

/** Darkens everything in a group, or brings its colors back. */
export function shade(group, on) {
  if (!on && !group.userData.dark) return;
  group.userData.dark = on;
  group.traverse(o => {
    if (!o.isMesh) return;
    const light = o.material.userData.light || o.material;
    o.material = on ? darkOf(light) : light;
  });
}
