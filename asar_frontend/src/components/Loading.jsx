// Simple loading indicator component
export default function Loading({ message = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-gray-500" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mb-2"></div>
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
