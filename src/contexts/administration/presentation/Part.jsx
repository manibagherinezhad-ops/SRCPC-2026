import React from "react";
import { Pixels } from "./Pixels";

// One block of the management page: a coloured sign with its name and purpose, and its content beside it.
export function Part({ id, title, note, action, children }) {
  return (
    <section className="desk-part" id={id} aria-labelledby={`${id}-heading`}>
      <header className="desk-part-head">
        <Pixels name={id} size={5} />
        <h3 id={`${id}-heading`}>{title}</h3>
        {note && <p>{note}</p>}
        {action}
      </header>
      <div className="desk-part-body">{children}</div>
    </section>
  );
}
