// Split layout: a pinned notice board on the left, the form on the right.
const notices = [
  { tone: 'yellow', title: 'Midterm schedule posted', text: 'Room assignments are now on the second floor board.', tilt: -2 },
  { tone: 'blue', title: 'Org meeting, Friday 3 PM', text: 'Bring your member forms. Snacks provided.', tilt: 1.5 },
  { tone: 'white', title: 'Enrollment deadline moved', text: 'Late enrollment now closes on the 28th.', tilt: -1 },
];

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="shell">
      <aside className="board" aria-hidden="true">
        <p className="board-brand">Echora</p>
        <h2 className="board-title">Class Bulletin</h2>
        <div className="notices">
          {notices.map((n) => (
            <article key={n.title} className={`notice ${n.tone}`} style={{ transform: `rotate(${n.tilt}deg)` }}>
              <span className="pin" />
              <h3>{n.title}</h3>
              <p>{n.text}</p>
            </article>
          ))}
        </div>
      </aside>

      <section className="panel">
        <div className="card">
          <h1>{title}</h1>
          <p className="subtitle">{subtitle}</p>
          {children}
          <p className="footer">{footer}</p>
        </div>
      </section>
    </main>
  );
}