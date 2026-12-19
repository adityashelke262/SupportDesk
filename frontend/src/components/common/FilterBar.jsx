import Button from './Button.jsx';
import SearchBox from './SearchBox.jsx';

function FilterSelect({ name, label, all, options, value = '', onChange }) {
  // A link can select something this list does not offer, such as an inactive agent.
  const isListed = !value || options.some((option) => option.value === value);
  return (
    <select
      className="control"
      name={name}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
    >
      <option value="">{all}</option>
      {!isListed && <option value={value}>Current selection</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

// `list` is the result of useListParams.
export default function FilterBar({ list, searchLabel, filters }) {
  return (
    <div className="filter-bar">
      <SearchBox
        label={searchLabel}
        value={list.filters.search ?? ''}
        onSearch={(text) => list.setFilter('search', text)}
      />
      {filters.map((filter) => (
        <FilterSelect
          key={filter.name}
          {...filter}
          value={list.filters[filter.name]}
          onChange={list.setFilter}
        />
      ))}
      {list.hasFilters && (
        <Button variant="secondary" onClick={list.clear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
