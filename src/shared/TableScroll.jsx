import { useId, useLayoutEffect, useRef, useState } from "react";

export function TableScroll({ children, className = "", label, labelledBy }) {
  const scrollArea = useRef(null);
  const hintId = useId();
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const area = scrollArea.current;
    const measure = () => setOverflows(area.scrollWidth > area.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(area.querySelector("table"));
    measure();
    return () => observer.disconnect();
  }, []);

  return (
    <div className="table-scroll">
      {overflows && <p className="table-scroll-hint" id={hintId}>↔ برای دیدن همهٔ ستون‌ها، جدول را افقی بکشید.</p>}
      <div ref={scrollArea} className={`scrollable ${className}`} role="region" aria-label={label}
        aria-labelledby={labelledBy} aria-describedby={overflows ? hintId : undefined}
        tabIndex={overflows ? 0 : undefined}>
        {children}
      </div>
    </div>
  );
}
