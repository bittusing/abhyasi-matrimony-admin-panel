import { Button, Card, Form, Input, Skeleton, Space } from "antd";
import { admin } from "../api";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useLoad from "../useLoad";

const SettingsForm = ({ path, initialValues, button, children }) => {
  const { run, busy } = useAction();
  return (
    <Form layout="vertical" initialValues={initialValues} onFinish={(values) => run(() => admin.post(path, values))}>
      {children}
      <Button type="primary" htmlType="submit" loading={busy}>
        {button}
      </Button>
    </Form>
  );
};

export default function Settings() {
  const { data, error, reload } = useLoad("settings");
  return (
    <Page title="Settings" error={error} onRetry={reload}>
      {!data ? (
        !error && <Skeleton active />
      ) : (
        <div className="stack" style={{ maxWidth: 640 }}>
          <Card title="Support contact">
            <p style={{ marginTop: 0, color: "#5b6372" }}>Shown everywhere on the website and in the app: registration, help centre, footer and policies.</p>
            <SettingsForm path="settings" initialValues={data.settings} button="Save contact">
              <Form.Item name="supportEmail" label="Support email" rules={[{ required: true, type: "email" }]}>
                <Input />
              </Form.Item>
              <Form.Item
                name="supportPhone"
                label="Support phone and WhatsApp"
                rules={[{ required: true, pattern: /^\+?[\d\s-]{8,20}$/, message: "For example +91-9876543210" }]}
              >
                <Input />
              </Form.Item>
            </SettingsForm>
          </Card>
          <Card title="App version">
            <p style={{ marginTop: 0, color: "#5b6372" }}>Members with an older app are asked to update. Change it only after the new version is in the Play Store.</p>
            <SettingsForm path="appVersion" initialValues={{ version: data.appVersion }} button="Save version">
              <Form.Item name="version" label="Newest version" rules={[{ required: true, pattern: /^\d+\.\d+(\.\d+)?$/, message: "For example 1.2.0" }]}>
                <Input style={{ width: 160 }} />
              </Form.Item>
            </SettingsForm>
          </Card>
          <Card title="Test email">
            <p style={{ marginTop: 0, color: "#5b6372" }}>Checks that the server can send emails.</p>
            <SettingsForm path="testEmail" button="Send test email">
              <Space.Compact block>
                <Form.Item name="email" label="Send to" rules={[{ required: true, type: "email" }]} style={{ width: "100%" }}>
                  <Input placeholder="name@example.com" />
                </Form.Item>
              </Space.Compact>
            </SettingsForm>
          </Card>
        </div>
      )}
    </Page>
  );
}
