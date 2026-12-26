import React from 'react';

export default function ResourceState({ resource, noun = 'items' }) {
  if (!resource.loading && !resource.error) return null;
  return (
    <div className="perf-ph-empty" role={resource.error ? 'alert' : 'status'}>
      <strong>{resource.error ? `Could not load ${noun}` : `Loading ${noun}…`}</strong>
      {resource.error && (
        <>
          <p>{resource.error}</p>
          <button type="button" className="perf-btn" onClick={resource.reload}>
            Retry
          </button>
        </>
      )}
    </div>
  );
}
