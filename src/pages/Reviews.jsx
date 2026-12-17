import { Rate } from "antd";
import { StarFilled } from "@ant-design/icons";
import { MemberLink, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useListParams from "../components/useListParams";
import { formatDate, plural } from "../format";
import useLoad from "../useLoad";

const Stars = ({ value }) => <Rate disabled value={Number(value) || 0} style={{ fontSize: 15 }} />;

const columns = [
  { title: "Date", dataIndex: "createdAt", render: (date) => <span className="nowrap">{formatDate(date)}</span> },
  { title: "Member", dataIndex: "member", render: (member) => <MemberLink member={member} /> },
  { title: "Rating", dataIndex: "rating", render: (rating) => <Stars value={rating} /> },
  { title: "Message", dataIndex: "comments", render: (comments) => <div style={{ maxWidth: 560, whiteSpace: "pre-line" }}>{comments || <span className="faint">No message</span>}</div> },
];

/** What members wrote on the Feedback page of the website and the app. */
export default function Reviews() {
  const { page, limit, setPage } = useListParams({ limit: 20 });
  const { data, error, loading, reload } = useLoad("reviews", { page, limit });
  const { data: overview } = useLoad("overview");
  const reviews = overview?.reviews;

  return (
    <Page
      title="Feedback"
      subtitle="Ratings and messages from members."
      error={error}
      onRetry={reload}
      extra={
        reviews?.count ? (
          <Pill tone="warning">
            <StarFilled /> {reviews.average.toFixed(1)} average from {plural(reviews.count, "review")}
          </Pill>
        ) : null
      }
    >
      <DataTable
        columns={columns}
        rows={data?.reviews}
        total={data?.total}
        loading={loading}
        page={page}
        limit={limit}
        onPage={setPage}
        empty="No feedback yet."
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              <MemberLink member={row.member} withPhone={false} />
              <Stars value={row.rating} />
            </div>
            <div className="list-card-lines">
              <span style={{ whiteSpace: "pre-line", color: "var(--text)" }}>{row.comments || "No message"}</span>
              <span>{formatDate(row.createdAt)}</span>
            </div>
          </>
        )}
      />
    </Page>
  );
}
