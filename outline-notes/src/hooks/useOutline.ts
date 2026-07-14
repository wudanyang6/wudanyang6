import { useCallback } from 'react';
import type { OutlineNode, FlatNode } from '../types/outline';
import { useLocalStorage } from './useLocalStorage';

const generateId = () => Math.random().toString(36).slice(2, 10);

function createNode(text = ''): OutlineNode {
  return { id: generateId(), text, children: [], collapsed: false };
}

const DEFAULT_NODES: OutlineNode[] = [
  { id: 'root1', text: '我的大纲', children: [
    { id: 'child1', text: '第一个想法', children: [], collapsed: false },
    { id: 'child2', text: '第二个想法', children: [], collapsed: false },
  ], collapsed: false },
];

// Flatten visible nodes (skip children of collapsed nodes)
export function flattenNodes(nodes: OutlineNode[], depth = 0, parentId: string | null = null, path: string[] = []): FlatNode[] {
  const result: FlatNode[] = [];
  nodes.forEach((node, index) => {
    const nodePath = [...path, node.id];
    result.push({ node, depth, path: nodePath, parentId, index });
    if (!node.collapsed && node.children.length > 0) {
      result.push(...flattenNodes(node.children, depth + 1, node.id, nodePath));
    }
  });
  return result;
}

// Deep clone nodes
function cloneNodes(nodes: OutlineNode[]): OutlineNode[] {
  return nodes.map((n) => ({ ...n, children: cloneNodes(n.children) }));
}

// Find node by id and return a mutable reference (works on cloned tree)
function findNode(nodes: OutlineNode[], id: string): OutlineNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children, id);
    if (found) return found;
  }
  return null;
}

// Find parent array and index for a given id
function findParentList(
  nodes: OutlineNode[],
  id: string,
  parent: OutlineNode[] | null = null
): { list: OutlineNode[]; index: number } | null {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === id) return { list: parent ?? nodes, index: i };
    const found = findParentList(nodes[i].children, id, nodes[i].children);
    if (found) return found;
  }
  return null;
}

export interface OutlineActions {
  nodes: OutlineNode[];
  focusedId: string | null;
  setFocusedId: (id: string | null) => void;
  updateText: (id: string, text: string) => void;
  insertAfter: (id: string) => string; // returns new node id
  insertChild: (id: string) => string;
  deleteNode: (id: string) => string | null; // returns id to focus
  indent: (id: string) => void;
  outdent: (id: string) => void;
  toggleCollapse: (id: string) => void;
  getPrevSibling: (flat: FlatNode[], id: string) => FlatNode | null;
  getNextVisible: (flat: FlatNode[], id: string) => FlatNode | null;
  getPrevVisible: (flat: FlatNode[], id: string) => FlatNode | null;
  newDocument: () => void;
}

