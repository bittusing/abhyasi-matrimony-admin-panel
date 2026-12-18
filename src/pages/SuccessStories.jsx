import { useState } from "react";
import { App, Button, Segmented, Space } from "antd";
import { CheckOutlined, EyeInvisibleOutlined, StopOutlined } from "@ant-design/icons";
import { admin } from "../api";
import { MemberLink, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import { refreshCounts } from "../components/useCounts";
import useListParams from "../components/useListParams";
import { formatDate } from "../format";
import useLoad from "../useLoad";

const STATUS = { pending: ["Waiting", "warning"], approved: ["Shown in the app", "good"], rejected: ["Rejected", "neutral"] };

const Story = ({ row }) => (
  <div style={{ maxWidth: 560 }}>
    <b>{row.coupleNames}</b>
    <div className="muted small">
      {[row.weddingDate && `Married ${formatDate(row.weddingDate)}`, row.city, row.partnerProfileId && `Partner ${row.partnerProfileId}`].filter(Boolean).join(" · ")}
    </div>
    <div style={{ marginTop: 6, whiteSpace: "pre-line" }}>{row.story}</div>
  </div>
);

/** Stories members send from the app; approved ones show on the app's Success Stories page. */
export default function SuccessStories() {
  const { message } = App.useApp();
  const { values, page, limit, change, setPage } = useListParams({ limit: 20, status: "pending" });
  const [busy, setBusy] = useState(null);
  const { data, error, loading, reload } = useLoad("successStories", { status: values.status, page, limit });

  const review = async (id, next) => {
    setBusy(id);
    try {
      await admin.patch(`successStories/${id}`, { status: next });
      message.success(next === "approved" ? "The story is now shown in the app." : "Story updated.");
      reload();
      refreshCounts();
    } catch (err) {
      message.error(err.message);
    }
    setBusy(null);
  };

  const actions = (row) => (
    <Space wrap>
      {row.status !== "approved" && (
        <Button type="primary" size="small" icon={<CheckOutlined />} loading={busy === row._id} onClick={() => review(row._id, "approved")}>
          Approve
        </Button>
      )}
      {row.status !== "rejected" && (
        <Button
          danger
          size="small"
          icon={row.status === "approved" ? <EyeInvisibleOutlined /> : <StopOutlined />}
          loading={busy === row._id}
          onClick={() => review(row._id, "rejected")}
        >
          {row.status === "approved" ? "Hide" : "Reject"}
        </Button>
      )}
    </Space>
  );

  const columns = [
    { title: "Sent", dataIndex: "createdAt", render: (date) => <span className="nowrap">{formatDate(date)}</span>, width: 120 },
    { title: "Member", dataIndex: "member", render: (member) => <MemberLink member={member} />, width: 200 },
    { title: "Story", dataIndex: "story", render: (_, row) => <Story row={row} /> },
    { title: "Status", dataIndex: "status", render: (status) => <Pill tone={STATUS[status]?.[1]}>{STATUS[status]?.[0] || status}</Pill>, width: 150 },
    { title: "Actions", key: "actions", width: 200, render: (_, row) => actions(row) },
  ];

  return (
    <Page title="Success stories" subtitle="Couples who met here. Only approved stories appear in the app." error={error} onRetry={reload}>
      <div className="filter-bar">
        <Segmented
          value={values.status}
          onChange={(status) => change({ status })}
          options={[
            { label: "Waiting", value: "pending" },
            { label: "Shown", value: "approved" },
            { label: "Rejected", value: "rejected" },
          ]}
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
        empty="No stories here."
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              <MemberLink member={row.member} withPhone={false} />
              <Pill tone={STATUS[row.status]?.[1]}>{STATUS[row.status]?.[0] || row.status}</Pill>
            </div>
            <div style={{ margin: "10px 0" }}>
              <Story row={row} />
            </div>
            {actions(row)}
          </>
        )}
      />
    </Page>
  );
}
