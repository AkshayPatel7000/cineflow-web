"use client";

import React from "react";
import { useCineFlow } from "./CineFlowProvider";
import { useVoiceSearch } from "@/lib/hooks";
import { CloseIcon, MicIcon, SearchIcon } from "./Icons";

interface FilterSearchInputProps {
  id: string;
  value: string;
  placeholder: string;
  onChange: (nextValue: string) => void;
}

export function FilterSearchInput({
  id,
  value,
  placeholder,
  onChange,
}: FilterSearchInputProps) {
  const { showToast } = useCineFlow();
  const { listening, toggle } = useVoiceSearch({
    onTranscript: onChange,
    onStatus: showToast,
  });

  return (
    <div className="filter-search-group">
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <div className="filter-search-wrap">
        <SearchIcon size={15} className="filter-search-icon" />
        <input
          id={id}
          type="search"
          className={`filter-search-input${value ? " has-clear" : ""}`}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="filter-search-actions">
          {value && (
            <button
              type="button"
              className="filter-search-clear"
              aria-label="Clear search"
              onClick={() => onChange("")}
            >
              <CloseIcon size={13} />
            </button>
          )}
          <button
            type="button"
            className={`voice-mic-btn${listening ? " is-listening" : ""}`}
            aria-label="Voice search"
            aria-pressed={listening}
            title="Voice search"
            onClick={toggle}
          >
            <MicIcon size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
