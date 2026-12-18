import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { App, Button, Card, Form, Input, Popconfirm, Spin, Switch, Tooltip } from "antd";
import { SendOutlined, UndoOutlined } from "@ant-design/icons";
import { admin } from "../api";
import { Pill } from "../components/bits";
import Page from "../components/Page";
import useAction from "../components/useAction";
import { formatTime } from "../format";
import useLoad from "../useLoad";

const FIELDS = [
  ["subject", "Subject", true],
  ["heading", "Heading", true],
  ["intro", "Intro", false],
  ["buttonText", "Button text", true],
  ["footerNote", "Footer note", false],
];
const MAIL_WIDTH = 620;
const TEXT_KEYS = FIELDS.map(([name]) => name);
const pick = (template) => Object.fromEntries(TEXT_KEYS.map((name) => [name, template?.[name] ?? ""]));
const same = (a, b) => TEXT_KEYS.every((name) => (a?.[name] ?? "") === (b?.[name] ?? ""));

/** The mail as members get it, filled with sample data. Scripts never run in it. */
function Preview({ templateKey, fields }) {
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState(null);
  const [height, setHeight] = useState(600);
  const [scale, setScale] = useState(1);
  const frame = useRef(null);
  const latest = useRef(0);
  const body = JSON.stringify(fields);

  useEffect(() => {
    if (!templateKey) return undefined;
    const ask = ++latest.current;
    const timer = setTimeout(async () => {
      try {
        const next = await admin.post(`emailTemplates/${templateKey}/preview`, JSON.parse(body));
        if (ask === latest.current) {
          setAnswer(next);
          setError(null);
        }
      } catch (err) {
        if (ask === latest.current) setError(err.message);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [templateKey, body]);

  const shown = answer !== null;
  // The mail is laid out 620px wide, as in a mail app, and shrunk to fit narrower space
  useEffect(() => {
    const box = frame.current;
    if (!box) return undefined;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / MAIL_WIDTH)));
    observer.observe(box);
    return () => observer.disconnect();
  }, [shown]);

  const fit = (event) => {
    const doc = event.target.contentDocument;
    if (doc?.documentElement) setHeight(Math.max(300, doc.documentElement.scrollHeight + 4));
  };

  return (
    <Card className="panel mail-preview" title="Preview" extra={<span className="muted small">With sample data</span>}>
      {error && <div className="mail-preview-error">{error}</div>}
      {answer ? (
        <>
          <div className="mail-preview-subject">
            <span className="muted small">Subject</span>
            <b>{answer.subject}</b>
          </div>
          <div className="mail-preview-frame" ref={frame} style={{ height: Math.ceil(height * scale) }}>
            <iframe
              title="Mail preview"
              sandbox="allow-same-origin"
              srcDoc={answer.html}
              onLoad={fit}
              style={{ width: MAIL_WIDTH, height, transform: `scale(${scale})` }}
            />
          </div>
        </>
      ) : (
        !error && <Spin style={{ display: "block", margin: "60px auto" }} />
      )}
    </Card>
  );
}

/** What each automatic mail says, whether it goes out, and a preview of it. */
export default function EmailTemplates() {
  const { message, modal } = App.useApp();
  const { data, error, loading, reload } = useLoad("emailTemplates");
  const templates = data?.templates || [];
  const limits = data?.limits || {};
  const [selectedKey, setSelectedKey] = useState(null);
  const selected = templates.find((template) => template.key === selectedKey);
  const [form] = Form.useForm();
  const watched = Form.useWatch([], form);
  const fields = pick(watched);
  const [saved, setSaved] = useState(null);
  const dirty = Boolean(selected && saved && !same(fields, saved));
  const { run, busy } = useAction();
  const [switching, setSwitching] = useState(null);
  const [testEmail, setTestEmail] = useState("");
  const [testing, setTesting] = useState(false);

  // The field the admin typed in last, and where the cursor was, for the variable chips
  const inputs = useRef({});
  const lastField = useRef("subject");

  const show = (template) => {
    const values = pick(template.current);
    form.setFieldsValue(values);
    setSaved(values);
    setSelectedKey(template.key);
    lastField.current = "subject";
  };

  useEffect(() => {
    if (!selectedKey && templates.length) show(templates[0]);
    // Only the first load picks a template
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates.length]);

  const choose = (template) => {
    if (template.key === selectedKey) return;
    if (!dirty) return show(template);
    modal.confirm({
      title: "Leave without saving?",
      content: `Your changes to "${selected.name}" are not saved.`,
      okText: "Discard changes",
      okButtonProps: { danger: true },
      cancelText: "Keep editing",
      onOk: () => show(template),
    });
  };

  const afterChange = (template) => {
    reload();
    if (template?.key === selectedKey) {
      const values = pick(template.current);
      form.setFieldsValue(values);
      setSaved(values);
    }
  };

  const save = async (values) => {
    let answer;
    if (await run(async () => (answer = await admin.put(`emailTemplates/${selectedKey}`, pick(values))))) afterChange(answer.template);
  };

  const reset = async () => {
    let answer;
    if (await run(async () => (answer = await admin.delete(`emailTemplates/${selectedKey}`)))) afterChange(answer.template);
  };

  const setEnabled = async (template, enabled) => {
    setSwitching(template.key);
    if (await run(() => admin.put(`emailTemplates/${template.key}`, { enabled }))) reload();
    setSwitching(null);
  };

  const sendTest = async () => {
    const email = testEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return message.error("Please enter a valid email address.");
    setTesting(true);
    await run(() => admin.post(`emailTemplates/${selectedKey}/test`, { email, ...fields }));
    setTesting(false);
  };

  /** Puts {{name}} where the cursor was in the last field typed in. */
  const insert = (name) => {
    const field = lastField.current;
    const element = inputs.current[field];
    const text = form.getFieldValue(field) || "";
    const token = `{{${name}}}`;
    const start = element?.selectionStart ?? text.length;
    const end = element?.selectionEnd ?? text.length;
    const max = limits[field];
    if (max && text.length - (end - start) + token.length > max) return message.warning("That field is full.");
    // Show the new text at once, so the cursor can go right after the variable
    flushSync(() => form.setFieldValue(field, text.slice(0, start) + token + text.slice(end)));
    element?.focus();
    element?.setSelectionRange(start + token.length, start + token.length);
  };

  const remember = (name) => (ref) => {
    inputs.current[name] = ref?.input || ref?.resizableTextArea?.textArea || null;
  };

  const enabledSwitch = (template) =>
    template.enabled ? (
      <Popconfirm
        title="Stop sending this mail?"
        description="Members will not get it until you switch it on again."
        okText="Switch off"
        onConfirm={() => setEnabled(template, false)}
      >
        <Switch size="small" checked loading={switching === template.key} aria-label={`${template.name} is on`} />
      </Popconfirm>
    ) : (
      <Switch size="small" checked={false} loading={switching === template.key} onChange={() => setEnabled(template, true)} aria-label={`${template.name} is off`} />
    );

  return (
    <Page
      title="Email templates"
      subtitle="The automatic mails members get. Change the words, switch a mail off, and send yourself a test."
      error={error}
      onRetry={reload}
    >
      {loading && !data ? (
        <Spin size="large" style={{ display: "block", margin: "80px auto" }} />
      ) : (
        <div className="mail-layout">
          <div className="mail-list" role="list">
            {templates.map((template) => (
              <div
                key={template.key}
                role="listitem"
                className={`mail-item${template.key === selectedKey ? " selected" : ""}${template.enabled ? "" : " off"}`}
              >
                <button type="button" className="mail-item-main" onClick={() => choose(template)} aria-current={template.key === selectedKey}>
                  <span className="mail-item-name">
                    {template.name}
                    {template.customized && <Pill tone="brand">Customized</Pill>}
                  </span>
                  <span className="muted small">{template.description}</span>
                </button>
                <span className="mail-item-switch" onClick={(event) => event.stopPropagation()}>
                  {enabledSwitch(template)}
                </span>
              </div>
            ))}
          </div>

          {selected && (
            <div className="mail-editor">
              <Card
                className="panel"
                title={
                  <span className="mail-editor-title">
                    {selected.name}
                    {!selected.enabled && <Pill tone="neutral">Switched off</Pill>}
                    {dirty && <Pill tone="warning">Not saved</Pill>}
                  </span>
                }
                extra={selected.updatedAt && <span className="muted small">Changed {formatTime(selected.updatedAt)}</span>}
              >
                <div className="mail-variables">
                  <span className="muted small">Insert:</span>
                  {Object.entries(selected.variables || {}).map(([name, about]) => (
                    <Tooltip key={name} title={about}>
                      <button type="button" className="mail-chip" onMouseDown={(event) => event.preventDefault()} onClick={() => insert(name)}>
                        {`{{${name}}}`}
                      </button>
                    </Tooltip>
                  ))}
                </div>
                <Form form={form} layout="vertical" onFinish={save} requiredMark={false}>
                  {FIELDS.map(([name, label, required]) => {
                    const props = {
                      ref: remember(name),
                      maxLength: limits[name],
                      showCount: Boolean(limits[name]),
                      onFocus: () => (lastField.current = name),
                      placeholder: selected.defaults?.[name] || (required ? "" : "Empty: left out of the mail"),
                    };
                    return (
                      <Form.Item
                        key={name}
                        name={name}
                        label={label}
                        rules={required ? [{ required: true, whitespace: true, message: `${label} cannot be empty.` }] : []}
                      >
                        {name === "intro" || name === "footerNote" ? <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} {...props} /> : <Input {...props} />}
                      </Form.Item>
                    );
                  })}
                  <div className="mail-actions">
                    <Button type="primary" htmlType="submit" loading={busy} disabled={!dirty}>
                      Save
                    </Button>
                    <Button disabled={!dirty} onClick={() => form.setFieldsValue(saved)}>
                      Undo changes
                    </Button>
                    <Popconfirm
                      title="Go back to the default text?"
                      description="Your wording for this mail is removed and it is switched on."
                      okText="Reset"
                      onConfirm={reset}
                      disabled={!selected.customized && selected.enabled}
                    >
                      <Button icon={<UndoOutlined />} disabled={!selected.customized && selected.enabled}>
                        Reset to default
                      </Button>
                    </Popconfirm>
                  </div>
                </Form>
                <div className="mail-test">
                  <div className="section-label">Send a test</div>
                  <div className="mail-test-row">
                    <Input
                      type="email"
                      value={testEmail}
                      onChange={(event) => setTestEmail(event.target.value)}
                      onPressEnter={sendTest}
                      placeholder="you@example.com"
                      aria-label="Email address for the test"
                    />
                    <Button icon={<SendOutlined />} loading={testing} onClick={sendTest}>
                      Send test
                    </Button>
                  </div>
                  <div className="muted small">Sends the text above, saved or not, with sample data. The subject starts with [Test].</div>
                </div>
              </Card>
              <Preview templateKey={selectedKey} fields={fields} />
            </div>
          )}
        </div>
      )}
    </Page>
  );
}
