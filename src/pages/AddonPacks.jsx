import { useState } from "react";
import { Alert, Button, Col, Form, Input, InputNumber, Modal, Popconfirm, Row, Segmented, Select, Switch } from "antd";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { admin } from "../api";
import { MemberLink, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useListParams from "../components/useListParams";
import { formatMoney, formatTime } from "../format";
import useLoad from "../useLoad";

/** Kinds of add-on members can buy. More kinds (such as donations) can be added here. */
const TYPES = { kundli: "Kundli Milan", spotlight: "Spotlight", superInterest: "Super Interests" };
const typeLabel = (type) => TYPES[type] || String(type || "–").replace(/^\w/, (first) => first.toUpperCase());

const PURCHASE_STATUS = {
  paid: ["Paid", "good"],
  created: ["Not completed", "neutral"],
  failed: ["Failed", "critical"],
};
const PurchaseStatus = ({ status }) => {
  const [label, tone] = PURCHASE_STATUS[status] || [status || "–", "neutral"];
  return <Pill tone={tone}>{label}</Pill>;
};

const rupees = (amount) => formatMoney(amount || 0, "INR");
const usd = (amount) => formatMoney(amount || 0, "USD");
const NEW_PACK = { type: "spotlight", quantity: 1, price: 99, priceUsd: null, description: "", sortOrder: 0, active: true };

/** Rupees for members in India, dollars for members abroad. */
const Price = ({ price, priceUsd, quantity }) => (
  <div style={{ textAlign: "right" }}>
    <b className="nowrap">{rupees(price)}</b>
    {quantity > 1 && <div className="muted small nowrap">{rupees(Math.round(price / quantity))} each</div>}
    <div className="nowrap" style={{ marginTop: 2 }}>
      {priceUsd > 0 ? <b>{usd(priceUsd)}</b> : <span className="faint small">No $ price</span>}
    </div>
  </div>
);

/** Mini packs members buy on their own, without a plan (Kundli Milan, Spotlight, Super Interests), and who bought them. */
export default function AddonPacks() {
  const { data, error, loading, reload } = useLoad("addonPacks");
  const packs = data?.packs || [];
  const { run, busy } = useAction();
  const [saving, setSaving] = useState(null);
  // null: form closed, {}: new pack, otherwise the pack being edited
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const { values, page, limit, change, setPage } = useListParams({ limit: 20, status: "all" });
  const purchases = useLoad("addonPurchases", { page, limit, status: values.status === "all" ? undefined : values.status });

  const openForm = (pack) => {
    form.resetFields();
    form.setFieldsValue(pack._id ? pack : NEW_PACK);
    setEditing(pack);
  };

  const submit = async (fields) => {
    const body = { ...fields, description: fields.description || "" };
    if (!(await run(() => (editing._id ? admin.patch(`addonPacks/${editing._id}`, body) : admin.post("addonPacks", body))))) return;
    setEditing(null);
    reload();
  };

  const setActive = async (pack, active) => {
    setSaving(pack._id);
    if (await run(() => admin.patch(`addonPacks/${pack._id}`, { active }))) reload();
    setSaving(null);
  };

  const onSale = (pack) =>
    pack.active ? (
      <Popconfirm title="Stop selling this pack?" description="Members will no longer see it. Past purchases stay." okText="Switch off" onConfirm={() => setActive(pack, false)}>
        <Switch checked loading={saving === pack._id} aria-label={`${pack.title} is on sale`} />
      </Popconfirm>
    ) : (
      <Switch checked={false} loading={saving === pack._id} onChange={() => setActive(pack, true)} aria-label={`${pack.title} is switched off`} />
    );

  const editButton = (pack) => (
    <Button size="small" icon={<EditOutlined />} onClick={() => openForm(pack)}>
      Edit
    </Button>
  );

  const packColumns = [
    {
      title: "Pack",
      dataIndex: "title",
      render: (title, pack) => (
        <>
          <b>{title}</b>
          {pack.description && (
            <div className="muted small" style={{ maxWidth: 380 }}>
              {pack.description}
            </div>
          )}
        </>
      ),
    },
    { title: "Type", dataIndex: "type", render: (type) => <Pill tone="brand">{typeLabel(type)}</Pill> },
    { title: "Quantity", dataIndex: "quantity", align: "right" },
    { title: "Price", dataIndex: "price", align: "right", render: (price, pack) => <Price price={price} priceUsd={pack.priceUsd} quantity={pack.quantity} /> },
    { title: "Position", dataIndex: "sortOrder", align: "right", render: (position) => position ?? 0 },
    { title: "On sale", key: "active", render: (_, pack) => onSale(pack) },
    { title: "Actions", key: "edit", align: "right", render: (_, pack) => editButton(pack) },
  ];

  const purchaseColumns = [
    { title: "Date", render: (_, row) => <span className="nowrap">{formatTime(row.paidAt || row.createdAt)}</span> },
    { title: "Member", render: (_, row) => <MemberLink member={row.member && { ...row.member, _id: row.userId }} withPhone={false} /> },
    {
      title: "Pack",
      dataIndex: "title",
      render: (title, row) => (
        <>
          {title}
          <div className="muted small">{typeLabel(row.type)}</div>
        </>
      ),
    },
    { title: "Qty", dataIndex: "quantity", align: "right" },
    { title: "Amount", dataIndex: "amount", align: "right", render: (amount, row) => <b>{formatMoney(amount || 0, row.currency || "INR")}</b> },
    { title: "Status", dataIndex: "status", render: (status) => <PurchaseStatus status={status} /> },
    {
      title: "Razorpay",
      render: (_, row) => (
        <div className="muted small">
          <div>{row.orderId || "–"}</div>
          {row.paymentId && <div>{row.paymentId}</div>}
        </div>
      ),
    },
  ];

  return (
    <Page
      title="Mini packs"
      subtitle="Kundli Milan, Spotlight and Super Interest packs members can buy without a plan. Members in India pay in ₹, members abroad in $. Paid purchases also show in Payments."
      error={error}
      onRetry={reload}
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm({})}>
          Add pack
        </Button>
      }
    >
      <div className="section-label">Packs</div>
      <DataTable
        columns={packColumns}
        rows={data && packs}
        total={packs.length}
        loading={loading}
        page={1}
        limit={100}
        onPage={() => {}}
        pagination={false}
        empty="No packs yet. Add one to start selling mini packs."
        renderCard={(pack) => (
          <>
            <div className="list-card-top">
              <div>
                <b>{pack.title}</b>
                <div className="muted small">
                  {pack.quantity} × {typeLabel(pack.type)}
                </div>
              </div>
              <Price price={pack.price} priceUsd={pack.priceUsd} quantity={pack.quantity} />
            </div>
            {pack.description && <div className="list-card-lines">{pack.description}</div>}
            <div className="list-card-actions">
              <span className="list-card-switch">
                {onSale(pack)} {pack.active ? "On sale" : "Switched off"}
              </span>
              {editButton(pack)}
            </div>
          </>
        )}
      />

      <div className="section-label" style={{ marginTop: 28 }}>
        Purchases
      </div>
      {purchases.error && <Alert type="error" showIcon message={purchases.error} style={{ marginBottom: 12 }} action={<Button onClick={purchases.reload}>Try again</Button>} />}
      <div className="filter-bar">
        <Segmented
          value={values.status}
          onChange={(status) => change({ status })}
          options={[
            { value: "all", label: "All" },
            { value: "paid", label: "Paid" },
            { value: "created", label: "Not completed" },
            { value: "failed", label: "Failed" },
          ]}
        />
      </div>
      <DataTable
        columns={purchaseColumns}
        rows={purchases.data?.purchases}
        total={purchases.data?.total}
        loading={purchases.loading}
        page={page}
        limit={limit}
        onPage={setPage}
        empty="No purchases here."
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              <MemberLink member={row.member && { ...row.member, _id: row.userId }} withPhone={false} />
              <b>{formatMoney(row.amount || 0, row.currency || "INR")}</b>
            </div>
            <div className="list-card-lines">
              <span>
                {row.title} · <PurchaseStatus status={row.status} />
              </span>
              <span>{formatTime(row.paidAt || row.createdAt)}</span>
            </div>
          </>
        )}
      />

      <Modal
        title={editing?._id ? `Edit ${editing.title}` : "New pack"}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={form.submit}
        okText="Save pack"
        confirmLoading={busy}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item name="type" label="Type" rules={[{ required: true }]}>
                <Select options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={14}>
              <Form.Item name="title" label="Name members see" rules={[{ required: true, whitespace: true, message: "Please give the pack a name." }, { max: 60 }]}>
                <Input maxLength={60} placeholder="For example: 40 Kundli Milan" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="quantity" label="How many" rules={[{ required: true, message: "Required" }]}>
                <InputNumber min={1} max={100} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="price" label="Price in India" rules={[{ required: true, message: "Required" }]}>
                <InputNumber min={1} max={100000} precision={0} prefix="₹" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="priceUsd" label="Price abroad" extra="Empty: not sold abroad.">
                <InputNumber min={0} max={10000} precision={2} prefix="$" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="sortOrder" label="Position" extra="Lower numbers come first.">
                <InputNumber min={0} max={1000} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="description" label="Short description" rules={[{ max: 200 }]}>
                <Input.TextArea rows={2} maxLength={200} showCount placeholder="For example: Be shown to 5x more matches for 24 hrs" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="active" label="On sale" valuePropName="checked" style={{ marginBottom: 0 }}>
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </Page>
  );
}
