import { Alert, Button } from "antd";

/** Title row of a page, and the reason when its data could not be loaded. */
export default function Page({ title, extra, error, onRetry, children }) {
  return (
    <>
      <div className="page-title">
        <h1>{title}</h1>
        <div>{extra}</div>
      </div>
      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={onRetry && <Button onClick={onRetry}>Try again</Button>}
          style={{ marginBottom: 16 }}
        />
      )}
      {children}
    </>
  );
}
