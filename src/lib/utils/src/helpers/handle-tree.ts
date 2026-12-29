interface TreeConfig {
  children?: string;
  id?: string;
  parentId?: string;
}

function handleTree<T extends Record<string, any>>(
  data: T[],
  config: TreeConfig = {},
): T[] {
  const { children = 'children', id = 'id', parentId = 'parentId' } = config;
  const tree: T[] = [];
  const map = new Map<any, T>();

  data.forEach((item) => {
    map.set(item[id], { ...item, [children]: [] });
  });

  map.forEach((item) => {
    const parent = map.get(item[parentId]);
    parent ? parent[children].push(item) : tree.push(item);
  });

  return tree;
}

export { handleTree };
