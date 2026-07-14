import React from 'react';
import { useOutline, flattenNodes } from '../hooks/useOutline';
import { OutlineNodeComponent } from './OutlineNodeComponent';

export const OutlineEditor: React.FC = () => {
  const actions = useOutline();
  const { nodes } = actions;
  const flat = flattenNodes(nodes);

  return (
    <div className="outline-editor">
      <div className="outline-toolbar">
        <span className="app-title">📝 大纲笔记</span>
        <div className="toolbar-actions">
          <button
            className="toolbar-btn"
            onClick={actions.newDocument}
            title="重置为示例文档"
          >
            新建
          </button>
        </div>
      </div>

      <div className="outline-shortcuts">
        <span>Enter 新建节点</span>
        <span>Tab 缩进</span>
        <span>Shift+Tab 取消缩进</span>
        <span>▼/▶ 折叠/展开</span>
        <span>↑↓ 导航</span>
        <span>Backspace 删除空节点</span>
      </div>

      <div className="outline-content">
        {flat.map((flatNode, i) => (
          <OutlineNodeComponent
            key={flatNode.node.id}
            flatNode={flatNode}
            allNodes={nodes}
            actions={actions}
            isLast={i === flat.length - 1}
          />
        ))}
        {flat.length === 0 && (
          <div className="empty-state">
            <p>大纲为空，按 Enter 开始添加内容</p>
          </div>
        )}
      </div>
    </div>
  );
};
