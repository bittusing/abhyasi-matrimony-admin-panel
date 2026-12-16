import { useState } from "react";
import { Alert, Button, Form, Input } from "antd";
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
      <div className="login-box">
        <img src="/logo192.png" alt="" width={56} height={56} style={{ borderRadius: 14 }} />
        <h1 style={{ margin: "18px 0 4px", fontSize: 24, fontWeight: 600 }}>Admin panel</h1>
        <p style={{ margin: "0 0 24px", color: "#5b6372" }}>Abhyasi Matrimony. Log in with your admin account.</p>
        <Form layout="vertical" size="large" requiredMark={false} onFinish={submit}>
          <Form.Item name="phoneNumber" label="Mobile number" rules={[{ required: true, message: "Please enter your mobile number." }]}>
            <Input autoFocus inputMode="numeric" autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: "Please enter your password." }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 20 }} />}
          <Button type="primary" htmlType="submit" block loading={busy}>
            Log in
          </Button>
        </Form>
      </div>
    </main>
  );
}
