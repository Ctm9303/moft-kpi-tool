<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OutletResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $target = $this->relationLoaded('kpiTargets') ? $this->kpiTargets->first() : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'account' => $this->account,
            'tier' => $this->tier,
            'segment' => $this->segment,
            'address' => $this->address,
            'district' => $this->district,
            'province' => $this->province,
            'area_id' => $this->area_id,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'is_active' => (bool)$this->is_active,
            'has_target' => $target !== null,
            'target' => $target ? [
                'planogram' => $target->target_planogram_facings,
                'fair_share' => (float)$target->target_fair_share_pct,
                'nnd' => $target->target_nnd_skus,
                'fs_2' => (float)$target->fs_2,
                'fs_3' => (float)$target->fs_3,
                'created_at' => $target->created_at,
            ] : null,
        ];
    }
}
