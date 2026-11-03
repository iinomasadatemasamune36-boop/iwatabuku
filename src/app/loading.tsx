export default function Loading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-[#0a5c6e] text-white"
      role="status"
      aria-live="polite"
    >
      Harbor を読み込み中…
    </div>
  );
}
