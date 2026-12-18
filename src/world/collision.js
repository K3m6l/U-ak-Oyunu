// Çarpışma verisi: bina kutuları (solids) ve ağaç ızgarası (treeGrid).
const solids = [],
  solid = (x, z, w, d, h) => solids.push([x, z, w / 2, d / 2, h]);
const TREE_CELL = 240,
  treeGrid = new Map();
function regTreeCol(x, z, r, topY) {
  const gx = Math.floor(x / TREE_CELL),
    gz = Math.floor(z / TREE_CELL),
    k = gx + ',' + gz;
  let arr = treeGrid.get(k);
  if (!arr) {
    arr = [];
    treeGrid.set(k, arr);
  }
  arr.push({
    x,
    z,
    r,
    topY
  });
}
export { TREE_CELL, regTreeCol, solid, solids, treeGrid };
