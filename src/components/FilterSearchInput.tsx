"use client";

import React from "react";
import { CloseIcon, SearchIcon } from "./Icons";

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
          className="filter-search-input"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
        />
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
      </div>
    </div>
  );
}
