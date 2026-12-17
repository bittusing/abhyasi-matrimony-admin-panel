import { Button, Segmented } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { download } from "../api";
import { MemberCell, StatusTag } from "../components/bits";
import DataTable from "../components/DataTable";
import FilterBar from "../components/FilterBar";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useListParams from "../components/useListParams";
import { ageOf, formatDate, genderOf, phoneOf, timeAgo } from "../format";
import useLoad from "../useLoad";

const STATUSES = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Verified" },
  { value: "incomplete", label: "Incomplete" },
];
const FILTERS = [
  { name: "gender", label: "Gender", options: [{ value: "", label: "Men and women" }, { value: "M", label: "Men" }, { value: "F", label: "Women" }] },
  { name: "plan", label: "Plan", options: [{ value: "", label: "Any plan" }, { value: "active", label: "Running plan" }, { value: "none", label: "No plan" }] },
  { name: "photo", label: "Photo", options: [{ value: "", label: "With or without photo" }, { value: "yes", label: "Has a photo" }, { value: "no", label: "No photo" }], width: 190 },
  { name: "spotlight", label: "Spotlight", options: [{ value: "", label: "Spotlight: any" }, { value: "active", label: "In spotlight now" }] },
  { name: "kyc", label: "Aadhaar", options: [{ value: "", label: "Aadhaar: any" }, { value: "verified", label: "Aadhaar verified" }, { value: "pending", label: "Aadhaar not verified" }] },
  {
    name: "sort",
    label: "Order",
    initial: "newest",
    options: [
      { value: "newest", label: "Newest first" },
      { value: "oldest", label: "Oldest first" },
      { value: "active", label: "Last active first" },
      { value: "name", label: "Name A to Z" },
    ],
  },
];

const detailsOf = ({ gender, dob, labels = {} }) => [genderOf(gender), ageOf(dob) && `${ageOf(dob)} yrs`, labels.city].filter(Boolean).join(" · ");

const columns = [
  { title: "Member", fixed: "left", render: (_, member) => <MemberCell member={member} /> },
  {
    title: "Details",
    responsive: ["xl"],
    render: (_, member) => (
      <>
        {detailsOf(member) || "–"}
        <div className="muted small">{[member.labels?.occupation, member.labels?.maritalStatus].filter(Boolean).join(" · ")}</div>
      </>
    ),
  },
  {
    title: "Contact",
    render: (_, member) => (
      <>
        <span className="nowrap">{phoneOf(member)}</span>
        <div className="muted small email">{member.email}</div>
      </>
    ),
  },
  { title: "Status", render: (_, member) => <StatusTag member={member} withStep /> },
  {
    title: "Plan",
    render: (_, { hasPlan, planName, memberShipExpiryDate }) =>
      hasPlan ? (
        <>
          {planName}
          <div className="muted small">till {formatDate(memberShipExpiryDate)}</div>
        </>
      ) : (
        <span className="faint">–</span>
      ),
  },
  {
    title: "Joined",
    render: (_, { createdAt, lastActiveAt }) => (
      <>
        <span className="nowrap">{formatDate(createdAt)}</span>
        {lastActiveAt && <div className="muted small nowrap">active {timeAgo(lastActiveAt)}</div>}
      </>
    ),
  },
];

export default function Members() {
  const navigate = useNavigate();
  const { values, page, limit, change, setPage } = useListParams({ limit: 20 });
  const { data, error, loading, reload } = useLoad("members", { ...values, page, limit });
  const { run, busy } = useAction();

  const exportList = () =>
    run(async () => {
      const { page: _page, limit: _limit, ...chosen } = values;
      await download("members/export", chosen, `abhyasi-members-${new Date().toLocaleDateString("en-CA")}.csv`);
      return { message: "The file is in your downloads." };
    });
  const reset = () => change(Object.fromEntries(FILTERS.map(({ name }) => [name, undefined])));

  return (
    <Page
      title="Members"
      subtitle="Everyone who registered: search, filter and open a profile."
      error={error}
      onRetry={reload}
      extra={
        <Button icon={<DownloadOutlined />} loading={busy} disabled={!data?.total} onClick={exportList}>
          Download CSV
        </Button>
      }
    >
      <FilterBar
        search={{ value: values.q || "", onSearch: (q) => change({ q }), placeholder: "Name, phone, email or profile ID" }}
        filters={FILTERS}
        values={values}
        onChange={change}
        onReset={reset}
      >
        <div className="filter-tabs">
          <Segmented value={values.status || ""} onChange={(status) => change({ status })} options={STATUSES} />
        </div>
      </FilterBar>
      <DataTable
        columns={columns}
        rows={data?.members}
        total={data?.total}
        loading={loading}
        page={page}
        limit={limit}
        onPage={setPage}
        onRowClick={({ _id }) => navigate(`/members/${_id}`)}
        empty="No member matches these filters."
        renderCard={(member) => (
          <>
            <div className="list-card-top">
              <MemberCell member={member} size={48} />
              <StatusTag member={member} />
            </div>
            <div className="list-card-lines">
              <span>{detailsOf(member) || "No details yet"}</span>
              <span>
                {phoneOf(member)} · joined {formatDate(member.createdAt)}
              </span>
            </div>
          </>
        )}
      />
    </Page>
  );
}
