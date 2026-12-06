import React from 'react';

export default function PageContainer({ children, className = '' }) {
  return <div className={`cc-page-container ${className}`.trim()}>{children}</div>;
}

