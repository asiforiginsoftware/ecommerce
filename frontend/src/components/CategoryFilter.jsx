import { categoryFilters } from "../data/storefront.js";

export default function CategoryFilter({ activeFilter, onFilterChange }) {
  return (
    <section className="categories" id="categories" aria-labelledby="cat-heading">
      <h2 id="cat-heading">Filter the collection</h2>
      <p className="filter-intro">Find just what you’re looking for.</p>
      <div className="filters" role="group" aria-label="Filter products by category">
        {categoryFilters.map((filter) => (
          <button
            key={filter}
            type="button"
            className={`chip${activeFilter === filter ? " is-active" : ""}`}
            aria-pressed={activeFilter === filter}
            onClick={() => onFilterChange(filter)}
          >
            {filter === "all" ? "All" : filter[0].toUpperCase() + filter.slice(1)}
          </button>
        ))}
      </div>
    </section>
  );
}
