import { useState } from "react";
import { Button, Form, Image, Input, Modal, Popconfirm, Segmented, Space } from "antd";
import { CheckOutlined, CloseOutlined, FilePdfOutlined } from "@ant-design/icons";
import { BACKEND, admin } from "../api";
import { MemberCell, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useListParams from "../components/useListParams";
import { formatTime } from "../format";
import useLoad from "../useLoad";

const TABS = [
  ["pending", "Pending"],
  ["verified", "Verified"],
  ["rejected", "Rejected"],
];

/** Reasons admins give most; one tap fills the box, and it can still be changed. */
const QUICK_REASONS = [
  "The photo of the ID is not clear. Please send a sharper photo.",
  "The name on the ID does not match your profile.",
  "The selfie does not match your profile photos.",
  "Please send the front side of the ID with your name and photo.",
];

const fileUrl = (path) => (path ? `${BACKEND}${path}` : null);
const isPdf = (path) => /\.pdf(\?|$)/i.test(path || "");

/** The ID proof or selfie: a picture that opens large, or a PDF that opens in a new tab. */
function Proof({ path, label }) {
  if (!path) return <span className="faint small">No {label.toLowerCase()}</span>;
  if (isPdf(path)) {
    return (
      <a className="proof-pdf" href={fileUrl(path)} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
        <FilePdfOutlined />
        <span>{label} (PDF)</span>
      </a>
    );
  }
  return (
    <div className="proof-image">
      <Image src={fileUrl(path)} width={64} height={64} alt={label} />
      <span className="faint small">{label}</span>
    </div>
  );
}

const Proofs = ({ row }) => (
  <Image.PreviewGroup>
    <div className="proof-row">
      <Proof path={row.docUrl} label="ID proof" />
      <Proof path={row.selfieUrl} label="Selfie" />
    </div>
  </Image.PreviewGroup>
);

const Status = ({ status }) =>
  ({ pending: <Pill tone="warning">Pending</Pill>, verified: <Pill tone="good">Verified</Pill>, rejected: <Pill tone="critical">Rejected</Pill> })[status] || (
    <Pill>{status || "–"}</Pill>
  );

/** Gold Badge requests: members send an ID proof and a selfie, an admin gives or refuses the badge. */
export default function GoldBadge() {
  const { values, page, limit, change, setPage } = useListParams({ limit: 20, status: "pending" });
  const status = values.status;
  const { data, error, loading, reload } = useLoad("badgeVerifications", { status, page, limit });
  const counts = data?.counts || {};
  const { run, busy } = useAction();
  const [working, setWorking] = useState(null);
  // The request being refused, or whose badge is being taken away
  const [rejecting, setRejecting] = useState(null);
  const [form] = Form.useForm();

  const approve = async (row) => {
    setWorking(row._id);
    if (await run(() => admin.post(`badgeVerifications/${row._id}/approve`))) reload();
    setWorking(null);
  };

  const openReject = (row) => {
    form.resetFields();
    setRejecting(row);
  };

  const reject = async ({ reason }) => {
    if (await run(() => admin.post(`badgeVerifications/${rejecting._id}/reject`, { reason: reason.trim() }))) {
      setRejecting(null);
      reload();
    }
  };

  const actions = (row) => (
    <Space wrap onClick={(event) => event.stopPropagation()}>
      {row.status === "pending" && (
        <Popconfirm title={`Give ${row.name || "this member"} the Gold Badge?`} description="They get a notification and an email." okText="Approve" onConfirm={() => approve(row)}>
          <Button type="primary" size="small" icon={<CheckOutlined />} loading={working === row._id}>
            Approve
          </Button>
        </Popconfirm>
      )}
      {row.status !== "rejected" && (
        <Button size="small" danger icon={<CloseOutlined />} onClick={() => openReject(row)} disabled={working === row._id}>
          {row.status === "verified" ? "Remove badge" : "Reject"}
        </Button>
      )}
    </Space>
  );

  const member = (row) => <MemberCell member={{ _id: row._id, name: row.name, heartsId: row.heartsId }} sub={[row.phone, row.email].filter(Boolean).join(" · ") || undefined} />;
  const when = (row) => (status === "pending" ? row.submittedAt : row.reviewedAt || row.submittedAt);

  const columns = [
    { title: "Member", render: (_, row) => member(row) },
    { title: "ID proof", dataIndex: "docTypeLabel", render: (label) => label || "–" },
    { title: "Files", render: (_, row) => <Proofs row={row} /> },
    { title: status === "pending" ? "Sent" : "Reviewed", render: (_, row) => <span className="nowrap">{formatTime(when(row))}</span> },
    ...(status === "rejected" ? [{ title: "Reason", dataIndex: "reason", render: (reason) => <span className="muted">{reason || "–"}</span> }] : []),
    ...(status === "rejected" ? [] : [{ title: "Actions", key: "actions", align: "right", render: (_, row) => actions(row) }]),
  ];

  return (
    <Page title="Gold Badge" subtitle="Members send an ID proof and a selfie. Check that the name and face match the profile, then approve or reject." error={error} onRetry={reload}>
      <div className="filter-bar">
        <Segmented
          value={status}
          onChange={(next) => change({ status: next })}
          options={TABS.map(([value, label]) => ({ value, label: counts[value] !== undefined ? `${label} (${Number(counts[value]).toLocaleString("en-IN")})` : label }))}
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
        empty={status === "pending" ? "No requests waiting. New ones show here." : `No ${status} requests.`}
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              {member(row)}
              <Status status={row.status} />
            </div>
            <div className="list-card-lines">
              <span>{row.docTypeLabel || "ID proof"}</span>
              <span>{formatTime(when(row))}</span>
            </div>
            <Proofs row={row} />
            {row.reason && <div className="muted small">Reason: {row.reason}</div>}
            {row.status !== "rejected" && <div className="list-card-actions">{actions(row)}</div>}
          </>
        )}
      />

      <Modal
        title={rejecting?.status === "verified" ? `Remove ${rejecting?.name || "the member"}'s Gold Badge` : `Reject ${rejecting?.name || "this request"}`}
        open={rejecting !== null}
        onCancel={() => setRejecting(null)}
        onOk={form.submit}
        okText={rejecting?.status === "verified" ? "Remove badge" : "Reject"}
        okButtonProps={{ danger: true }}
        confirmLoading={busy}
        forceRender
      >
        <p className="muted">The member sees this reason in the app and in the email, so write it for them.</p>
        <div className="quick-reasons">
          {QUICK_REASONS.map((reason) => (
            <button type="button" key={reason} className="mail-chip quick-reason" onClick={() => form.setFieldValue("reason", reason)}>
              {reason}
            </button>
          ))}
        </div>
        <Form form={form} layout="vertical" onFinish={reject} requiredMark={false}>
          <Form.Item
            name="reason"
            label="Reason"
            rules={[
              { required: true, whitespace: true, message: "Please give a reason." },
              { min: 3, message: "At least 3 characters." },
              { max: 300 },
            ]}
            style={{ marginBottom: 0 }}
          >
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={300} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </Page>
  );
}
