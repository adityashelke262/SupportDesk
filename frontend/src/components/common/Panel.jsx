export default function Panel({ title, action, children }) {
  return (
    <section className="panel">
      <div className="panel__header">
        <h2 className="panel__title">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
