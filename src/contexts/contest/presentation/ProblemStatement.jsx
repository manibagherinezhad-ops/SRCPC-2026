import React from "react";
import { fa } from "../../../shared/ui";

function Formula({ value }) {
  return (
    <code dir="ltr" className="statement-formula">
      {value.split(/([_^]\{[^{}]+\})/).map((part, index) => {
        if (part.startsWith("_{")) return <sub key={index}>{part.slice(2, -1)}</sub>;
        if (part.startsWith("^{")) return <sup key={index}>{part.slice(2, -1)}</sup>;
        return part;
      })}
    </code>
  );
}

function inline(text) {
  return text.split(/(`[^`]+`)/).map((part, index) => index % 2
    ? <Formula key={index} value={part.slice(1, -1)} /> : part);
}

function UnorderedList({ lines }) {
  const entries = [];
  for (const line of lines) {
    const text = line.trim().slice(2);
    if (line.startsWith("  ") && entries.length) entries.at(-1).children.push(text);
    else entries.push({ text, children: [] });
  }
  return <ul>{entries.map(({ text, children }, index) => (
    <li key={index}>
      {inline(text)}
      {children.length > 0 && <ul>{children.map((child, nested) => <li key={nested}>{inline(child)}</li>)}</ul>}
    </li>
  ))}</ul>;
}

function StatementText({ value }) {
  return <div className="statement-prose">{value.trim().split(/\n\s*\n/).map((paragraph, index) => {
    const lines = paragraph.split("\n");
    if (lines.every(line => /^\s*- /.test(line))) return <UnorderedList key={index} lines={lines} />;
    if (lines.every(line => /^\d+\. /.test(line))) {
      return <ol key={index}>{lines.map((line, item) => <li key={item}>{inline(line.replace(/^\d+\. /, ""))}</li>)}</ol>;
    }
    if (lines.every(line => /^`[^`]+`$/.test(line))) {
      return <div className="statement-equations" key={index}>{lines.map((line, item) => (
        <Formula key={item} value={line.slice(1, -1)} />
      ))}</div>;
    }
    return <p key={index}>{inline(paragraph)}</p>;
  })}</div>;
}

function ExampleValue({ title, value, toast }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast(`${title} کپی شد.`);
    } catch {
      toast("متن را انتخاب و کپی کن.");
    }
  }

  return <div className="statement-example-value">
    <div className="statement-example-label"><span>{title}</span>
      <button type="button" className="copy-btn" onClick={copy} aria-label={`کپی ${title}`}>کپی ⧉</button>
    </div>
    <pre dir="ltr" className="sample-block">{value}</pre>
  </div>;
}

export function ProblemStatement({ problem, toast, children }) {
  const { body, input, output, samples, note, explanations, figureCaption } = problem.statement ?? problem;
  return (
    <article className="native-statement" aria-label={problem.title}>
      <StatementText value={body} />
      {(input || output) && <div className="statement-io">
        {input && <section><h3>ورودی</h3><StatementText value={input} /></section>}
        {output && <section><h3>خروجی</h3><StatementText value={output} /></section>}
      </div>}
      {samples?.length > 0 && <section className="statement-examples">
        <h3>مثال‌ها</h3>
        {samples.map(([sampleInput, sampleOutput], index) => (
          <div className="statement-example" key={index}>
            <h4>نمونهٔ {fa(index + 1)}</h4>
            <div className="statement-example-grid">
              <ExampleValue title="ورودی نمونه" value={sampleInput} toast={toast} />
              <ExampleValue title="خروجی نمونه" value={sampleOutput} toast={toast} />
            </div>
            {explanations?.[index + 1] && <div className="statement-explanation">
              <h5>توضیح نمونه</h5><StatementText value={explanations[index + 1]} />
            </div>}
          </div>
        ))}
      </section>}
      {figureCaption && <figure className="statement-figure">
        <img src={`/assets/problem-${problem.id}-figure.webp`} width="341" height="171" alt={figureCaption} loading="lazy" />
        <figcaption>{figureCaption}</figcaption>
      </figure>}
      {note && <div className="problem-note"><StatementText value={note} /></div>}
      {children}
    </article>
  );
}
