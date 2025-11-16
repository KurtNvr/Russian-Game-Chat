import React from 'react'

export const Separator: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`h-px bg-gray-200 ${className}`} />
)