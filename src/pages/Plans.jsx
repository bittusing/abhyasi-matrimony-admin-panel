import { useState } from "react";
import { Button, Card, Checkbox, Col, Empty, Form, Input, InputNumber, Modal, Row, Select, Skeleton, Switch, Tag, Typography } from "antd";
import { CheckOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { admin } from "../api";
import { Pill } from "../components/bits";
import Page from "../components/Page";
import useAction from "../components/useAction";
import { formatMoney } from "../format";
import useLoad from "../useLoad";

const NEW_PLAN = {
  currency: "INR",
  duration: 1,
  membershipAmount: 0,
  sortOrder: 0,
  isActive: true,
  isPopular: false,
};

const featureLabel = (feature) => (
  <span>
    {feature.label} {!feature.ready && <Tag>Coming soon</Tag>}
  </span>
);
const months = (count) => `${count} ${count === 1 ? "month" : "months"}`;

function PlanCard({ plan, counts, flags, onEdit }) {
  const included = [
    ...counts.filter((feature) => feature.ready && plan.counts?.[feature.key] > 0).map((feature) => `${plan.counts[feature.key]} ${feature.label}`),
    ...flags.filter((feature) => feature.ready && plan.flags?.[feature.key]).map((feature) => feature.label),
  ];
  return (
    <div className={`plan-card${plan.isPopular ? " popular" : ""}${plan.isActive ? "" : " off-sale"}`}>
      <div className="plan-top">
        <div>
          <div className="plan-name">{plan.planName}</div>
          <div className="muted small">{plan.currency === "INR" ? "Members in India" : "Members abroad"}</div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {plan.isPopular && <Tag color="gold">Most popular</Tag>}
          <Pill tone={plan.isActive ? "good" : "neutral"}>{plan.isActive ? "On sale" : "Hidden"}</Pill>
        </div>
      </div>
      <div className="plan-price">
        {formatMoney(plan.membershipAmount, plan.currency)} <small>for {months(plan.duration)}</small>
      </div>
      <ul className="plan-features">
        {included.length ? (
          included.map((text) => (
            <li key={text}>
              <CheckOutlined />
              <span>{text}</span>
            </li>
          ))
        ) : (
          <li className="faint">No features chosen</li>
        )}
      </ul>
      <div className="plan-foot">
        <span className="faint small">Position {plan.sortOrder ?? 0}</span>
        <Button icon={<EditOutlined />} onClick={() => onEdit(plan)}>
          Edit
        </Button>
      </div>
    </div>
  );
}

export default function Plans() {
  const { data, error, loading, reload } = useLoad("plans");
  const { plans = [], features = [] } = data || {};
  const { run, busy } = useAction();
  // null: form closed, {}: new plan, otherwise the plan being edited
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const openForm = (plan) => {
    form.resetFields();
    form.setFieldsValue(plan._id ? plan : NEW_PLAN);
    setEditing(plan);
  };

  const submit = async (values) => {
    if (!(await run(() => admin.post(editing._id ? `plans/${editing._id}` : "plans", values)))) return;
    setEditing(null);
    reload();
  };

  const counts = features.filter((feature) => feature.type === "count");
  const flags = features.filter((feature) => feature.type === "flag");
  const groups = [
    ["INR", "Plans for members in India"],
    ["USD", "Plans for members abroad"],
  ].map(([currency, title]) => ({ currency, title, list: plans.filter((plan) => plan.currency === currency) }));

  return (
    <Page
      title="Membership plans"
      subtitle="What each plan costs and includes. Members see plans that are on sale, in the order of their position."
      error={error}
      onRetry={reload}
      extra={
        <Button type="primary" icon={<PlusOutlined />} disabled={!features.length} onClick={() => openForm({})}>
          New plan
        </Button>
      }
    >
      {!data && loading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : !plans.length ? (
        <Card className="panel">
          <Empty description="No plans yet" />
        </Card>
      ) : (
        <div className="stack">
          {groups
            .filter(({ list }) => list.length)
            .map(({ currency, title, list }) => (
              <div key={currency}>
                <div className="section-label">{title}</div>
                <div className="plan-grid">
                  {list.map((plan) => (
                    <PlanCard key={plan._id} plan={plan} counts={counts} flags={flags} onEdit={openForm} />
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}

      <Modal
        title={editing?._id ? `Edit ${editing.planName}` : "New plan"}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={form.submit}
        okText="Save plan"
        confirmLoading={busy}
        width={760}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="planName" label="Plan name" rules={[{ required: true, whitespace: true, max: 40 }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="duration" label="Duration (months)" rules={[{ required: true }]}>
                <InputNumber min={1} max={60} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="currency" label="Currency" extra="Members in India see INR plans, everyone else sees USD plans.">
                <Select options={[{ value: "INR" }, { value: "USD" }]} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="membershipAmount" label="Price" extra="0 makes the plan free: it starts without a payment." rules={[{ required: true }]}>
                <InputNumber min={0} max={1000000} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          <Typography.Title level={5}>Number of uses</Typography.Title>
          <Row gutter={16}>
            {counts.map((feature) => (
              <Col xs={12} sm={8} key={feature.key}>
                <Form.Item name={["counts", feature.key]} label={featureLabel(feature)} initialValue={0}>
                  <InputNumber min={0} max={100000} precision={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
            ))}
          </Row>

          <Typography.Title level={5}>Included features</Typography.Title>
          <Row gutter={16}>
            {flags.map((feature) => (
              <Col xs={24} sm={12} key={feature.key}>
                <Form.Item name={["flags", feature.key]} valuePropName="checked" style={{ marginBottom: 8 }}>
                  <Checkbox>{featureLabel(feature)}</Checkbox>
                </Form.Item>
              </Col>
            ))}
          </Row>
          <Typography.Paragraph type="secondary">Members do not see features marked "Coming soon" until they are ready.</Typography.Paragraph>

          <Row gutter={16}>
            <Col xs={12} sm={8}>
              <Form.Item name="isActive" label="On sale" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="isPopular" label='Show as "Most popular"' valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="sortOrder" label="Position in the list" extra="Lower numbers come first.">
                <InputNumber min={0} max={1000} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </Page>
  );
}
