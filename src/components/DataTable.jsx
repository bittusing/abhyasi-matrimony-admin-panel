import { Empty, Grid, Pagination, Skeleton, Spin, Table } from "antd";

const count = (number) => Number(number || 0).toLocaleString("en-IN");

/**
 * A list loaded page by page from the server: a table on wide screens,
 * cards on phones (when `renderCard` is given).
 */
export default function DataTable({
  columns,
  rows,
  total = 0,
  loading,
  page,
  limit,
  onPage,
  renderCard,
  onRowClick,
  empty = "Nothing here yet.",
  rowKey = "_id",
  ...table
}) {
  // Cards on phones and tablets, a table from laptop width up
  const compact = Grid.useBreakpoint().lg === false;
  const keyOf = (row) => (typeof rowKey === "function" ? rowKey(row) : row[rowKey]);

  if (compact && renderCard) {
    return (
      <div className="card-list">
        {!rows && loading ? (
          <Skeleton active avatar paragraph={{ rows: 4 }} />
        ) : !rows?.length ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} />
        ) : (
          <Spin spinning={Boolean(loading)}>
            <div className="card-grid">
              {rows.map((row) => (
                <div
                  key={keyOf(row)}
                  className={`list-card${onRowClick ? " clickable" : ""}`}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {renderCard(row)}
                </div>
              ))}
            </div>
          </Spin>
        )}
        {total > limit && (
          <Pagination className="list-pagination" simple current={page} pageSize={limit} total={total} onChange={(next) => onPage(next, limit)} />
        )}
        {total > 0 && <div className="faint small center">{count(total)} in total</div>}
      </div>
    );
  }

  return (
    <Table
      className="data-table"
      rowKey={rowKey}
      columns={columns}
      dataSource={rows}
      loading={loading}
      size="middle"
      scroll={{ x: true }}
      rowClassName={onRowClick ? "row-link" : undefined}
      onRow={onRowClick ? (row) => ({ onClick: () => onRowClick(row) }) : undefined}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} /> }}
      pagination={{
        current: page,
        pageSize: limit,
        total,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50, 100],
        showTotal: (all, [from, to]) => `${count(from)}–${count(to)} of ${count(all)}`,
        onChange: onPage,
      }}
      {...table}
    />
  );
}
