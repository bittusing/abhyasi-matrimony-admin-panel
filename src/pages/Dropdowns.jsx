import { useEffect, useState } from "react";
import { Alert, Button, Form, Input, Modal, Popconfirm, Select, Skeleton, Tabs, Tooltip } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { admin } from "../api";
import Page from "../components/Page";
import DataTable from "../components/DataTable";
import FilterBar from "../components/FilterBar";
import { Pill } from "../components/bits";
import useAction from "../components/useAction";
import useListParams from "../components/useListParams";
import useLoad from "../useLoad";

const count = (number) => Number(number || 0).toLocaleString("en-IN");
const INDIA = "India";

/** How many member profiles use an option. */
const Usage = ({ used }) =>
  used === null || used === undefined ? <span className="faint">—</span> : used ? <Pill tone="brand">{count(used)} {used === 1 ? "profile" : "profiles"}</Pill> : <Pill>Not used</Pill>;

/** Languages of the app other than English, in the order of its language page. */
const LANGUAGE_NAMES = { hi: "Hindi", ta: "Tamil", te: "Telugu", kn: "Kannada", ml: "Malayalam" };

/** The name members see in one language: the admin's own, else the built-in draft, else the English one. */
const OtherName = ({ item, lang }) =>
  item.names?.[lang] ? (
    <span lang={lang}>{item.names[lang]}</span>
  ) : item.defaults?.[lang] ? (
    <Tooltip title="Built-in draft. Edit to write your own.">
      <span lang={lang} className="faint">
        {item.defaults[lang]}
      </span>
    </Tooltip>
  ) : (
    <span className="faint">Shown in English</span>
  );

/** Name of a new option, or a new name for one, with its names in the app's other languages when the list has them. */
function NameModal({ open, title, initial, languages, item, where, onSave, onClose }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const langs = languages.join(); // a string: the list's array may be a new one on each render
  useEffect(() => {
    if (open) form.setFieldsValue({ label: initial || "", names: Object.fromEntries(langs.split(",").filter(Boolean).map((lang) => [lang, item?.names?.[lang] || ""])) });
  }, [open, initial, item, langs, form]);
  const submit = async ({ label, names }) => {
    setBusy(true);
    const saved = await onSave(label, languages.length ? Object.fromEntries(languages.map((lang) => [lang, names?.[lang] || ""])) : undefined);
    setBusy(false);
    if (saved) onClose();
  };
  return (
    <Modal open={open} title={title} okText="Save" confirmLoading={busy} onOk={() => form.submit()} onCancel={onClose} destroyOnClose>
      {where && <p className="faint">{where}</p>}
      <Form form={form} layout="vertical" onFinish={submit} preserve={false}>
        <Form.Item name="label" label="Name" rules={[{ required: true, whitespace: true, message: "Write a name" }, { max: 80 }]}>
          <Input autoFocus maxLength={80} showCount />
        </Form.Item>
        {languages.map((lang) => {
          const draft = item?.defaults?.[lang];
          return (
            <Form.Item
              key={lang}
              name={["names", lang]}
              label={`${LANGUAGE_NAMES[lang] || lang} name`}
              rules={[{ max: 80 }]}
              extra={draft ? `Leave empty to show the built-in "${draft}".` : "Leave empty to show the English name."}
            >
              <Input lang={lang} maxLength={80} placeholder={draft || ""} />
            </Form.Item>
          );
        })}
      </Form>
    </Modal>
  );
}

/** A select of countries or states, searchable by name. */
const PlaceSelect = ({ label, value, options, loading, onChange }) => (
  <Select
    aria-label={label}
    placeholder={label}
    showSearch
    optionFilterProp="label"
    loading={loading}
    value={value || undefined}
    options={(options || []).map((place) => ({ value: place.value, label: place.label }))}
    onChange={onChange}
    popupMatchSelectWidth={false}
    style={{ minWidth: 200 }}
  />
);

/**
 * Every drop-down list of the website and the app: add options, rename them, delete the ones no member uses.
 * The list, search, place and page are kept in the address.
 */
