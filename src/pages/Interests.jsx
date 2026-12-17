import { Alert, Button, Segmented, Tag } from "antd";
import { ArrowRightOutlined, StarFilled } from "@ant-design/icons";
import { MemberLink, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useListParams from "../components/useListParams";
import { formatTime, timeAgo } from "../format";
import useLoad from "../useLoad";

const LABELS = { new: ["Waiting for an answer", "warning"], accept: ["Accepted", "good"], reject: ["Declined", "neutral"] };
const labelOf = (status) => LABELS[status] || [String(status || "–").replace(/^\w/, (first) => first.toUpperCase()), "neutral"];

const StatusPill = ({ status, superInterest }) => (
  <>
    <Pill tone={labelOf(status)[1]}>{labelOf(status)[0]}</Pill>
    {superInterest && (
      <Tag color="gold" icon={<StarFilled />} style={{ marginLeft: 6 }}>
        Super
      </Tag>
    )}
  </>
);

const columns = [
  { title: "Sent", dataIndex: "createdAt", render: (date) => <span className="nowrap">{formatTime(date)}</span> },
  { title: "From", dataIndex: "from", render: (member) => <MemberLink member={member} withPhone={false} /> },
  { title: "", key: "arrow", width: 32, render: () => <ArrowRightOutlined className="faint" /> },
  { title: "To", dataIndex: "to", render: (member) => <MemberLink member={member} withPhone={false} /> },
  { title: "Status", render: (_, row) => <StatusPill {...row} /> },
  { title: "Answered", render: (_, { status, updatedAt }) => (status === "new" ? <span className="faint">–</span> : <span className="nowrap">{timeAgo(updatedAt)}</span>) },
];

/** Every interest sent between members, newest first. */
export default function Interests() {
  const { values, page, limit, change, setPage } = useListParams({ limit: 20, status: "all" });
  const { data, error, loading, reload } = useLoad("interests", { status: values.status, member: values.member, page, limit });
  const statuses = data?.statuses || ["new", "accept", "reject"];
  const forMember = values.member && data?.items?.flatMap(({ from, to }) => [from, to]).find((member) => member?._id === values.member);

  return (
    <Page title="Interests" subtitle="Interests members send each other, and how they were answered." error={error} onRetry={reload}>
      {values.member && (
        <Alert
          style={{ marginBottom: 16 }}
          type="info"
          showIcon
          message={`Showing interests sent or received by ${forMember?.name || "one member"}`}
          action={<Button onClick={() => change({ member: undefined })}>Show everybody</Button>}
        />
      )}
      <div className="filter-bar">
        <Segmented
          value={values.status}
          onChange={(status) => change({ status })}
          options={[{ value: "all", label: "All" }, ...statuses.map((status) => ({ value: status, label: labelOf(status)[0] }))]}
        />
      </div>
      <DataTable
        columns={columns}
        rows={data?.items}
        total={data?.total}
        loading={loading}
        page={page}
        limit={limit}
        onPage={setPage}
        empty="No interests here."
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              <MemberLink member={row.from} withPhone={false} />
              <ArrowRightOutlined className="faint" style={{ marginTop: 6 }} />
              <MemberLink member={row.to} withPhone={false} />
            </div>
            <div className="list-card-lines">
              <span>
                <StatusPill {...row} />
              </span>
              <span>Sent {formatTime(row.createdAt)}</span>
            </div>
          </>
        )}
      />
    </Page>
  );
}
