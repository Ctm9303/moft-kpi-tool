<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ToVisitPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'month_year' => $this->month_year,
            'outlet_id' => $this->outlet_id,
            'outlet_name' => $this->outlet->name ?? 'N/A',
            'outlet_account' => $this->outlet->account ?? 'N/A',
            'outlet_tier' => $this->outlet->tier ?? 'N/A',
            'kas_id' => $this->kas_id,
            'kas_name' => $this->kas->full_name ?? 'N/A',
            'mer_id' => $this->mer_id,
            'mer_name' => $this->merchandiser->full_name ?? 'N/A',
            'priority' => $this->priority,
            'tovisit_type' => $this->tovisit_type,
            'tovisit_type_label' => ($this->tovisit_type === 1) ? 'ToVisit 1 (Chính thức)' : 'ToVisit 2 (Dự phòng)',
            'selection_reason' => $this->selection_reason,
            'is_audited' => !is_null($this->audit),
        ];
    }
}
