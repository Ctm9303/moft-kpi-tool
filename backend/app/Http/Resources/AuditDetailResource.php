<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuditDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'plan_id' => $this->plan_id,
            'outlet' => [
                'id' => $this->outlet->id ?? $this->outlet_id,
                'name' => $this->outlet->name ?? 'N/A',
                'account' => $this->outlet->account ?? 'N/A',
                'address' => $this->outlet->address ?? 'N/A',
                'latitude' => $this->outlet->latitude ?? null,
                'longitude' => $this->outlet->longitude ?? null,
            ],
            'merchandiser' => [
                'id' => $this->mer_id,
                'full_name' => $this->merchandiser->full_name ?? 'N/A',
            ],
            'audit_date' => $this->audit_date?->format('d/m/Y'),
            'checkin_time' => $this->checkin_time?->format('d/m/Y H:i:s'),
            'checkout_time' => $this->checkout_time?->format('d/m/Y H:i:s'),
            'checkin_lat' => $this->checkin_lat,
            'checkin_lng' => $this->checkin_lng,
            'distance_meters' => $this->distance_meters,
            'is_valid_distance' => ($this->distance_meters <= 200.0),
            'face_match_score' => $this->face_match_score,
            'survey_status' => $this->survey_status,
            'audio_record_url' => $this->audio_record_url,
            'status' => $this->status,
            'kas_review' => [
                'status' => $this->kas_review_status,
                'note' => $this->kas_note,
                'evidence_url' => $this->kas_evidence_url,
                'verifier_name' => $this->verifier->full_name ?? null,
            ],
            'results' => $this->results->map(fn($r) => [
                'kpi_type' => $r->kpi_type,
                'target' => $r->target_value,
                'actual' => $r->actual_value,
                'is_passed' => (bool)$r->is_passed,
                'explanation' => $r->explanation,
            ]),
            'photos' => $this->photos->map(fn($p) => [
                'id' => $p->id,
                'category' => $p->photo_category,
                'url' => $p->photo_url,
            ]),
        ];
    }
}
