import { Table } from "antd";

const PAGE_SIZE = 20;

/** A table whose pages are loaded from the server */
export default function PagedTable({ data, page, onPage, ...table }) {
  return (
    <Table
      rowKey="_id"
      scroll={{ x: "max-content" }}
      pagination={{ current: page, pageSize: PAGE_SIZE, total: data?.total, showSizeChanger: false, hideOnSinglePage: true, onChange: onPage }}
      {...table}
    />
  );
}
