import { useEffect, useState } from "react";
import { Avatar, Button, Input, Select, Table, Tag } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { download, photoUrl } from "../api";
import Page from "../components/Page";
import useAction from "../components/useAction";
import { ageOf, formatDate, phoneOf, profileCode, statusOf } from "../format";
import useLoad from "../useLoad";

const filters = [
  {
    name: "status",
    any: "Any status",
    options: [
      { value: "pending", label: "Waiting for you" },
      { value: "verified", label: "Verified" },
      { value: "incomplete", label: "Form incomplete" },
    ],
  },
  { name: "gender", any: "Men and women", options: [{ value: "M", label: "Men" }, { value: "F", label: "Women" }] },
  { name: "plan", any: "With or without plan", options: [{ value: "active", label: "Running plan" }, { value: "none", label: "No plan" }] },
  { name: "kyc", any: "Aadhaar: any", options: [{ value: "verified", label: "Aadhaar verified" }, { value: "pending", label: "Aadhaar not verified" }] },
];
const sorts = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "active", label: "Last active first" },
  { value: "name", label: "Name A to Z" },
];

const columns = [
  {
    title: "Member",
    render: (_, { _id, name, heartsId, photoId }) => (
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Avatar size={44} shape="square" src={photoId && photoUrl(_id, photoId, 160)} style={{ flexShrink: 0 }}>
          {(name || "?").charAt(0).toUpperCase()}
        </Avatar>
        <div>
          <Link to={`/members/${_id}`} onClick={(event) => event.stopPropagation()}>
            {name || "No name"}
          </Link>
          <div style={{ color: "#5b6372", fontSize: 13 }}>{profileCode(heartsId)}</div>
        </div>
      </div>
    ),
  },
  {
    title: "Details",
    responsive: ["md"],
    render: (_, { gender, dob, labels }) => (
      <>
        {[{ M: "Male", F: "Female" }[gender], ageOf(dob) && `${ageOf(dob)} years`].filter(Boolean).join(", ") || "–"}
        <div style={{ color: "#5b6372", fontSize: 13 }}>{[labels.city, labels.occupation].filter(Boolean).join(" · ")}</div>
      </>
    ),
  },
  {
    title: "Contact",
    render: (_, member) => (
      <>
        {phoneOf(member)}
        <div style={{ color: "#5b6372", fontSize: 13, wordBreak: "break-all" }}>{member.email}</div>
      </>
    ),
  },
  {
    title: "Status",
    render: (_, member) => {
      const { color, text, step } = statusOf(member);
      return (
        <>
          <Tag color={color}>{text}</Tag>
          {step && <div style={{ color: "#5b6372", fontSize: 13 }}>at {step}</div>}
        </>
      );
    },
  },
  {
    title: "Plan",
    responsive: ["lg"],
    render: (_, { hasPlan, planName, memberShipExpiryDate }) =>
      hasPlan ? (
        <>
          {planName}
          <div style={{ color: "#5b6372", fontSize: 13 }}>till {formatDate(memberShipExpiryDate)}</div>
        </>
      ) : (
        "–"
      ),
  },
  { title: "Joined", dataIndex: "createdAt", responsive: ["lg"], render: formatDate },
];

export default function Members() {
  const navigate = useNavigate();
  // Kept in the address, so that coming back from a member shows the same list
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(params);
  const { data, error, loading, reload } = useLoad("members", { limit: 20, ...values });
  const { run, busy } = useAction();
  const [search, setSearch] = useState(values.q || "");

  const change = (changes) => {
    const next = Object.entries({ ...values, page: undefined, ...changes }).filter(([, value]) => value);
    setParams(Object.fromEntries(next), { replace: true });
  };

  useEffect(() => {
    if (search.trim() === (values.q || "")) return undefined;
    const timer = setTimeout(() => change({ q: search.trim() }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const exportList = () =>
    run(async () => {
      const { page, ...chosen } = values;
      await download("members/export", chosen, `abhyasi-members-${new Date().toLocaleDateString("en-CA")}.csv`);
      return { message: "The file is in your downloads." };
    });

  return (
    <Page
      title="Members"
      error={error}
      onRetry={reload}
      extra={
        <Button icon={<DownloadOutlined />} loading={busy} disabled={!data?.total} onClick={exportList}>
          Download list (CSV)
        </Button>
      }
    >
      <div className="filters">
        <Input.Search allowClear placeholder="Name, phone, email or profile ID" value={search} onChange={(event) => setSearch(event.target.value)} style={{ width: 290 }} />
        {filters.map(({ name, any, options }) => (
          <Select
            key={name}
            aria-label={any}
            value={values[name] || ""}
            onChange={(value) => change({ [name]: value })}
            options={[{ value: "", label: any }, ...options]}
            style={{ width: 180 }}
          />
        ))}
        <Select aria-label="Order" value={values.sort || "newest"} onChange={(sort) => change({ sort })} options={sorts} style={{ width: 170 }} />
      </div>
      <Table
        rowKey="_id"
        columns={columns}
        dataSource={data?.members}
        loading={loading}
        rowClassName="row-link"
        onRow={({ _id }) => ({ onClick: () => navigate(`/members/${_id}`) })}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: "No member matches these filters." }}
        pagination={{
          current: Number(values.page) || 1,
          pageSize: 20,
          total: data?.total,
          showSizeChanger: false,
          showTotal: (total) => `${total.toLocaleString("en-IN")} ${total === 1 ? "member" : "members"}`,
          onChange: (page) => change({ page: String(page) }),
        }}
      />
    </Page>
  );
}
