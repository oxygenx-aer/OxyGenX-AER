"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

export const ENQUIRY_OPTIONS = [
  "Product demo",
  "Partnership",
  "Research",
  "Other",
] as const;

export type EnquiryOption = (typeof ENQUIRY_OPTIONS)[number];

export function EnquirySelect({
  value,
  onChange,
}: {
  value: EnquiryOption;
  onChange: (next: EnquiryOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();
  const labelId = useId();
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        document.getElementById(buttonId)?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, buttonId]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const idx = ENQUIRY_OPTIONS.indexOf(value);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        onChange(ENQUIRY_OPTIONS[(idx + 1) % ENQUIRY_OPTIONS.length]);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        onChange(
          ENQUIRY_OPTIONS[(idx - 1 + ENQUIRY_OPTIONS.length) % ENQUIRY_OPTIONS.length]
        );
      }
    }
  };

  return (
    <div className="contact-field-group">
      <label id={labelId} htmlFor={buttonId}>
        Enquiry type
      </label>

      <div
        ref={wrapRef}
        className={`contact-select${open ? " is-open" : ""}`}
      >
        <input type="hidden" name="Type" value={value} />

        <button
          id={buttonId}
          type="button"
          className="contact-select-trigger"
          aria-labelledby={`${labelId} ${buttonId}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleTriggerKeyDown}
        >
          <span>{value}</span>
          <ChevronDown
            size={16}
            strokeWidth={2}
            className="contact-select-chevron"
            aria-hidden="true"
          />
        </button>

        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          className="contact-select-menu"
          hidden={!open}
        >
          {ENQUIRY_OPTIONS.map((option) => {
            const selected = option === value;
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={selected}
                className={`contact-select-option${selected ? " is-selected" : ""}`}
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <span>{option}</span>
                {selected ? (
                  <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
