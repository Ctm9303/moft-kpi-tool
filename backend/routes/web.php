<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'system' => 'Smollan Vietnam - Heineken MOFT Merchandising API',
        'version' => '1.0.0',
        'status' => 'ONLINE',
        'documentation' => '/api/v1',
    ]);
});
