<?php
require 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/vendor/autoload.php';
$app = require_once 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Admin;
use App\Models\Outlet;

$admin = Admin::first();
echo "Admin email: " . $admin->email . "\n";

$token = $admin->createToken('test-token')->plainTextToken;
echo "Token created successfully: " . substr($token, 0, 15) . "...\n";

// Test Outlet query
echo "Total outlets: " . Outlet::count() . "\n";
$first5 = Outlet::take(5)->get();
foreach ($first5 as $o) {
    echo "- [{$o->id}] {$o->name} ({$o->account}) - {$o->province}\n";
}
