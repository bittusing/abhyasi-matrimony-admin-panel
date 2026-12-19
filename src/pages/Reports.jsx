import { useState } from "react";
import { Button, Empty, Form, Input, Modal, Radio, Segmented, Space, Spin, Tooltip } from "antd";
import { CheckOutlined, DeleteOutlined, StopOutlined } from "@ant-design/icons";
import { admin, photoUrl } from "../api";
import { MemberCell, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useListParams from "../components/useListParams";
import { refreshCounts } from "../components/useCounts";
import { formatTime, timeAgo } from "../format";
import useLoad from "../useLoad";

const TABS = [
  ["open", "Open"],
  ["blocked", "Blocked"],
  ["actioned", "Actioned"],
  ["dismissed", "Dismissed"],
  ["all", "All"],
];

/** Reports must be handled within 24 hours (App Store rule and our Terms). */
const DUE_HOURS = 24;
const hoursSince = (date) => (date ? (Date.now() - new Date(date).getTime()) / 3600000 : 0);
const isWaiting = (row) => row.status === "open" || row.status === "blocked";

const STATUS = {
  open: <Pill tone="warning">Open</Pill>,
  blocked: <Pill tone="warning">Blocked</Pill>,
  actioned: <Pill tone="good">Actioned</Pill>,
  dismissed: <Pill>Dismissed</Pill>,
};

const ACTION_LABEL = { contentRemoved: "Content removed", suspended: "Member suspended" };

/** How long a report has waited; red when the 24 hours are nearly up or gone. */
function Age({ row }) {
  const hours = hoursSince(row.createdAt);
  const left = DUE_HOURS - hours;
  const tone = !isWaiting(row) ? "neutral" : left <= 0 ? "critical" : left <= 6 ? "warning" : "neutral";
  return (
    <Tooltip title={formatTime(row.createdAt)}>
      <span className="report-age">
        <Pill tone={tone}>{timeAgo(row.createdAt)}</Pill>
        {isWaiting(row) && <span className={`small ${left <= 0 ? "text-critical" : "muted"}`}>{left <= 0 ? "Overdue" : `${Math.ceil(left)} h left`}</span>}
      </span>
    </Tooltip>
  );
}

const person = (who) => (who?.id ? { _id: who.id, name: who.name, heartsId: who.heartsId } : null);
const REASON_LABEL = {
  abusive: "Abusive or offensive",
  fake: "Fake profile",
  money: "Asking for money",
  inappropriate_photo: "Inappropriate photo",
  harassment: "Harassment",
  other: "Other",
  blocked: "Blocked",
};
const CONTEXT_LABEL = { profile: "From the profile", chat: "From a chat", block: "Made when the member was blocked" };

/** What was reported: reason, the member's words and the chat message, if any. */
function What({ row }) {
  return (
    <div className="report-what">
      <b>{REASON_LABEL[row.reason] || row.reason || "No reason given"}</b>
      {row.context && <span className="faint small">{CONTEXT_LABEL[row.context] || row.context}</span>}
      {row.details && <p className="muted small">{row.details}</p>}
      {row.messageText && <blockquote className="report-message">{row.messageText}</blockquote>}
      {(row.action || row.status === "dismissed") && (
        <span className="small">
          {ACTION_LABEL[row.action] || "Dismissed"}
          {row.handledAt ? ` · ${formatTime(row.handledAt)}` : ""}
          {row.actionNote ? ` · ${row.actionNote}` : ""}
        </span>
      )}
    </div>
  );
}

/** Photos of the reported member, to choose the one to remove. */
function PhotoPicker({ memberId, value, onChange }) {
  const { data, loading } = useLoad(memberId ? `members/${memberId}` : null);
  const photos = data?.member?.profilePic || [];
  if (loading && !data) return <Spin size="small" />;
  if (!photos.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="This member has no photos." />;
  return (
    <div className="report-photos" role="radiogroup" aria-label="Photo to remove">
      {photos.map((photo) => (
        <button type="button" key={photo.id} role="radio" aria-checked={value === photo.id} className={`report-photo${value === photo.id ? " chosen" : ""}`} onClick={() => onChange(photo.id)}>
          <img src={photoUrl(memberId, photo.id, 160)} alt={photo.primary ? "Main photo" : "Photo"} />
        </button>
      ))}
    </div>
  );
}

/**
 * Reports from members: a profile, photo, prompt or chat message, or a member they blocked.
 * Each one gets an answer within 24 hours: dismiss it, remove the content, or suspend the member.
 */
export default function Reports() {
  const { values, page, limit, change, setPage } = useListParams({ limit: 20, status: "open" });
  const status = values.status;
  const { data, error, loading, reload } = useLoad("reports", { status, page, limit });
  const counts = data?.counts || {};
  const { run, busy } = useAction();
  // { kind: "dismiss" | "remove" | "suspend", row }
  const [acting, setActing] = useState(null);
  const [form] = Form.useForm();

  const what = Form.useWatch("what", form);

  const open = (kind, row) => {
    form.resetFields();
    if (kind === "remove") form.setFieldsValue({ what: row.messageId ? "message" : "photo" });
    setActing({ kind, row });
  };

  const submit = async ({ what: chosen, photoId, note }) => {
    const { kind, row } = acting;
    const body = { note: note?.trim() || undefined };
    const path =
      kind === "dismiss"
        ? `reports/${row.id}/dismiss`
        : kind === "suspend"
          ? `reports/${row.id}/suspend`
          : `reports/${row.id}/remove-content`;
    if (kind === "remove") Object.assign(body, { what: chosen, photoId: chosen === "photo" ? photoId : undefined, messageId: chosen === "message" ? row.messageId : undefined });
    if (await run(() => admin.post(path, body))) {
      setActing(null);
      reload();
      refreshCounts();
    }
  };

  const actions = (row) =>
    isWaiting(row) && (
      <Space wrap onClick={(event) => event.stopPropagation()}>
        <Button size="small" icon={<CheckOutlined />} onClick={() => open("dismiss", row)}>
          Dismiss
        </Button>
        <Button size="small" icon={<DeleteOutlined />} onClick={() => open("remove", row)}>
          Remove content
        </Button>
        <Button size="small" danger icon={<StopOutlined />} onClick={() => open("suspend", row)}>
          Suspend member
        </Button>
      </Space>
    );

  const memberCell = (who, label) => {
    const member = person(who);
    return member ? <MemberCell member={member} sub={`${label} · ${member.heartsId ? `ABH-${member.heartsId}` : "–"}`} /> : <span className="faint">Member deleted</span>;
  };

  const columns = [
    { title: "Reported member", render: (_, row) => memberCell(row.target, "Reported") },
    { title: "What", render: (_, row) => <What row={row} /> },
    { title: "Reported by", render: (_, row) => memberCell(row.reporter, "Reporter") },
    { title: "When", render: (_, row) => <Age row={row} /> },
    ...(status === "all" ? [{ title: "Status", dataIndex: "status", render: (value) => STATUS[value] || <Pill>{value}</Pill> }] : []),
    { title: "", key: "actions", align: "right", render: (_, row) => actions(row) },
  ];

  const row = acting?.row;
  const targetName = row?.target?.name || "this member";
  const removeOptions = row
    ? [
        row.messageId && { value: "message", label: "The reported chat message" },
        { value: "photo", label: "A photo" },
        { value: "about", label: "The “About me” text" },
        { value: "prompts", label: "Their profile prompts (answers)" },
      ].filter(Boolean)
    : [];
  const modalText = {
    dismiss: { title: "Dismiss this report", ok: "Dismiss", text: "Nothing breaks the rules. The report is closed; nobody is told." },
    remove: { title: `Remove content of ${targetName}`, ok: "Remove", text: "The content is deleted at once and cannot be brought back." },
    suspend: { title: `Suspend ${targetName}`, ok: "Suspend member", text: "The profile is hidden from everyone and the member can no longer use the site or the app, the same as taking away verification." },
  }[acting?.kind || "dismiss"];

  return (
    <Page title="Reports" subtitle={`Members report profiles, photos and messages. Answer every report within ${DUE_HOURS} hours.`} error={error} onRetry={reload}>
      <div className="filter-bar">
        <Segmented
          value={status}
          onChange={(next) => change({ status: next })}
          options={TABS.map(([value, label]) => ({ value, label: counts[value] !== undefined ? `${label} (${Number(counts[value]).toLocaleString("en-IN")})` : label }))}
        />
      </div>
      <DataTable
        rowKey="id"
        columns={columns}
        rows={data?.items}
        total={data?.total}
        loading={loading}
        page={page}
        limit={limit}
        onPage={setPage}
        empty={isWaiting({ status }) ? "No reports waiting. New ones show here." : `No ${status === "all" ? "" : `${status} `}reports.`}
        renderCard={(item) => (
          <>
            <div className="list-card-top">
              {memberCell(item.target, "Reported")}
              {STATUS[item.status]}
            </div>
            <What row={item} />
            <div className="list-card-lines">
              <span className="muted small">By {item.reporter?.name || "a deleted member"}</span>
              <Age row={item} />
            </div>
            {isWaiting(item) && <div className="list-card-actions">{actions(item)}</div>}
          </>
        )}
      />

      <Modal
        title={modalText.title}
        open={acting !== null}
        onCancel={() => setActing(null)}
        onOk={form.submit}
        okText={modalText.ok}
        okButtonProps={{ danger: acting?.kind !== "dismiss" }}
        confirmLoading={busy}
        forceRender
      >
        <p className="muted">{modalText.text}</p>
        <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
          {acting?.kind === "remove" && (
            <Form.Item name="what" label="Remove" rules={[{ required: true, message: "Choose what to remove." }]}>
              <Radio.Group className="report-remove-options" options={removeOptions} />
            </Form.Item>
          )}
          {acting?.kind === "remove" && what === "photo" && (
            <Form.Item name="photoId" label="Which photo" rules={[{ required: true, message: "Choose the photo to remove." }]}>
              <PhotoPicker memberId={row?.target?.id} />
            </Form.Item>
          )}
          <Form.Item name="note" label="Note for the team (optional)" style={{ marginBottom: 0 }}>
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={300} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </Page>
  );
}
