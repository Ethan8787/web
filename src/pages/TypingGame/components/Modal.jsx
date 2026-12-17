export default function Modal({ id, titleId, title, open, onClose, children }) {
  return (
    <div id={id} className={"modal" + (open ? " open" : "")} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-panel">
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
