import React from 'react';

const LoadingSpinner = ({ size = 'md', text = 'Loading...', className = '' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  };

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`animate-spin rounded-full border-b-2 border-blue-600 ${sizeClasses[size]}`}></div>
      {text && (
        <p className={`mt-2 text-gray-600 ${textSizes[size]}`}>
          {text}
        </p>
      )}
    </div>
  );
};

export const PageLoader = ({ text = 'Loading page...' }) => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <LoadingSpinner size="lg" text={text} />
  </div>
);

export const CardLoader = ({ text = 'Loading...' }) => (
  <div className="bg-white p-6 rounded-lg shadow animate-pulse">
    <div className="h-4 bg-gray-200 rounded mb-2"></div>
    <div className="h-8 bg-gray-200 rounded mb-4"></div>
    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
  </div>
);

export const ButtonLoader = ({ size = 'sm' }) => (
  <div className={`inline-flex items-center ${size === 'sm' ? 'px-3 py-1' : 'px-4 py-2'}`}>
    <div className={`animate-spin rounded-full border-b-2 border-white ${size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} mr-2`}></div>
    <span className="text-sm">Loading...</span>
  </div>
);

export default LoadingSpinner; 