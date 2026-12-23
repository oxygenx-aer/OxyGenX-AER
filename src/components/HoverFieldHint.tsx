export function HoverFieldHint({ text }: { text: string }) {
  return (
    <span className="field-ghost" aria-hidden="true">
      <span className="field-ghost-track">
        <span className="field-ghost-base">{text}</span>
        <span className="field-ghost-wipe">
          <span className="field-ghost-text">{text}</span>
        </span>
        <span className="field-caret" />
      </span>
    </span>
  );
}
