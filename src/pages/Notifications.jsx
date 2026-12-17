import { Alert, App, Button, Card, Form, Input, Radio } from "antd";
import { SendOutlined } from "@ant-design/icons";
import { admin } from "../api";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useLoad from "../useLoad";

const audiences = [
  { value: "all", label: "All verified members" },
  { value: "no-plan", label: "Members without a plan" },
  { value: "with-plan", label: "Members with a running plan" },
  { value: "incomplete", label: "Members who have not finished registration" },
];

export default function Notifications() {
  const [form] = Form.useForm();
  const { modal } = App.useApp();
  const { data } = useLoad("settings");
  const { run, busy } = useAction();
  const title = Form.useWatch("title", form);
  const description = Form.useWatch("description", form);

  const confirm = (values) =>
    modal.confirm({
      title: "Send this notification?",
      content: `It goes to: ${audiences.find(({ value }) => value === values.audience).label.toLowerCase()}. It cannot be taken back.`,
      okText: "Send",
      onOk: async () => {
        if (await run(() => admin.post("triggerNotifications", values))) form.resetFields(["title", "description"]);
      },
    });

  return (
    <Page title="Notifications" subtitle="A message on the phones of members who use the app.">
      {data && !data.pushReady && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Notifications are not connected yet"
          description="The server needs the Firebase key of the Abhyasi Matrimony app (FIREBASE_SERVICE_ACCOUNT) before it can send them."
        />
      )}
      <div className="grid grid-main">
        <Card className="panel" title="New notification">
          <Form form={form} layout="vertical" initialValues={{ audience: "all" }} onFinish={confirm}>
            <Form.Item name="audience" label="Send to">
              <Radio.Group options={audiences} style={{ display: "grid", gap: 8 }} />
            </Form.Item>
            <Form.Item name="title" label="Title" rules={[{ required: true, whitespace: true }]}>
              <Input maxLength={80} showCount placeholder="For example: New matches are waiting" />
            </Form.Item>
            <Form.Item name="description" label="Message" rules={[{ required: true, whitespace: true }]}>
              <Input.TextArea rows={4} maxLength={300} showCount placeholder="What should members know?" />
            </Form.Item>
            <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={busy} disabled={!data?.pushReady}>
              Send notification
            </Button>
          </Form>
        </Card>
        <Card className="panel" title="Preview">
          <div className="phone-preview" aria-label="How the notification looks on a phone">
            <div className="phone-time">9:41</div>
            <div className="phone-notice">
              <img src="/logo192.png" alt="" />
              <div>
                <b>{title || "Title of the notification"}</b>
                <p>{description || "The message appears here."}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </Page>
  );
}
