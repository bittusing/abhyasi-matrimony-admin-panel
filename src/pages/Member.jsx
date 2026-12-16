import { useState } from "react";
import { App, Button, Card, Descriptions, Form, Image, Input, Modal, Select, Skeleton, Space, Table, Tag } from "antd";
import { ArrowLeftOutlined, DeleteOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";
import { admin, BACKEND, photoUrl } from "../api";
import Page from "../components/Page";
import { passwordRules } from "../components/passwordRules";
import useAction from "../components/useAction";
import { formatDate, formatMoney, formatTime, phoneOf, profileCode, statusOf } from "../format";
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
  familyBasedOutOf: "Family based in",
  openToPets: "Open to pets",
  ownAHouse: "Owns a house",
  ownACar: "Owns a car",
};
/** motherTongue -> Mother tongue */
const titleOf = (key) => {
  const words = key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return fieldTitles[key] || words.charAt(0).toUpperCase() + words.slice(1);
};
const filled = (section) =>
  Object.entries(section || {}).filter(([, value]) => ["string", "number"].includes(typeof value) && value !== "" && value !== "Not filled");

const Details = ({ title, rows }) =>
  rows.length > 0 && (
    <Card title={title} size="small">
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={rows.map(([label, value]) => ({ key: label, label, children: value || "–" }))}
      />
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
        <Form.Item name="phoneNumber" label="Mobile number" extra="The member logs in with this number." rules={[{ required: true, pattern: /^\d{5,15}$/, message: "Digits only, without the country code." }]}>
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
      <p>No payment is taken. If a plan is already running, the new one is added to it.</p>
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
  { title: "Status", dataIndex: "order_status", render: (status) => <Tag color={status === "PAID" ? "green" : "default"}>{status}</Tag> },
];

