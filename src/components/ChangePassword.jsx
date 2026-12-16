import { Form, Input, Modal } from "antd";
import { changePassword } from "../api";
import { passwordRules } from "./passwordRules";
import useAction from "./useAction";

export default function ChangePassword({ open, onClose }) {
  const [form] = Form.useForm();
  const { run, busy } = useAction();

  const save = async ({ current, password }) => {
    if (await run(() => changePassword(current, password))) onClose();
  };

  return (
    <Modal title="Change your password" open={open} onCancel={onClose} onOk={form.submit} okText="Save" confirmLoading={busy} afterClose={() => form.resetFields()}>
      <Form form={form} layout="vertical" onFinish={save}>
        <Form.Item name="current" label="Current password" rules={[{ required: true }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item name="password" label="New password" rules={passwordRules}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="repeated"
          label="Repeat new password"
          dependencies={["password"]}
          rules={[
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                value === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error("The two passwords are not the same.")),
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
