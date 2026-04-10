interface EmptyStateProps {
  message: string
  icon?: React.ReactNode
  className?: string
}

/**
 * Reusable empty state component for search results or empty lists
 */
export function EmptyState({ message, icon, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-8 text-gray-500 ${className}`}>
      {icon ?? (
        <svg
          className="w-12 h-12 mb-3 text-gray-300"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      )}
      <p className="text-sm text-center">{message}</p>
    </div>
  )
}

export default EmptyState