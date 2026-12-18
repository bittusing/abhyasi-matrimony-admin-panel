import { Alert, App, Button, Card, Form, Input, Skeleton, Switch } from "antd";
import { HeartOutlined, MailOutlined, MobileOutlined, PhoneOutlined } from "@ant-design/icons";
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

/** Caste in the partner preference: when off, members cannot choose a caste and matches ignore the one saved. */
const CasteSwitch = ({ on, onSaved }) => {
  const { run, busy } = useAction();
  const change = async (value) => {
    if (await run(() => admin.post("settings", { castePreference: value }))) onSaved();
  };
  return (
    <div className="setting-switch">
      <Switch checked={on} loading={busy} onChange={change} aria-label="Caste in partner preference" />
      <span>
        {on
          ? "On: members can choose the castes they prefer, and matches follow it."
          : "Off: the caste field is hidden and matches ignore caste. Saved choices come back when you turn it on."}
      </span>
    </div>
  );
};

const httpsUrl = { pattern: /^https:\/\/\S+$/, message: "Must start with https://" };

/**
 * One version for Android and iOS. Saving it stops every older app at a full-screen "Update available" screen,
 * so the admin confirms first.
 */
const AppVersionForm = ({ version, appStore, onSaved }) => {
  const { modal } = App.useApp();
  const { run, busy } = useAction();
  const [form] = Form.useForm();

  const save = (values) =>
    modal.confirm({
      title: `Make every app older than ${values.version} update?`,
      content: "Members with an older app on Android or iOS will see only an “Update available” screen until they update. Do this only after this version is live in the Play Store and the App Store.",
      okText: "Yes, save version",
      okButtonProps: { danger: true },
      cancelText: "Cancel",
      onOk: async () => {
        const body = { version: values.version.trim(), androidUrl: (values.androidUrl || "").trim(), iosUrl: (values.iosUrl || "").trim() };
        if (await run(() => admin.post("appVersion", body))) onSaved();
      },
    });

  return (
    <Form form={form} layout="vertical" initialValues={{ version, androidUrl: appStore?.androidUrl || "", iosUrl: appStore?.iosUrl || "" }} onFinish={save}>
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 16 }}
        message="Saving a version forces older apps to update"
        description="Every app older than this version stops at a full-screen “Update available” screen. Set it only after the version is live in the store."
      />
      <Form.Item name="version" label="Newest version (Android and iOS)" rules={[{ required: true, pattern: /^\d+\.\d+(\.\d+)?$/, message: "For example 1.2.0" }]}>
        <Input style={{ width: 160 }} placeholder="1.2.0" />
      </Form.Item>
      <Form.Item name="androidUrl" label="Play Store link" rules={[httpsUrl]} extra="Where the Update button sends Android members. Empty: the app's own default.">
        <Input placeholder="https://play.google.com/store/apps/details?id=…" />
      </Form.Item>
      <Form.Item name="iosUrl" label="App Store link" rules={[httpsUrl]} extra="Where the Update button sends iPhone members. Empty: the app's own default.">
        <Input placeholder="https://apps.apple.com/app/…" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={busy}>
        Save version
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
    <Page title="Settings" subtitle="Contact details, caste preference, app version and email check." error={error} onRetry={reload}>
      {!data ? (
        !error && <Skeleton active />
      ) : (
        <div className="grid grid-2" style={{ alignItems: "start" }}>
          <div className="stack">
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
            <Section icon={<HeartOutlined />} title="Caste in partner preference" text="Whether members can choose a caste in their partner preference, on the website and in the app.">
              <CasteSwitch on={data.settings?.castePreference !== false} onSaved={reload} />
            </Section>
          </div>
          <div className="stack">
            <Section icon={<MobileOutlined />} title="App version" text="One version for Android and iOS. Members with an older app must update before they can go on.">
              <AppVersionForm version={data.appVersion} appStore={data.appStore} onSaved={reload} />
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
