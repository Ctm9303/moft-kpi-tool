<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use App\Models\Dispute;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DisputeController extends BaseApiController
{
    /**
     * GET /api/v1/admin/disputes
     */
    public function index(): JsonResponse
    {
        $disputes = Dispute::with(['audit.outlet', 'creator', 'resolver'])->orderBy('created_at', 'desc')->paginate(15);
        return $this->successResponse($disputes, 'Lấy danh sách khiếu nại thành công.');
    }

    /**
     * PUT /api/v1/admin/disputes/{id}/resolve
     * Phán quyết khiếu nại (ACCEPTED / REJECTED)
     */
    public function resolve(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:ACCEPTED,REJECTED',
            'resolution_note' => 'required|string|min:5',
        ]);

        $dispute = Dispute::findOrFail($id);
        $admin = $request->user();

        $dispute->update([
            'status' => $request->input('status'),
            'resolved_by' => $admin->id,
            'resolution_note' => $request->input('resolution_note'),
            'resolved_at' => now(),
        ]);

        // Nếu khiếu nại được chấp thuận (ACCEPTED), chuyển trạng thái audit thành APPROVED
        if ($request->input('status') === 'ACCEPTED') {
            $dispute->audit->update(['status' => 'APPROVED']);
        }

        return $this->successResponse(
            $dispute,
            "Đã cập nhật phán quyết khiếu nại thành công: {$dispute->status}."
        );
    }
}