export default function Member() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { modal } = App.useApp();
  const { data, error, reload } = useLoad(`members/${id}`);
  const { run, busy } = useAction();
  const [dialog, setDialog] = useState(null);

  const back = (
    <Button type="text" icon={<ArrowLeftOutlined />} aria-label="Back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/members"))} />
  );
  if (!data) {
    return (
      <Page title={<>{back} Member</>} error={error} onRetry={reload}>
        {!error && <Skeleton active avatar paragraph={{ rows: 12 }} />}
      </Page>
    );
  }

  const { member, sections, srcm, membership, activity, payments } = data;
  const status = statusOf(member);
  const act = async (task) => (await run(task)) && reload();
  const post = (action) => () => admin.post(`members/${id}/${action}`);
  const dialogProps = (name) => ({ member, open: dialog === name, onClose: () => setDialog(null), onSaved: reload });

  const askDelete = () => {
    let reason = "";
    modal.confirm({
      title: `Delete ${member.name} forever?`,
      content: (
        <>
          <p>The profile, photos, interests and chats are removed. This cannot be undone.</p>
          <Input placeholder="Reason (optional, kept in the list of deleted members)" onChange={(event) => (reason = event.target.value)} />
        </>
      ),
      okText: "Delete member",
      okButtonProps: { danger: true },
      onOk: async () => {
        if (await run(() => admin.delete(`members/${id}`, { reason }))) navigate("/members", { replace: true });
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

  return (
    <Page
      title={
        <Space wrap>
          {back}
          {member.name || "No name"}
          <Tag color={status.color}>{status.text}</Tag>
          {member.kycStatus === "verified" && <Tag color="blue">Aadhaar verified</Tag>}
          {membership && <Tag color="gold">{membership.planName}</Tag>}
        </Space>
      }
      error={error}
      onRetry={reload}
      extra={
        member.isVerified ? (
          <Button
            loading={busy}
            onClick={() =>
              modal.confirm({
                title: "Hide this profile?",
                content: `Nobody will see ${member.name}, and ${member.name} cannot use the site until you verify the profile again.`,
                okText: "Hide profile",
                onOk: () => act(post("unverify")),
              })
            }
          >
            Hide profile
          </Button>
        ) : (
          <Button
            type="primary"
            loading={busy}
            onClick={() =>
              status.step
                ? modal.confirm({
                    title: "Verify an incomplete profile?",
                    content: `${member.name} has stopped at "${status.step}". Other members will see a profile with missing details.`,
                    okText: "Verify anyway",
                    onOk: () => act(post("verify")),
                  })
                : act(post("verify"))
            }
          >
            Verify member
          </Button>
        )
      }
    >
      <div className="two-columns">
        <div className="stack">
          <Card title={`Photos (${member.profilePic?.length || 0})`} size="small">
            {member.profilePic?.length ? (
              <Image.PreviewGroup>
                <div className="photos">
                  {member.profilePic.map((photo) => (
                    <div key={photo.id} className="photo">
                      <Image
                        src={photoUrl(id, photo.id, 480)}
                        preview={{ src: photoUrl(id, photo.id, 960) }}
                        alt={photo.primary ? "Main photo" : "Photo"}
                        width={132}
                        height={168}
                        style={{ objectFit: "cover", borderRadius: 8 }}
                      />
                      <Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete photo" onClick={() => askPhotoDelete(photo.id)} />
                    </div>
                  ))}
                </div>
              </Image.PreviewGroup>
            ) : (
              "No photos uploaded."
            )}
          </Card>
          {member.description && (
            <Card title="Introduction" size="small" style={{ whiteSpace: "pre-line" }}>
              {member.description}
            </Card>
          )}
          {Object.entries(sectionTitles).map(([key, title]) => (
            <Details key={key} title={title} rows={filled(sections[key]).map(([name, value]) => [titleOf(name), value])} />
          ))}
          {payments.length > 0 && (
            <Card title="Plans and payments" size="small">
              <Table rowKey={(row) => row._id || row.order_id} columns={paymentColumns} dataSource={payments} pagination={false} size="small" scroll={{ x: "max-content" }} />
            </Card>
          )}
        </div>

        <div className="stack">
          <Card title="Heartfulness ID" size="small">
            {srcm ? (
              <>
                {srcm.fileUrl && (
                  <Image src={`${BACKEND}${srcm.fileUrl}`} alt="Uploaded ID proof" style={{ maxHeight: 260, objectFit: "contain" }} width="100%" />
                )}
                <Descriptions
                  size="small"
                  column={1}
                  style={{ marginTop: 12 }}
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
              </>
            ) : (
              "Not submitted yet."
            )}
          </Card>
          {member.kyc && (
            <Card title="Aadhaar details" size="small">
              <Descriptions
                size="small"
                column={1}
                items={[
                  ["Name", member.kyc.name],
                  ["Date of birth", member.kyc.dateOfBirth],
                  ["Gender", member.kyc.gender],
                  ["Address", member.kyc.address],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => ({ key: label, label, children: value }))}
              />
            </Card>
          )}
          <Card
            title="Account"
            size="small"
            extra={
              <Button size="small" onClick={() => setDialog("edit")}>
                Edit
              </Button>
            }
          >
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
                ["Last active", formatTime(member.lastActiveAt)],
                ["Form stopped at", status.step],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => ({ key: label, label, children: value }))}
            />
            <Button block onClick={() => setDialog("password")} style={{ marginTop: 12 }}>
              Set a new password
            </Button>
          </Card>
          <Card title="Plan" size="small">
            {membership ? (
              <>
                <p style={{ marginTop: 0 }}>
                  <b>{membership.planName}</b>, {membership.daysLeft} days left (till {formatDate(membership.memberShipExpiryDate)})
                </p>
                {membership.benefits
                  .filter(({ type }) => type === "count")
                  .map(({ key, label, remaining, total }) => (
                    <p key={key}>
                      {label}: {remaining} of {total} left
                    </p>
                  ))}
              </>
            ) : (
              <p style={{ marginTop: 0 }}>No running plan.</p>
            )}
            <Space wrap>
              <Button onClick={() => setDialog("plan")}>Give a plan</Button>
              {membership && (
                <Button
                  danger
                  onClick={() =>
                    modal.confirm({ title: "End this plan now?", content: "The remaining days and contact views are lost.", okText: "End plan", okButtonProps: { danger: true }, onOk: () => act(post("endMembership")) })
                  }
                >
                  End plan
                </Button>
              )}
            </Space>
          </Card>
          <Card title="Activity" size="small">
            <Descriptions
              size="small"
              column={1}
              items={[
                ["Interests sent", activity.sent],
                ["Interests received", activity.received],
                ["Accepted", activity.accepted],
                ["Contacts opened", activity.unlocked],
                ["Profile visitors", activity.visitors],
              ].map(([label, value]) => ({ key: label, label, children: value }))}
            />
          </Card>
          <Button danger icon={<DeleteOutlined />} onClick={askDelete}>
            Delete member
          </Button>
        </div>
      </div>
      <EditMember {...dialogProps("edit")} />
      <NewPassword {...dialogProps("password")} />
      {dialog === "plan" && <GivePlan {...dialogProps("plan")} />}
    </Page>
  );
}
