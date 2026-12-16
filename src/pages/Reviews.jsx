import { useState } from "react";
import { Rate } from "antd";
import MemberLink from "../components/MemberLink";
import Page from "../components/Page";
import PagedTable from "../components/PagedTable";
import { formatDate } from "../format";
import useLoad from "../useLoad";

const columns = [
  { title: "Date", dataIndex: "createdAt", render: formatDate },
  { title: "Member", dataIndex: "member", render: (member) => <MemberLink member={member} /> },
  { title: "Rating", dataIndex: "rating", render: (rating) => <Rate disabled value={Number(rating) || 0} style={{ fontSize: 16 }} /> },
  { title: "Message", dataIndex: "review", render: (_, { comments }) => <div style={{ maxWidth: 520, whiteSpace: "pre-line" }}>{comments || "–"}</div> },
];

export default function Reviews() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useLoad("reviews", { page, limit: 20 });
  return (
    <Page title="Feedback" error={error} onRetry={reload}>
      <PagedTable columns={columns} dataSource={data?.reviews} data={data} loading={loading} page={page} onPage={setPage} locale={{ emptyText: "No feedback yet." }} />
    </Page>
  );
}
