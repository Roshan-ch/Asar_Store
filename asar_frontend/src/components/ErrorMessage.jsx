
export default function ErrorMessage({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="p-3 mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md"
    >
      <span className="font-semibold">Error: </span>
      {message}
    </div>
  );
}
