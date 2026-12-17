import { useState } from "react";
import { Alert, Button, Form, Input } from "antd";
import { CrownOutlined, LockOutlined, SafetyCertificateOutlined, TeamOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { login } from "../api";

export default function Login() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async ({ phoneNumber, password }) => {
    setBusy(true);
    setError(null);
    try {
      await login(phoneNumber.replace(/\D/g, ""), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <section className="login-art" aria-hidden="true">
        <div className="login-brand">
          <img src="/logo192.png" alt="" />
          Abhyasi Matrimony
        </div>
        <div>
          <h2>Everything about your members, in one place.</h2>
          <ul>
            <li>
              <SafetyCertificateOutlined /> Verify new profiles and their Heartfulness ID
            </li>
            <li>
              <TeamOutlined /> Search, filter and help any member
            </li>
            <li>
              <CrownOutlined /> Manage plans, payments and success stories
            </li>
          </ul>
        </div>
        <span style={{ opacity: 0.7, fontSize: 13 }}>Admin panel</span>
      </section>
      <section className="login-form-side">
        <div className="login-box">
          <img src="/logo192.png" alt="" width={52} height={52} style={{ borderRadius: 14 }} />
          <h1 style={{ margin: "18px 0 4px", fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em" }}>Welcome back</h1>
          <p className="muted" style={{ margin: "0 0 28px" }}>
            Log in to the Abhyasi Matrimony admin panel.
          </p>
          <Form layout="vertical" size="large" requiredMark={false} onFinish={submit}>
            <Form.Item name="phoneNumber" label="Mobile number" rules={[{ required: true, message: "Please enter your mobile number." }]}>
              <Input autoFocus inputMode="numeric" autoComplete="username" placeholder="10-digit mobile number" />
            </Form.Item>
            <Form.Item name="password" label="Password" rules={[{ required: true, message: "Please enter your password." }]}>
              <Input.Password autoComplete="current-password" prefix={<LockOutlined className="faint" />} />
            </Form.Item>
            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 20 }} />}
            <Button type="primary" htmlType="submit" block loading={busy}>
              Log in
            </Button>
          </Form>
        </div>
      </section>
    </main>
  );
}
