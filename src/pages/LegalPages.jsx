import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { App, Button, Card, Form, Input, Popconfirm, Segmented, Skeleton, Tooltip } from "antd";
import { ExportOutlined, UndoOutlined } from "@ant-design/icons";
import { SITE_URL, admin } from "../api";
import { Pill } from "../components/bits";
import Markdown from "../components/Markdown";
import Page from "../components/Page";
import useAction from "../components/useAction";
import { formatTime } from "../format";
import useLoad from "../useLoad";

const PATHS = { privacy: "/privacy-policy", terms: "/terms-conditions" };

/** The page as members will read it, with the support contact filled in. */
function Preview({ title, content }) {
  const [filled, setFilled] = useState(content);
  const latest = useRef(0);

  useEffect(() => {
    const ask = ++latest.current;
    const timer = setTimeout(() => {
      admin
        .post("legal/preview", { content })
        .then((answer) => ask === latest.current && setFilled(answer.content))
        .catch(() => ask === latest.current && setFilled(content));
    }, 400);
    return () => clearTimeout(timer);
  }, [content]);

  return (
    <Card className="panel legal-preview" title="Preview" extra={<span className="muted small">As on the website and in the app</span>}>
      <h1 className="legal-preview-title">{title || "Untitled"}</h1>
      <Markdown source={filled} />
    </Card>
  );
}

/** Privacy Policy and Terms & Conditions: written here, shown on the website and in the app. */
export default function LegalPages() {
  const { message } = App.useApp();
  const { data, error, loading, reload } = useLoad("legal");
  const pages = data?.pages || [];
  const [key, setKey] = useState("privacy");
  const page = pages.find((item) => item.key === key);
  const [form] = Form.useForm();
  const title = Form.useWatch("title", form);
  const content = Form.useWatch("content", form) ?? "";
  const [saved, setSaved] = useState(null);
  const dirty = Boolean(saved && (saved.title !== (title ?? "") || saved.content !== content));
  const { run, busy } = useAction();
  const textarea = useRef(null);

  const show = (item) => {
    const values = { title: item.title, content: item.content };
    form.setFieldsValue(values);
    setSaved(values);
  };

  useEffect(() => {
    if (page && !saved) show(page);
    // Fills the form once the pages arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const choose = (next) => {
    if (next === key) return;
    if (dirty && !window.confirm("Your changes to this page are not saved. Leave without saving?")) return;
    setKey(next);
    show(pages.find((item) => item.key === next));
  };

  const after = (answer) => {
    reload();
    show(answer.page);
  };

  const save = async (values) => {
    let answer;
    if (await run(async () => (answer = await admin.put(`legal/${key}`, { title: values.title, content: values.content })))) after(answer);
  };

  const reset = async () => {
    let answer;
    if (await run(async () => (answer = await admin.delete(`legal/${key}`)))) after(answer);
  };

  /** Puts {{name}} where the cursor is in the text. */
  const insert = (name) => {
    const element = textarea.current?.resizableTextArea?.textArea;
    const text = form.getFieldValue("content") || "";
    const token = `{{${name}}}`;
    const start = element?.selectionStart ?? text.length;
    const end = element?.selectionEnd ?? text.length;
    if (text.length - (end - start) + token.length > (data?.limits?.content || Infinity)) return message.warning("The page is full.");
    flushSync(() => form.setFieldValue("content", text.slice(0, start) + token + text.slice(end)));
    element?.focus();
    element?.setSelectionRange(start + token.length, start + token.length);
  };

  return (
    <Page
      title="Policies"
      subtitle="The Privacy Policy and Terms & Conditions members read on the website and in the app."
      error={error}
      onRetry={reload}
      extra={
        page && (
          <Button icon={<ExportOutlined />} href={`${SITE_URL}${PATHS[key]}`} target="_blank" rel="noreferrer">
            Open on website
          </Button>
        )
      }
    >
      {loading && !data ? (
        <Skeleton active paragraph={{ rows: 12 }} />
      ) : (
        page && (
          <>
            <div className="filter-bar">
              <Segmented value={key} onChange={choose} options={pages.map((item) => ({ value: item.key, label: item.title }))} />
            </div>
            <div className="legal-layout">
              <Card
                className="panel"
                title={
                  <span className="mail-editor-title">
                    {page.customized ? <Pill tone="brand">Edited</Pill> : <Pill>Default text</Pill>}
                    {dirty && <Pill tone="warning">Not saved</Pill>}
                  </span>
                }
                extra={page.updatedAt && <span className="muted small">Saved {formatTime(page.updatedAt)}</span>}
              >
                <Form form={form} layout="vertical" onFinish={save} requiredMark={false}>
                  <Form.Item name="title" label="Title" rules={[{ required: true, whitespace: true, message: "The title cannot be empty." }]}>
                    <Input maxLength={data?.limits?.title} showCount />
                  </Form.Item>
                  <div className="mail-variables">
                    <span className="muted small">Insert:</span>
                    {Object.entries(data?.variables || {}).map(([name, about]) => (
                      <Tooltip key={name} title={about}>
                        <button type="button" className="mail-chip" onMouseDown={(event) => event.preventDefault()} onClick={() => insert(name)}>
                          {`{{${name}}}`}
                        </button>
                      </Tooltip>
                    ))}
                  </div>
                  <Form.Item
                    name="content"
                    label="Text"
                    extra="## Heading · ### Small heading · - List item · **bold** · [link text](https://…). Leave an empty line between paragraphs."
                    rules={[{ required: true, whitespace: true, min: 20, message: "The page needs some text." }]}
                  >
                    <Input.TextArea ref={textarea} className="legal-text" autoSize={{ minRows: 18, maxRows: 40 }} maxLength={data?.limits?.content} />
                  </Form.Item>
                  <div className="mail-actions">
                    <Button type="primary" htmlType="submit" loading={busy} disabled={!dirty}>
                      Save and publish
                    </Button>
                    <Button disabled={!dirty} onClick={() => form.setFieldsValue(saved)}>
                      Undo changes
                    </Button>
                    <Popconfirm title="Go back to the default text?" description="Your text for this page is removed." okText="Reset" onConfirm={reset} disabled={!page.customized}>
                      <Button icon={<UndoOutlined />} disabled={!page.customized}>
                        Reset to default
                      </Button>
                    </Popconfirm>
                  </div>
                </Form>
              </Card>
              <Preview title={title} content={content} />
            </div>
          </>
        )
      )}
    </Page>
  );
}