export default function Dropdowns() {
  const { values, page, limit, change, setPage } = useListParams({ limit: 25, list: "countries" });
  const { list: key, q = "", country = "", state = "" } = values;
  const { run } = useAction();
  const [modal, setModal] = useState(null); // { mode: "add" } or { mode: "rename", item }

  const overview = useLoad("dropdowns");
  const lists = overview.data?.lists || [];
  const groups = overview.data?.groups || [];
  const current = lists.find((list) => list.key === key) || lists[0];
  const listKey = current?.key;

  // Countries and states for the place pickers
  const needsCountry = listKey === "states" || listKey === "cities";
  const countries = useLoad(needsCountry ? "places" : null);
  const countryList = countries.data?.countries;
  const countryValue = country || countryList?.find((each) => each.label === INDIA)?.value || countryList?.[0]?.value || "";
  const states = useLoad(listKey === "cities" && countryValue ? "places" : null, { country: countryValue });
  const stateValue = state || states.data?.states?.[0]?.value || "";

  const where = listKey === "states" ? { country: countryValue } : listKey === "cities" ? { state: stateValue } : {};
  const ready = current && (!needsCountry || countryValue) && (listKey !== "cities" || stateValue);
  const items = useLoad(ready ? `dropdowns/${listKey}` : null, { q, page, size: limit, ...where });

  const nameOf = (options, value) => options?.find((each) => each.value === value)?.label;
  const placeText =
    listKey === "states"
      ? `In ${nameOf(countryList, countryValue) || "the chosen country"}`
      : listKey === "cities"
        ? `In ${nameOf(states.data?.states, stateValue) || "the chosen state"}, ${nameOf(countryList, countryValue) || ""}`
        : null;

  const refresh = () => {
    items.reload();
    overview.reload();
    if (needsCountry) countries.reload();
    if (listKey === "cities") states.reload();
  };
  const optionPath = (item) => `dropdowns/${listKey}/${encodeURIComponent(item.value)}`;
  const withPlace = (path) => (Object.keys(where).length ? `${path}?${new URLSearchParams(where)}` : path);

  const languages = current?.languages || [];
  const hasNames = languages.length > 0;
  // The language whose names the table shows; the edit form has all of them
  const [shownLang, setShownLang] = useState("hi");
  const lang = languages.includes(shownLang) ? shownLang : languages[0];
  const save = async (label, names) => {
    const body = { label, ...(names && { names }), ...where };
    const done = modal?.mode === "rename" ? await run(() => admin.patch(optionPath(modal.item), body)) : await run(() => admin.post(`dropdowns/${listKey}`, body));
    if (done) refresh();
    return done;
  };
  const remove = async (item) => {
    if (await run(() => admin.delete(withPlace(optionPath(item))))) refresh();
  };

  const deleteButton = (item) => {
    if (!current?.canDelete) return null;
    const blocked = item.used > 0;
    const button = (
      <Button size="small" danger type="text" icon={<DeleteOutlined />} disabled={blocked} aria-label={`Delete ${item.label}`}>
        Delete
      </Button>
    );
    if (blocked) return <Tooltip title="Members use it, so it cannot be deleted. You can rename it.">{button}</Tooltip>;
    return (
      <Popconfirm
        title={`Delete "${item.label}"?`}
        description={listKey === "countries" ? "Its states and cities are deleted too." : listKey === "states" ? "Its cities are deleted too." : "Members will no longer see it in the list."}
        okText="Delete"
        okButtonProps={{ danger: true }}
        onConfirm={() => remove(item)}
      >
        {button}
      </Popconfirm>
    );
  };
  const actions = (item) => (
    <div className="row-actions">
      <Button size="small" type="text" icon={<EditOutlined />} onClick={() => setModal({ mode: "rename", item })} aria-label={`${hasNames ? "Edit" : "Rename"} ${item.label}`}>
        {hasNames ? "Edit" : "Rename"}
      </Button>
      {deleteButton(item)}
    </div>
  );

  const columns = [
    { title: "Name", dataIndex: "label", render: (label) => <strong>{label}</strong> },
    ...(hasNames ? [{ title: LANGUAGE_NAMES[lang] || lang, key: "otherName", render: (_, item) => <OtherName item={item} lang={lang} /> }] : []),
    { title: "Code", dataIndex: "value", render: (value) => <span className="faint mono">{String(value)}</span> },
    { title: "Used by", dataIndex: "used", width: 150, render: (used) => <Usage used={used} /> },
    { title: "", key: "actions", align: "right", width: 200, render: (_, item) => actions(item) },
  ];

  const pickList = (next) => change({ list: next, q: undefined, country: undefined, state: undefined });
  const group = current?.group;

  return (
    <Page title="Dropdown lists" subtitle="Options members choose from on the website and in the app." error={overview.error} onRetry={overview.reload}>
      {!overview.data ? (
        !overview.error && <Skeleton active />
      ) : (
        <>
          <Tabs
            className="dropdown-groups"
            activeKey={group}
            onChange={(next) => pickList(lists.find((list) => list.group === next)?.key)}
            items={groups.map((name) => ({ key: name, label: name }))}
          />
          <div className="dropdown-lists" role="tablist" aria-label={`${group} lists`}>
            {lists
              .filter((list) => list.group === group)
              .map((list) => (
                <Button key={list.key} role="tab" aria-selected={list.key === listKey} type={list.key === listKey ? "primary" : "default"} onClick={() => pickList(list.key)}>
                  {list.title}
                  {list.count !== null && <span className="dropdown-count">{count(list.count)}</span>}
                </Button>
              ))}
          </div>

          {current?.scale && (
            <Alert className="dropdown-note" type="info" showIcon message="Steps of this list are numbers that partner preference ranges compare, so you can only rename them." />
          )}
          {current && !current.scale && !current.canDelete && (
            <Alert className="dropdown-note" type="info" showIcon message="Other parts of the system may use these options, so they cannot be deleted. You can add and rename them." />
          )}

          <FilterBar
            search={{ value: q, onSearch: (text) => change({ q: text || undefined }), placeholder: `Search ${current?.title.toLowerCase() || ""}`, width: 260 }}
            filters={
              hasNames
                ? [{ name: "lang", label: "Names shown in", initial: languages[0], width: 160, options: languages.map((each) => ({ value: each, label: `${LANGUAGE_NAMES[each] || each} names` })) }]
                : []
            }
            values={{ lang }}
            onChange={(next) => next.lang && setShownLang(next.lang)}
            extra={
              current?.canAdd && (
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ mode: "add" })} disabled={!ready}>
                  Add {current.title.toLowerCase()}
                </Button>
              )
            }
          >
            {needsCountry && (
              <div className="filter-row dropdown-places">
                <PlaceSelect label="Country" value={countryValue} options={countryList} loading={countries.loading} onChange={(next) => change({ country: next, state: undefined })} />
                {listKey === "cities" && (
                  <PlaceSelect label="State" value={stateValue} options={states.data?.states} loading={states.loading} onChange={(next) => change({ country: countryValue, state: next })} />
                )}
              </div>
            )}
          </FilterBar>

          {items.error && <Alert type="error" showIcon message={items.error} style={{ marginBottom: 16 }} />}
          {listKey === "cities" && states.data && !states.data.states?.length ? (
            <Alert type="info" showIcon message="This country has no states yet. Add one in the State list first." />
          ) : (
            <DataTable
              rowKey="value"
              columns={columns}
              rows={items.data?.items}
              total={items.data?.total}
              loading={items.loading}
              page={page}
              limit={limit}
              onPage={setPage}
              empty={q ? "Nothing matches the search." : "This list is empty."}
              renderCard={(item) => (
                <div className="dropdown-card">
                  <div>
                    <strong>{item.label}</strong>
                    {hasNames && (
                      <div className="small">
                        <OtherName item={item} lang={lang} />
                      </div>
                    )}
                    <div className="faint small mono">{String(item.value)}</div>
                  </div>
                  <Usage used={item.used} />
                  {actions(item)}
                </div>
              )}
            />
          )}

          <NameModal
            open={Boolean(modal)}
            title={modal?.mode === "rename" ? `${hasNames ? "Edit" : "Rename"} "${modal.item.label}"` : `Add ${current?.title.toLowerCase()}`}
            initial={modal?.mode === "rename" ? modal.item.label : ""}
            languages={languages}
            item={modal?.mode === "rename" ? modal.item : null}
            where={modal?.mode === "rename" ? "Members who chose it will see the new name at once." : placeText}
            onSave={save}
            onClose={() => setModal(null)}
          />
        </>
      )}
    </Page>
  );
}
