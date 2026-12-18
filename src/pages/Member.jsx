import { useState } from "react";
import { App, Avatar, Button, Card, Descriptions, Dropdown, Empty, Form, Image, Input, Modal, Progress, Select, Skeleton, Table, Tabs, Tag, Tooltip } from "antd";
import {
  CheckOutlined,
  CrownOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  FileTextOutlined,
  KeyOutlined,
  MoreOutlined,
  StopOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { admin, BACKEND, photoUrl } from "../api";
import { Pill, StatusTag } from "../components/bits";
import Page from "../components/Page";
import { passwordRules } from "../components/passwordRules";
import useAction from "../components/useAction";
import { refreshCounts } from "../components/useCounts";
import { ageOf, formatDate, formatMoney, formatTime, genderOf, initialOf, phoneOf, profileCode, statusOf, timeAgo } from "../format";
import useLoad from "../useLoad";

const sectionTitles = {
  basic: "Basic details",
  critical: "Birth and marriage",
  about: "About",
  education: "Education",
  career: "Career",
  family: "Family",
  kundali: "Horoscope",
  lifeStyleData: "Lifestyle",
};
const fieldTitles = {
  cast: "Caste",
  dob: "Date of birth",
  employed_in: "Employed in",
  aboutYourself: "About",
  hivPositive: "HIV positive",
  othersUGDegree: "Other degree",
  otherUGDegree: "Other degree",
  familyBasedOutOf: "Family based in",
  openToPets: "Open to pets",
  ownAHouse: "Owns a house",
  ownACar: "Owns a car",
};
const HIDDEN = new Set(["_id", "__v", "clientID", "createdAt", "updatedAt", "description"]);

/** motherTongue -> Mother tongue */
const titleOf = (key) => {
  const words = key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return fieldTitles[key] || words.charAt(0).toUpperCase() + words.slice(1);
};
const readable = (value) => {
  if (Array.isArray(value)) return value.map(readable).filter(Boolean).join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value !== "string" || value === "Not filled") return "";
  return /^[a-z0-9]+(_[a-z0-9]+)+$/.test(value) ? value.replace(/_/g, " ").replace(/^\w/, (first) => first.toUpperCase()) : value;
};
const filled = (section) =>
  Object.entries(section || {})
    .filter(([key]) => !HIDDEN.has(key))
    .map(([key, value]) => [titleOf(key), readable(value)])
    .filter(([, value]) => value);

const Details = ({ title, rows, columns = { xs: 1, sm: 1, md: 2, lg: 2, xl: 2, xxl: 3 } }) =>
  rows.length > 0 && (
    <Card className="panel" title={title} size="small">
      <Descriptions size="small" column={columns} items={rows.map(([label, value]) => ({ key: label, label, children: value || "–" }))} />
    </Card>
  );

