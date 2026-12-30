export default function Toast({ message }) {
  return (
    <div className={`toast-message${message ? " show" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
