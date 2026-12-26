<?php

namespace App\Http\Controllers\Api\Auditor;

use App\Http\Controllers\Api\BaseApiController;
use App\Http\Requests\Survey\CheckinGpsRequest;
use App\Http\Requests\Survey\SubmitSurveyRequest;
use App\Http\Resources\AuditDetailResource;
use App\Services\SurveyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SurveyController extends BaseApiController
{
    protected SurveyService $surveyService;

    public function __construct(SurveyService $surveyService)
    {
        $this->surveyService = $surveyService;
    }

    /**
     * POST /api/v1/survey/checkin
     * Check-in GPS hiện trường và tính khoảng cách lệch (<= 200m)
     */
    public function checkin(CheckinGpsRequest $request): JsonResponse
    {
        $mer = $request->user();

        $result = $this->surveyService->checkin(
            $request->input('outlet_id'),
            $mer->username, // MER_ID
            (float)$request->input('latitude'),
            (float)$request->input('longitude'),
            $request->input('plan_id')
        );

        return $this->successResponse($result, $result['message'], 201);
    }

    /**
     * POST /api/v1/survey/upload-photo
     * Upload ảnh: SELFIE, UNIFORM, FACADE, INSIDE, SHELF, COOLER
     */
    public function uploadPhoto(Request $request): JsonResponse
    {
        $request->validate([
            'audit_id' => 'required|exists:audits,id',
            'photo' => 'required|image|max:15360', // 15MB
            'category' => 'required|in:SELFIE,UNIFORM,FACADE,INSIDE,SHELF,COOLER,POSM,EVIDENCE_FAIL',
        ], [
            'photo.required' => 'Vui lòng chọn ảnh để tải lên.',
            'category.required' => 'Vui lòng chọn danh mục phân loại ảnh.',
        ]);

        $photo = $this->surveyService->uploadPhoto(
            $request->input('audit_id'),
            $request->file('photo'),
            $request->input('category')
        );

        return $this->successResponse($photo, 'Tải lên hình ảnh hiện trường thành công.', 201);
    }

    /**
     * POST /api/v1/survey/upload-audio
     * Upload file ghi âm đối thoại (.mp3)
     */
    public function uploadAudio(Request $request): JsonResponse
    {
        $request->validate([
            'audit_id' => 'required|exists:audits,id',
            'audio' => 'required|file|mimes:mp3,m4a,wav,ogg,aac|max:20480', // 20MB
        ]);

        $audioUrl = $this->surveyService->uploadAudio(
            $request->input('audit_id'),
            $request->file('audio')
        );

        return $this->successResponse([
            'audio_record_url' => $audioUrl,
        ], 'Tải lên file ghi âm đối thoại thành công.', 201);
    }

    /**
     * POST /api/v1/survey/submit
     * Nộp toàn bộ kết quả khảo sát và tự động tính điểm 4 chỉ số KPI
     */
    public function submitSurvey(SubmitSurveyRequest $request): JsonResponse
    {
        $request->validate(['audit_id' => 'required|exists:audits,id']);

        $audit = $this->surveyService->submitSurvey(
            $request->input('audit_id'),
            $request->all()
        );

        return $this->successResponse(
            new AuditDetailResource($audit),
            'Nộp phiếu khảo sát thành công. Hệ thống đã tự động tính điểm 4 chỉ số KPI.'
        );
    }
}
