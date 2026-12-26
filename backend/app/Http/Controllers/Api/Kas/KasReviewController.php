<?php

namespace App\Http\Controllers\Api\Kas;

use App\Http\Controllers\Api\BaseApiController;
use App\Http\Requests\Kas\KasReviewRequest;
use App\Models\Audit;
use App\Models\Dispute;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class KasReviewController extends BaseApiController
{
    /**
     * POST /api/v1/heiview/review/{auditId}
     * KAS gửi Form phản hồi FS (Đồng ý/Từ chối, Ghi chú, Upload ảnh đối chứng)
     */
    public function submitReview(KasReviewRequest $request, string $auditId): JsonResponse
    {
        $audit = Audit::findOrFail($auditId);
        $kas = $request->user();

        $evidenceUrl = null;
        if ($request->hasFile('evidence_photo')) {
            $path = $request->file('evidence_photo')->store("audits/{$auditId}/kas_evidence", 'public');
            $evidenceUrl = Storage::url($path);
        }

        $audit->update([
            'kas_review_status' => $request->input('review_status'),
            'kas_note' => $request->input('kas_note'),
            'kas_evidence_url' => $evidenceUrl ?? $audit->kas_evidence_url,
            'verified_by' => $kas->id,
            'status' => ($request->input('review_status') === 'APPROVE') ? 'APPROVED' : 'REJECTED',
        ]);

        return $this->successResponse(
            $audit,
            'KAS đã gửi phản hồi và cập nhật trạng thái kiểm duyệt thành công.'
        );
    }

    /**
     * POST /api/v1/disputes
     * KAS hoặc Client mở khiếu nại kết quả audit
     */
    public function createDispute(Request $request): JsonResponse
    {
        $request->validate([
            'audit_id' => 'required|exists:audits,id',
            'reason' => 'required|string|min:10',
            'evidence_photo' => 'nullable|image|max:10240',
        ]);

        $user = $request->user();
        $auditId = $request->input('audit_id');

        $evidenceUrl = null;
        if ($request->hasFile('evidence_photo')) {
            $path = $request->file('evidence_photo')->store("disputes/{$auditId}", 'public');
            $evidenceUrl = Storage::url($path);
        }

        $dispute = Dispute::create([
            'audit_id' => $auditId,
            'created_by' => $user->id,
            'reason' => $request->input('reason'),
            'evidence_photo_url' => $evidenceUrl,
            'status' => 'PENDING',
        ]);

        return $this->successResponse(
            $dispute,
            'Đã tạo khiếu nại số liệu thành công. Chờ Admin phán quyết.',
            201
        );
    }
}
