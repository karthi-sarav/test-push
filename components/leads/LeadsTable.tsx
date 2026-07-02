"use client";

import { Pencil, Trash2 } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { StatusCell } from "./cells/StatusCell";
import { SourceCell } from "./cells/SourceCell";
import { DealValueCell } from "./cells/DealValueCell";
import { DateCell } from "./cells/DateCell";
import type { Lead } from "@/pages/api/leads/index";

interface LeadsTableProps {
  data: Lead[];
  loading?: boolean;
  onEdit: (row: Lead) => void;
  onDelete: (row: Lead) => void;
}

export function LeadsTable({ data, loading, onEdit, onDelete }: LeadsTableProps) {
  return (
    <DataTable<Lead>
      columns={[
        { accessorKey: "name", header: "Name" },
        { accessorKey: "email", header: "Email" },
        { accessorKey: "phone", header: "Phone" },
        { accessorKey: "company", header: "Company" },
        {
          accessorKey: "status",
          header: "Status",
          cell: StatusCell as React.ComponentType<{ row: Lead; value: unknown }>,
        },
        {
          accessorKey: "source",
          header: "Source",
          cell: SourceCell as React.ComponentType<{ row: Lead; value: unknown }>,
        },
        {
          accessorKey: "deal_value",
          header: "Deal Value",
          cell: DealValueCell as React.ComponentType<{ row: Lead; value: unknown }>,
        },
        {
          accessorKey: "created_at",
          header: "Created",
          cell: DateCell as React.ComponentType<{ row: Lead; value: unknown }>,
        },
      ]}
      data={data}
      loading={loading}
      pagination
      globalSearch
      rowActions={[
        {
          id: "edit",
          label: "Edit",
          icon: <Pencil className="size-4" />,
          onClick: onEdit,
        },
        {
          id: "delete",
          label: "Delete",
          icon: <Trash2 className="size-4" />,
          variant: "ghost",
          className: "text-destructive hover:text-destructive",
          onClick: onDelete,
        },
      ]}
    />
  );
}
