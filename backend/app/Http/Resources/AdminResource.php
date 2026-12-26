<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'username' => $this->username,
            'email' => $this->email,
            'full_name' => $this->full_name,
            'phone' => $this->phone,
            'admin_level' => $this->admin_level,
            'is_active' => (bool)$this->is_active,
            'created_at' => $this->created_at?->format('d/m/Y H:i'),
        ];
    }
}
