import { Button, Card, Form, Input, Skeleton } from "antd";
import { MailOutlined, MobileOutlined, PhoneOutlined } from "@ant-design/icons";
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

const Section = ({ icon, title, text, children }) => (
  <Card
    className="panel"
    title={
      <span>
        {icon} {title}
      </span>
    }
  >
    <p className="muted" style={{ marginTop: 0 }}>
      {text}
    </p>
    {children}
  </Card>
);

export default function Settings() {
  const { data, error, reload } = useLoad("settings");
  return (
    <Page title="Settings" subtitle="Contact details, app version and email check." error={error} onRetry={reload}>
      {!data ? (
        !error && <Skeleton active />
      ) : (
        <div className="grid grid-2" style={{ alignItems: "start" }}>
          <Section icon={<PhoneOutlined />} title="Support contact" text="Shown everywhere on the website and in the app: registration, help centre, footer and policies.">
            <SettingsForm path="settings" initialValues={data.settings} button="Save contact">
              <Form.Item name="supportEmail" label="Support email" rules={[{ required: true, type: "email" }]}>
                <Input />
              </Form.Item>
              <Form.Item name="supportPhone" label="Support phone and WhatsApp" rules={[{ required: true, pattern: /^\+?[\d\s-]{8,20}$/, message: "For example +91-9876543210" }]}>
                <Input />
              </Form.Item>
            </SettingsForm>
          </Section>
          <div className="stack">
            <Section icon={<MobileOutlined />} title="App version" text="Members with an older app are asked to update. Change it only after the new version is in the Play Store.">
              <SettingsForm path="appVersion" initialValues={{ version: data.appVersion }} button="Save version">
                <Form.Item name="version" label="Newest version" rules={[{ required: true, pattern: /^\d+\.\d+(\.\d+)?$/, message: "For example 1.2.0" }]}>
                  <Input style={{ width: 160 }} />
                </Form.Item>
              </SettingsForm>
            </Section>
            <Section icon={<MailOutlined />} title="Test email" text="Checks that the server can send emails.">
              <SettingsForm path="testEmail" button="Send test email">
                <Form.Item name="email" label="Send to" rules={[{ required: true, type: "email" }]}>
                  <Input placeholder="name@example.com" />
                </Form.Item>
              </SettingsForm>
            </Section>
          </div>
        </div>
      )}
    </Page>
  );
}
