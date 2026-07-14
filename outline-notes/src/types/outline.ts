export interface OutlineNode {
  id: string;
  text: string;
  children: OutlineNode[];
  collapsed: boolean;
}

export interface FlatNode {
  node: OutlineNode;
  depth: number;
  path: string[]; // array of ids from root to this node
  parentId: string | null;
  index: number; // index within parent's children
}

export interface OutlineState {
  nodes: OutlineNode[];
  focusedId: string | null;
}
