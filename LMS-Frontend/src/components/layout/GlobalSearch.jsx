import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const GlobalSearch = ({ placeholder = 'Search title, author, subject, or ISBN...' }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/user/explore?search=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative w-full max-w-lg">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5E6E68]" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-10 pr-9 py-2 bg-[#F7F8F2] border border-[#E4EAE6] rounded-full text-xs text-[#13261F] placeholder-[#8A9892] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#257A63]/30 focus:border-[#257A63] transition-all"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery('')}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5E6E68] hover:text-[#13261F]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </form>
  );
};
