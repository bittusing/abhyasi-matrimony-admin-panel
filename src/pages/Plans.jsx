import { useState } from "react";
import {
  Button,
  Checkbox,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { admin } from "../api";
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

  const counts = features.filter((f) => f.type === "count");
  const flags = features.filter((f) => f.type === "flag");

  const columns = [
    {
      title: "Plan",
      dataIndex: "planName",
      render: (name, plan) => (
        <>
          <strong>{name}</strong> {plan.isPopular && <Tag color="gold">Popular</Tag>}
        </>
      ),
    },
    {
      title: "Price",
      render: (_, plan) => formatMoney(plan.membershipAmount, plan.currency),
    },
    {
      title: "For",
      dataIndex: "currency",
      render: (currency) => (currency === "INR" ? "Members in India" : "Members abroad"),
    },
    {
      title: "Duration",
      dataIndex: "duration",
      render: (months) => `${months} ${months === 1 ? "month" : "months"}`,
    },
    {
      title: "Includes",
      render: (_, plan) => (
        <>
          {counts
            .filter((f) => f.ready && plan.counts?.[f.key] > 0)
            .map((f) => (
              <Tag key={f.key}>
                {plan.counts[f.key]} {f.label}
              </Tag>
            ))}
          {flags
            .filter((f) => f.ready && plan.flags?.[f.key])
            .map((f) => (
              <Tag key={f.key}>{f.label}</Tag>
            ))}
        </>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      render: (isActive) =>
        isActive ? <Tag color="green">On sale</Tag> : <Tag>Hidden</Tag>,
    },
    {
      title: "",
      render: (_, plan) => (
        <Button icon={<EditOutlined />} onClick={() => openForm(plan)}>
          Edit
        </Button>
      ),
    },
  ];

  return (
    <Page
      title="Membership plans"
      error={error}
      onRetry={reload}
      extra={
        <Button type="primary" icon={<PlusOutlined />} disabled={!features.length} onClick={() => openForm({})}>
          New plan
        </Button>
      }
    >
      <Table rowKey="_id" columns={columns} dataSource={plans} loading={loading} pagination={false} scroll={{ x: "max-content" }} />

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
            <Col span={12}>
              <Form.Item name="planName" label="Plan name" rules={[{ required: true, whitespace: true, max: 40 }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="duration" label="Duration (months)" rules={[{ required: true }]}>
                <InputNumber min={1} max={60} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="currency" label="Currency" extra="Members in India see INR plans, everyone else sees USD plans.">
                <Select options={[{ value: "INR" }, { value: "USD" }]} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="membershipAmount" label="Price" extra="0 makes the plan free: it starts without a payment." rules={[{ required: true }]}>
                <InputNumber min={0} max={1000000} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          <Typography.Title level={5}>Number of uses</Typography.Title>
          <Row gutter={16}>
            {counts.map((f) => (
              <Col span={8} key={f.key}>
                <Form.Item name={["counts", f.key]} label={featureLabel(f)} initialValue={0}>
                  <InputNumber min={0} max={100000} precision={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
            ))}
          </Row>

          <Typography.Title level={5}>Included features</Typography.Title>
          <Row gutter={16}>
            {flags.map((f) => (
              <Col span={12} key={f.key}>
                <Form.Item name={["flags", f.key]} valuePropName="checked" style={{ marginBottom: 8 }}>
                  <Checkbox>{featureLabel(f)}</Checkbox>
                </Form.Item>
              </Col>
            ))}
          </Row>
          <Typography.Paragraph type="secondary">
            Members do not see features marked "Coming soon" until they are ready.
          </Typography.Paragraph>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="isActive" label="On sale" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="isPopular" label='Show as "Most popular"' valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col span={8}>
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
