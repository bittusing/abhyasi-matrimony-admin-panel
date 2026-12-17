import { useEffect, useState } from "react";
import { Badge, Button, Drawer, Grid, Input, Select } from "antd";
import { FilterOutlined, SearchOutlined } from "@ant-design/icons";

/** Waits until typing stops, then searches. */
function SearchBox({ value = "", onSearch, placeholder, width = 300 }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => onSearch(text.trim()), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <Input
      className="search-input"
      allowClear
      prefix={<SearchOutlined className="faint" />}
      placeholder={placeholder}
      aria-label={placeholder}
      value={text}
      onChange={(event) => setText(event.target.value)}
      style={{ width }}
    />
  );
}

/**
 * Search and filters above a list. On phones the filters move into a sheet.
 * filters: [{ name, label, options: [{ value, label }], width }]; the option with value "" means "any".
 */
export default function FilterBar({ search, filters = [], values, onChange, onReset, extra, children }) {
  const phone = Grid.useBreakpoint().md === false;
  const [open, setOpen] = useState(false);
  const chosen = filters.filter(({ name, initial = "" }) => (values[name] || initial) !== initial).length;

  const select = ({ name, label, options, width, initial = "" }) => (
    <Select
      key={name}
      aria-label={label}
      value={values[name] ?? initial}
      onChange={(value) => onChange({ [name]: value })}
      options={options}
      popupMatchSelectWidth={false}
      style={{ width: phone ? "100%" : width || 170 }}
    />
  );
  const searchBox = search && <SearchBox {...search} />;

  if (phone) {
    return (
      <div className="filter-bar">
        <div className="filter-row">
          {searchBox}
          {filters.length > 0 && (
            <Badge count={chosen} size="small">
              <Button icon={<FilterOutlined />} onClick={() => setOpen(true)}>
                Filters
              </Button>
            </Badge>
          )}
          {extra}
        </div>
        {children}
        <Drawer
          title="Filters"
          placement="bottom"
          height="auto"
          open={open}
          onClose={() => setOpen(false)}
          extra={
            onReset && (
              <Button type="link" onClick={onReset} disabled={!chosen}>
                Reset
              </Button>
            )
          }
        >
          <div className="filter-stack">
            {filters.map((filter) => (
              <label key={filter.name} className="filter-field">
                <span>{filter.label}</span>
                {select(filter)}
              </label>
            ))}
          </div>
          <Button type="primary" block onClick={() => setOpen(false)} style={{ marginTop: 18 }}>
            Show results
          </Button>
        </Drawer>
      </div>
    );
  }

  return (
    <div className="filter-bar">
      <div className="filter-row">
        {searchBox}
        {filters.map(select)}
        {chosen > 0 && onReset && (
          <Button type="link" onClick={onReset}>
            Reset filters
          </Button>
        )}
        {extra && <div className="filter-extra">{extra}</div>}
      </div>
      {children}
    </div>
  );
}