const EditMember = ({ member, open, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const { run, busy } = useAction();
  const save = async (values) => {
    if (!(await run(() => admin.patch(`members/${member._id}`, values)))) return;
    onClose();
    onSaved();
  };
  return (
    <Modal title="Edit account" open={open} onCancel={onClose} onOk={form.submit} okText="Save" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical" initialValues={member} preserve={false} onFinish={save}>
        <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={80} />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}>
          <Input />
        </Form.Item>
        <Form.Item
          name="phoneNumber"
          label="Mobile number"
          extra="The member logs in with this number."
          rules={[{ required: true, pattern: /^\d{5,15}$/, message: "Digits only, without the country code." }]}
        >
          <Input inputMode="numeric" addonBefore={member.countryCode} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

const NewPassword = ({ member, open, onClose }) => {
  const [form] = Form.useForm();
  const { run, busy } = useAction();
  const save = async (values) => {
    if (await run(() => admin.post(`members/${member._id}/password`, values))) onClose();
  };
  return (
    <Modal title={`New password for ${member.name}`} open={open} onCancel={onClose} onOk={form.submit} okText="Save password" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical" preserve={false} onFinish={save}>
        <Form.Item name="password" label="New password" rules={passwordRules} extra="The old password stops working. Tell the member the new one.">
          <Input autoComplete="off" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

const GivePlan = ({ member, open, onClose, onSaved }) => {
  const { data } = useLoad("plans");
  const [plan, setPlan] = useState(null);
  const { run, busy } = useAction();
  const currency = member.countryCode === "+91" ? "INR" : "USD";
  const save = async () => {
    if (!(await run(() => admin.post("grantMembership", { user_id: member._id, membership_id: plan })))) return;
    onClose();
    onSaved();
  };
  return (
    <Modal title={`Give ${member.name} a plan`} open={open} onCancel={onClose} onOk={save} okText="Give plan" okButtonProps={{ disabled: !plan }} confirmLoading={busy}>
      <p className="muted">No payment is taken. If a plan is already running, the new one is added to it.</p>
      <Select
        placeholder="Choose a plan"
        value={plan}
        onChange={setPlan}
        style={{ width: "100%" }}
        options={data?.plans
          .filter((each) => each.currency === currency)
          .map((each) => ({ value: each._id, label: `${each.planName} (${each.duration} ${each.duration === 1 ? "month" : "months"})${each.isActive ? "" : ", hidden"}` }))}
      />
    </Modal>
  );
};

const paymentColumns = [
  { title: "Date", dataIndex: "timeStamp", render: formatTime },
  { title: "Plan", dataIndex: ["notes", "plan_name"], render: (name) => name || "–" },
  { title: "Amount", render: (_, { order_amount, order_currency }) => formatMoney(order_amount || 0, order_currency) },
  {
    title: "Status",
    render: (_, { order_status, gateway_type }) =>
      gateway_type === "FREE" ? <Pill tone="brand">Free plan</Pill> : <Pill tone={order_status === "PAID" ? "good" : order_status === "FAILED" ? "critical" : "neutral"}>{order_status || "Not completed"}</Pill>,
  },
];

export default function Member() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { modal } = App.useApp();
  const { data, error, reload } = useLoad(`members/${id}`);
  const { run, busy } = useAction();
  const [dialog, setDialog] = useState(null);
  const tab = params.get("tab") || "overview";

  if (!data) {
    return (
      <Page title="Member" back="/members" error={error} onRetry={reload}>
        {!error && <Skeleton active avatar paragraph={{ rows: 12 }} />}
      </Page>
    );
  }

  const { member, sections, srcm, preference, membership, activity, payments } = data;
  const status = statusOf(member);
  const photos = member.profilePic || [];
  const mainPhoto = photos.find((photo) => photo.primary) || photos[0];
  const age = ageOf(sections.critical?.dob);
  const place = [sections.basic?.city, sections.basic?.state, sections.basic?.country].filter(Boolean).join(", ");
  const spotlight = member.spotlightUntil && new Date(member.spotlightUntil) > new Date();
  const act = async (task) => {
    if (await run(task)) {
      reload();
      refreshCounts();
    }
  };
  const post = (action) => () => admin.post(`members/${id}/${action}`);
  const dialogProps = (name) => ({ member: { ...member, _id: id }, open: dialog === name, onClose: () => setDialog(null), onSaved: reload });

  const verify = () =>
    status.step
      ? modal.confirm({
          title: "Verify an incomplete profile?",
          content: `${member.name} has stopped at "${status.step}". Other members will see a profile with missing details.`,
          okText: "Verify anyway",
          onOk: () => act(post("verify")),
        })
      : act(post("verify"));
  const hide = () =>
    modal.confirm({
      title: "Hide this profile?",
      content: `Nobody will see ${member.name}, and ${member.name} cannot use the site until you verify the profile again.`,
      okText: "Hide profile",
      onOk: () => act(post("unverify")),
    });
  const endPlan = () =>
    modal.confirm({
      title: "End this plan now?",
      content: "The remaining days and contact views are lost.",
      okText: "End plan",
      okButtonProps: { danger: true },
      onOk: () => act(post("endMembership")),
    });
  const askDelete = () => {
    let reason = "";
    modal.confirm({
      title: `Delete ${member.name} forever?`,
      content: (
        <>
          <p>The profile, photos, interests and chats are removed. This cannot be undone.</p>
          <Input placeholder="Reason (kept in the list of deleted members)" onChange={(event) => (reason = event.target.value)} />
        </>
      ),
      okText: "Delete member",
      okButtonProps: { danger: true },
      onOk: async () => {
        if (await run(() => admin.delete(`members/${id}`, { reason }))) {
          refreshCounts();
          navigate("/members", { replace: true });
        }
      },
    });
  };
  const askPhotoDelete = (photoId) =>
    modal.confirm({
      title: "Delete this photo?",
      content: "The member can upload another one.",
      okText: "Delete photo",
      okButtonProps: { danger: true },
      onOk: () => act(() => admin.delete(`members/${id}/photos/${photoId}`)),
    });

  const more = {
    items: [
      { key: "edit", icon: <EditOutlined />, label: "Edit account" },
      { key: "password", icon: <KeyOutlined />, label: "Set a new password" },
      ...(membership ? [{ key: "endPlan", icon: <StopOutlined />, label: "End plan" }] : []),
      ...(member.isVerified ? [{ key: "hide", icon: <EyeInvisibleOutlined />, label: "Hide profile" }] : []),
      { type: "divider" },
      { key: "delete", icon: <DeleteOutlined />, label: "Delete member", danger: true },
    ],
    onClick: ({ key }) => ({ edit: () => setDialog("edit"), password: () => setDialog("password"), endPlan, hide, delete: askDelete })[key](),
  };

  const photoGrid = photos.length ? (
    <Image.PreviewGroup>
      <div className="photo-grid small-tiles">
        {photos.map((photo) => (
          <div key={photo.id} className="photo-tile">
            <Image src={photoUrl(id, photo.id, 480)} preview={{ src: photoUrl(id, photo.id, 1080) }} alt={photo.primary ? "Main photo" : "Photo"} />
            {photo.primary && <span className="photo-badge">Main</span>}
            <div className="photo-actions">
              <Tooltip title="Delete photo">
                <Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete photo" onClick={() => askPhotoDelete(photo.id)} />
              </Tooltip>
            </div>
          </div>
        ))}
      </div>
    </Image.PreviewGroup>
  ) : (
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No photo uploaded" />
  );

  const account = (
    <Card className="panel" title="Account" size="small" extra={<Button size="small" icon={<EditOutlined />} onClick={() => setDialog("edit")}>Edit</Button>}>
      <Descriptions
        size="small"
        column={1}
        items={[
          ["Profile ID", profileCode(member.heartsId)],
          ["Phone", phoneOf(member)],
          ["Email", member.email],
          ["Other phone", member.altMobileNumber],
          ["Landline", member.landline],
          ["Other email", member.alternateEmail],
          ["Registered", `${formatTime(member.createdAt)}${member.source ? ` (${member.source.toLowerCase()})` : ""}`],
          ["Last active", member.lastActiveAt ? `${formatTime(member.lastActiveAt)} (${timeAgo(member.lastActiveAt)})` : "–"],
          ["Form stopped at", status.step],
        ]
          .filter(([, value]) => value)
          .map(([label, value]) => ({ key: label, label, children: value }))}
      />
      <Button block icon={<KeyOutlined />} onClick={() => setDialog("password")} style={{ marginTop: 12 }}>
        Set a new password
      </Button>
    </Card>
  );

  const plan = (
    <Card className="panel" title="Plan" size="small">
      {membership ? (
        <>
          <p style={{ marginTop: 0 }}>
            <b>{membership.planName}</b>
            <span className="muted">
              {" "}
              · {membership.daysLeft} days left, till {formatDate(membership.memberShipExpiryDate)}
            </span>
          </p>
          {membership.benefits
            .filter(({ type }) => type === "count")
            .map(({ key, label, remaining, total }) => (
              <div key={key} className="benefit">
                <div className="benefit-head">
                  <span>{label}</span>
                  <span className="muted">
                    {remaining} of {total} left
                  </span>
                </div>
                <Progress percent={total ? Math.round((remaining / total) * 100) : 0} showInfo={false} size="small" strokeColor="#a31c36" />
              </div>
            ))}
        </>
      ) : (
        <p className="muted" style={{ marginTop: 0 }}>
          No running plan.
        </p>
      )}
      <div className="hero-actions">
        <Button icon={<CrownOutlined />} onClick={() => setDialog("plan")}>
          Give a plan
        </Button>
        {membership && (
          <Button danger onClick={endPlan}>
            End plan
          </Button>
        )}
      </div>
    </Card>
  );

  const tabs = [
    {
      key: "overview",
      label: "Overview",
      children: (
        <div className="grid grid-main">
          <div className="stack">
            {member.description && (
              <Card className="panel" title="Introduction" size="small">
                <div style={{ whiteSpace: "pre-line" }}>{member.description}</div>
              </Card>
            )}
            <Details title="Basic details" rows={[...filled(sections.basic), ...filled(sections.critical)]} />
            <Details title="Education and career" rows={[...filled(sections.education), ...filled(sections.career)]} />
          </div>
          <div className="stack">
            {account}
            {plan}
          </div>
        </div>
      ),
    },
    {
      key: "profile",
      label: "Full profile",
      children: (
        <div className="grid grid-2" style={{ alignItems: "start" }}>
          {Object.entries(sectionTitles).map(([key, title]) => (
            <Details key={key} title={title} rows={filled(sections[key])} columns={1} />
          ))}
        </div>
      ),
    },
    { key: "photos", label: `Photos (${photos.length})`, children: <Card className="panel">{photoGrid}</Card> },
    {
      key: "srcm",
      label: "Heartfulness ID",
      children: (
        <Card className="panel">
          {srcm ? (
            <div className="grid grid-2">
              <div className="id-proof">
                {srcm.fileUrl && !/\.pdf$/i.test(srcm.srcmIdFilename || "") ? (
                  <Image src={`${BACKEND}${srcm.fileUrl}`} alt="Uploaded ID card" style={{ maxHeight: 360, objectFit: "contain" }} />
                ) : srcm.fileUrl ? (
                  <a href={`${BACKEND}${srcm.fileUrl}`} target="_blank" rel="noreferrer">
                    <FileTextOutlined /> Open the ID file
                  </a>
                ) : (
                  <span className="faint">No ID file uploaded</span>
                )}
              </div>
              <Descriptions
                size="small"
                column={1}
                items={[
                  ["ID number", srcm.srcmIdNumber],
                  ["Satsang centre", srcm.satsangCentreName || srcm.satsangCenter],
                  ["Preceptor", srcm.preceptorsName],
                  ["Preceptor's phone", srcm.preceptorsContactNumber],
                  ["Preceptor's email", srcm.preceptorsEmail],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => ({ key: label, label, children: value }))}
              />
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Not submitted yet" />
          )}
          {member.kyc && (
            <Descriptions
              title="Aadhaar details"
              style={{ marginTop: 20 }}
              size="small"
              column={{ xs: 1, sm: 2, md: 2, lg: 2, xl: 2, xxl: 2 }}
              items={[
                ["Name", member.kyc.name],
                ["Date of birth", member.kyc.dateOfBirth],
                ["Gender", member.kyc.gender],
                ["Address", member.kyc.address],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => ({ key: label, label, children: value }))}
            />
          )}
        </Card>
      ),
    },
    {
      key: "preference",
      label: "Partner preference",
      children: filled(preference).length ? (
        <Details title="Looking for" rows={filled(preference)} />
      ) : (
        <Card className="panel">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Not filled yet" />
        </Card>
      ),
    },
    {
      key: "payments",
      label: "Plan and payments",
      children: (
        <div className="grid grid-main">
          <Card className="panel" title="Payments and free plans" size="small">
            <Table
              rowKey={(row) => row._id || row.order_id}
              columns={paymentColumns}
              dataSource={payments}
              pagination={false}
              size="small"
              scroll={{ x: "max-content" }}
              locale={{ emptyText: "No payments yet." }}
            />
          </Card>
          {plan}
        </div>
      ),
    },
  ];

  return (
    <Page title="Member" back="/members" error={error} onRetry={reload}>
      <div className="stack">
        <Card className="panel member-hero">
          <div className="hero-main">
            <Avatar
              className="hero-photo"
              size={96}
              shape="square"
              src={mainPhoto ? photoUrl(id, mainPhoto.id, 320) : undefined}
              onClick={() => setParams({ tab: "photos" }, { replace: true })}
            >
              {initialOf(member.name)}
            </Avatar>
            <div className="hero-text">
              <div className="hero-name">
                <h1>{member.name || "No name"}</h1>
                <StatusTag member={member} />
              </div>
              <div className="hero-facts">
                {[profileCode(member.heartsId), [genderOf(member.gender), age && `${age} years`].filter(Boolean).join(", "), place].filter(Boolean).join(" · ")}
              </div>
              <div className="hero-tags">
                {membership && (
                  <Tag color="gold" icon={<CrownOutlined />}>
                    {membership.planName}, {membership.daysLeft} days left
                  </Tag>
                )}
                {spotlight && (
                  <Tag color="magenta" icon={<ThunderboltOutlined />}>
                    Spotlight till {formatDate(member.spotlightUntil)}
                  </Tag>
                )}
                {member.kycStatus === "verified" && <Tag color="blue">Aadhaar verified</Tag>}
                {member.photoPrivacy && member.photoPrivacy !== "all" && <Tag>Photos: {readable(member.photoPrivacy)}</Tag>}
                {member.lastActiveAt && <Tag>Active {timeAgo(member.lastActiveAt)}</Tag>}
              </div>
            </div>
            <div className="hero-actions">
              {!member.isVerified && (
                <Button type="primary" icon={<CheckOutlined />} loading={busy} onClick={verify}>
                  Verify member
                </Button>
              )}
              <Link to={`/members/${id}/edit`}>
                <Button icon={<EditOutlined />}>Edit profile</Button>
              </Link>
              <Button icon={<CrownOutlined />} onClick={() => setDialog("plan")}>
                Give a plan
              </Button>
              <Dropdown menu={more} trigger={["click"]} placement="bottomRight">
                <Button icon={<MoreOutlined />} aria-label="More actions" />
              </Dropdown>
            </div>
          </div>
          <div className="hero-stats">
            <Link to={`/interests?member=${id}`}>
              <b>{activity.sent}</b>
              <span>Interests sent</span>
            </Link>
            <Link to={`/interests?member=${id}`}>
              <b>{activity.received}</b>
              <span>Interests received</span>
            </Link>
            <Link to={`/interests?member=${id}&status=accept`}>
              <b>{activity.accepted}</b>
              <span>Accepted</span>
            </Link>
            <div>
              <b>{activity.unlocked}</b>
              <span>Contacts opened</span>
            </div>
            <div>
              <b>{activity.visitors}</b>
              <span>Profile visitors</span>
            </div>
          </div>
        </Card>

        <Tabs className="member-tabs" activeKey={tab} onChange={(key) => setParams(key === "overview" ? {} : { tab: key }, { replace: true })} items={tabs} />
      </div>
      <EditMember {...dialogProps("edit")} />
      <NewPassword {...dialogProps("password")} />
      {dialog === "plan" && <GivePlan {...dialogProps("plan")} />}
    </Page>
  );
}
