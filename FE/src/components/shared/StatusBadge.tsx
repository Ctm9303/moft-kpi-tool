import React from "react";
import { Badge } from "@/components/ui/Badge";
import { CheckCircle2, Clock, XCircle, AlertTriangle, FileQuestion } from "lucide-react";

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status?.toUpperCase()) {
    case "APPROVED":
    case "APPROVE":
    case "SUCCESS":
      return (
        <Badge variant="success">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đã phê duyệt
        </Badge>
      );
    case "SUBMITTED":
    case "PENDING":
      return (
        <Badge variant="warning">
          <Clock className="w-3.5 h-3.5" />
          Chờ kiểm duyệt
        </Badge>
      );
    case "REJECTED":
    case "REJECT":
    case "FAILED":
      return (
        <Badge variant="danger">
          <XCircle className="w-3.5 h-3.5" />
          Từ chối / Vi phạm
        </Badge>
      );
    case "NEEDS_PHOTO":
      return (
        <Badge variant="info">
          <AlertTriangle className="w-3.5 h-3.5" />
          Chờ bổ sung ảnh
        </Badge>
      );
    case "CUSTOMER_REFUSED":
      return (
        <Badge variant="danger">
          <XCircle className="w-3.5 h-3.5" />
          Khách từ chối
        </Badge>
      );
    case "UNDER_REPAIR":
      return (
        <Badge variant="warning">
          <AlertTriangle className="w-3.5 h-3.5" />
          Đang sửa chữa
        </Badge>
      );
    case "TEMPORARILY_CLOSED":
      return (
        <Badge variant="default">
          <FileQuestion className="w-3.5 h-3.5" />
          Đóng cửa tạm thời
        </Badge>
      );
    case "ACTIVE":
      return (
        <Badge variant="success">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Hoạt động
        </Badge>
      );
    case "LOCKED":
      return (
        <Badge variant="danger">
          <XCircle className="w-3.5 h-3.5" />
          Đã khóa
        </Badge>
      );
    default:
      return <Badge variant="default">{status || "Chưa xác định"}</Badge>;
  }
}
