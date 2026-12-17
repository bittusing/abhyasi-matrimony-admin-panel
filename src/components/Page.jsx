import { Alert, Button } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

/** Title row of a page, and the reason when its data could not be loaded. `back` is where Back goes without history. */
export default function Page({ title, subtitle, extra, back, error, onRetry, children }) {
  const navigate = useNavigate();
  return (
    <div className="page">
      <div className="page-header">
        <div className="page-heading">
          {back && (
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              aria-label="Back"
              onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back))}
            />
          )}
          <div>
            <h1>{title}</h1>
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>
        </div>
        {extra && <div className="page-actions">{extra}</div>}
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
    </div>
  );
}
