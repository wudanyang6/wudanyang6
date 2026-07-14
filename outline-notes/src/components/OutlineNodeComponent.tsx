import React, { useRef, useEffect, useCallback } from 'react';
import type { FlatNode, OutlineNode as OutlineNodeType } from '../types/outline';
import type { OutlineActions } from '../hooks/useOutline';
import { flattenNodes } from '../hooks/useOutline';

interface OutlineNodeProps {
  flatNode: FlatNode;
  allNodes: OutlineNodeType[];
  actions: OutlineActions;
  isLast: boolean;
}

export const OutlineNodeComponent: React.FC<OutlineNodeProps> = ({
  flatNode,
  allNodes,
  actions,
  isLast,
}) => {
  const { node, depth } = flatNode;
  const inputRef = useRef<HTMLDivElement>(null);
  const isFocused = actions.focusedId === node.id;

  useEffect(() => {
    if (isFocused && inputRef.current) {
      const el = inputRef.current;
      el.focus();
      // Move cursor to end
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(el);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [isFocused]);

  const handleInput = useCallback(() => {
    if (inputRef.current) {
      actions.updateText(node.id, inputRef.current.textContent ?? '');
    }
  }, [actions, node.id]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const flat = flattenNodes(allNodes);

      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        actions.insertAfter(node.id);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
          actions.outdent(node.id);
        } else {
          actions.indent(node.id);
        }
      } else if (e.key === 'Backspace') {
        const text = inputRef.current?.textContent ?? '';
        if (text === '') {
          e.preventDefault();
          actions.deleteNode(node.id);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = actions.getPrevVisible(flat, node.id);
        if (prev) actions.setFocusedId(prev.node.id);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = actions.getNextVisible(flat, node.id);
        if (next) actions.setFocusedId(next.node.id);
      }
    },
    [actions, allNodes, node.id]
  );

  const hasChildren = node.children.length > 0;
  const bulletClass = hasChildren
    ? `bullet ${node.collapsed ? 'bullet--collapsed' : 'bullet--expanded'}`
    : 'bullet bullet--leaf';

  return (
    <div className="outline-node" style={{ paddingLeft: `${depth * 24}px` }}>
      <span
        className={bulletClass}
        onClick={() => hasChildren && actions.toggleCollapse(node.id)}
        title={hasChildren ? (node.collapsed ? '展开' : '折叠') : undefined}
      >
        {hasChildren ? (node.collapsed ? '▶' : '▼') : '•'}
      </span>
      <div
        ref={inputRef}
        className={`node-text${isFocused ? ' node-text--focused' : ''}`}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onFocus={() => actions.setFocusedId(node.id)}
        onKeyDown={handleKeyDown}
        data-placeholder={isLast && node.text === '' ? '开始输入...' : undefined}
        dangerouslySetInnerHTML={{ __html: node.text }}
      />
    </div>
  );
};
