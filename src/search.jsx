import React, { useState } from "react";

export default function Search() {
  const [query, setQuery] = useState("");

  function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;

    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      "_blank"
    );
  }

  return (
    <div className="search-panel">
      <h2>ASPIDO AI Search</h2>

      <form onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Search anything..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>
    </div>
  );
}