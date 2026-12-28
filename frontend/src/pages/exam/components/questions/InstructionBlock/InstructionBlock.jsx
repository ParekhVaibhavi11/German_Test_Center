import React from 'react';

export function InstructionBlock({ block, GuidanceBannerComponent }) {
  return (
    <div className="question-instruction-block" style={{ margin: '6px 0 10px' }}>
      {(block.text || block.content) && (
        <div className="instruction-box german-instruction">{block.text || block.content}</div>
      )}
      {block.guidance && GuidanceBannerComponent && <GuidanceBannerComponent block={block} />}
    </div>
  );
}