export function useOutline(): OutlineActions {
  const [nodes, setNodes] = useLocalStorage<OutlineNode[]>('outline-nodes', DEFAULT_NODES);
  const [focusedId, setFocusedId] = useLocalStorage<string | null>('outline-focused', null);

  const mutate = useCallback((fn: (draft: OutlineNode[]) => OutlineNode[]) => {
    setNodes((prev) => fn(cloneNodes(prev)));
  }, [setNodes]);

  const updateText = useCallback((id: string, text: string) => {
    mutate((draft) => {
      const node = findNode(draft, id);
      if (node) node.text = text;
      return draft;
    });
  }, [mutate]);

  const insertAfter = useCallback((id: string): string => {
    const newNode = createNode();
    mutate((draft) => {
      const found = findParentList(draft, id, null);
      if (!found) {
        draft.push(newNode);
        return draft;
      }
      // If inserting after a non-collapsed node with children, insert as first child
      const target = found.list[found.index];
      if (!target.collapsed && target.children.length > 0) {
        target.children.unshift(newNode);
      } else {
        found.list.splice(found.index + 1, 0, newNode);
      }
      return draft;
    });
    setFocusedId(newNode.id);
    return newNode.id;
  }, [mutate, setFocusedId]);

  const insertChild = useCallback((id: string): string => {
    const newNode = createNode();
    mutate((draft) => {
      const node = findNode(draft, id);
      if (node) {
        node.children.unshift(newNode);
        node.collapsed = false;
      }
      return draft;
    });
    setFocusedId(newNode.id);
    return newNode.id;
  }, [mutate, setFocusedId]);

  const deleteNode = useCallback((id: string): string | null => {
    let focusTarget: string | null = null;
    mutate((draft) => {
      const found = findParentList(draft, id, null);
      if (!found) return draft;
      // Focus previous sibling or parent
      if (found.index > 0) {
        focusTarget = found.list[found.index - 1].id;
      } else {
        // find parent id: iterate all to find whose children contains id
        const findParentId = (nodes: OutlineNode[], childId: string): string | null => {
          for (const n of nodes) {
            if (n.children.some((c) => c.id === childId)) return n.id;
            const r = findParentId(n.children, childId);
            if (r) return r;
          }
          return null;
        };
        focusTarget = findParentId(draft, id);
      }
      // Move children of deleted node to its place
      const [removed] = found.list.splice(found.index, 1);
      found.list.splice(found.index, 0, ...removed.children);
      return draft;
    });
    setFocusedId(focusTarget);
    return focusTarget;
  }, [mutate, setFocusedId]);

  const indent = useCallback((id: string) => {
    // Make node a child of its previous sibling
    mutate((draft) => {
      const found = findParentList(draft, id, null);
      if (!found || found.index === 0) return draft;
      const prevSibling = found.list[found.index - 1];
      const [node] = found.list.splice(found.index, 1);
      prevSibling.children.push(node);
      prevSibling.collapsed = false;
      return draft;
    });
  }, [mutate]);

  const outdent = useCallback((id: string) => {
    // Move node after its parent in grandparent's children list
    mutate((draft) => {
      // Find parent
      const findParentAndGrandparent = (
        nodes: OutlineNode[],
        targetId: string,
        grandparentList: OutlineNode[] | null,
        parentNode: OutlineNode | null
      ): { grandparentList: OutlineNode[]; parentNode: OutlineNode; index: number } | null => {
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i].id === targetId) {
            if (!grandparentList || !parentNode) return null; // already at root
            const parentIdx = grandparentList.findIndex((n) => n.id === parentNode.id);
            return { grandparentList, parentNode, index: parentIdx };
          }
          const r = findParentAndGrandparent(nodes[i].children, targetId, nodes, nodes[i]);
          if (r) return r;
        }
        return null;
      };

      const result = findParentAndGrandparent(draft, id, null, null);
      if (!result) return draft; // root level, can't outdent
      const { grandparentList, parentNode, index } = result;
      const childIdx = parentNode.children.findIndex((c) => c.id === id);
      const [node] = parentNode.children.splice(childIdx, 1);
      // Siblings after this node become children of node
      const siblingsAfter = parentNode.children.splice(childIdx);
      node.children.push(...siblingsAfter);
      grandparentList.splice(index + 1, 0, node);
      return draft;
    });
  }, [mutate]);

  const toggleCollapse = useCallback((id: string) => {
    mutate((draft) => {
      const node = findNode(draft, id);
      if (node) node.collapsed = !node.collapsed;
      return draft;
    });
  }, [mutate]);

  const getPrevSibling = useCallback((flat: FlatNode[], id: string): FlatNode | null => {
    const idx = flat.findIndex((f) => f.node.id === id);
    if (idx <= 0) return null;
    return flat[idx - 1];
  }, []);

  const getNextVisible = useCallback((flat: FlatNode[], id: string): FlatNode | null => {
    const idx = flat.findIndex((f) => f.node.id === id);
    if (idx < 0 || idx >= flat.length - 1) return null;
    return flat[idx + 1];
  }, []);

  const getPrevVisible = useCallback((flat: FlatNode[], id: string): FlatNode | null => {
    const idx = flat.findIndex((f) => f.node.id === id);
    if (idx <= 0) return null;
    return flat[idx - 1];
  }, []);

  const newDocument = useCallback(() => {
    setNodes(DEFAULT_NODES);
    setFocusedId(null);
  }, [setNodes, setFocusedId]);

  return {
    nodes,
    focusedId,
    setFocusedId,
    updateText,
    insertAfter,
    insertChild,
    deleteNode,
    indent,
    outdent,
    toggleCollapse,
    getPrevSibling,
    getNextVisible,
    getPrevVisible,
    newDocument,
  };
}
